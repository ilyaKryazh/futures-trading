import { PrismaClient, Position, PositionStatus, PositionSide, OrderStatus } from '../generated/prisma';
import { DatabaseService } from './database.service';
import { KafkaService } from './kafka.service';
import { RedisService } from './redis.service';
import { KafkaTopics } from '../enums/kafka-topics.enum';
import { inject, injectable } from 'tsyringe';
import Decimal from 'decimal.js';

@injectable()
export class LiquidationEngine {
  private prisma: PrismaClient;
  private kafkaService: KafkaService;
  private redisService: RedisService;
  private liquidationThreshold: number;
  private isRunning: boolean = false;
  private checkInterval: NodeJS.Timeout | null = null;

  constructor(
    @inject(DatabaseService) databaseService: DatabaseService,
    @inject(KafkaService) kafkaService: KafkaService,
    @inject(RedisService) redisService: RedisService,
  ) {
    this.prisma = databaseService.client;
    this.kafkaService = kafkaService;
    this.redisService = redisService;
    this.liquidationThreshold = parseFloat(
      process.env.LIQUIDATION_THRESHOLD || '0.1',
    );
  }

  async start(): Promise<void> {
    console.log('🚀 Starting Liquidation Engine...');
    this.isRunning = true;
    await this.kafkaService.connect();
    // Start periodic position monitoring
    this.startPositionMonitoring();

    // Subscribe to price updates
    await this.kafkaService.subscribe(
      KafkaTopics.PRICE_UPDATE,
      this.handlePriceUpdate.bind(this),
    );

    console.log('✅ Liquidation Engine started successfully');
  }

  async stop(): Promise<void> {
    console.log('🛑 Stopping Liquidation Engine...');
    this.isRunning = false;

    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }

    console.log('✅ Liquidation Engine stopped');
  }

  private startPositionMonitoring(): void {
    // Check positions every 5 seconds
    this.checkInterval = setInterval(async () => {
      if (this.isRunning) {
        await this.checkAllPositions();
      }
    }, 5000);
  }

  private async handlePriceUpdate(payload: any): Promise<void> {
    try {
      const priceData = JSON.parse(payload.message.value?.toString() || '{}');
      console.log('💰 Processing price update:', priceData);

      // Update price in Redis for quick access
      await this.redisService.set(
        priceData.symbol,
        priceData.price.toString(),
        60, // 1 minute TTL
      );

      // Check positions for this instrument
      await this.checkPositionsForInstrument(priceData.symbol, priceData.price);
    } catch (error) {
      console.error('❌ Error handling price update:', error);
    }
  }

  private async checkAllPositions(): Promise<void> {
    try {
      const openPositions = await this.prisma.position.findMany({
        where: { status: PositionStatus.OPEN },
        include: { instrument: true },
      });

      for (const position of openPositions) {
        const currentPrice = await this.getCurrentPrice(
          position.instrument.symbol,
        );
        if (currentPrice) {
          await this.checkPositionLiquidation(position, currentPrice);
        }
      }
    } catch (error) {
      console.error('❌ Error checking all positions:', error);
    }
  }

  private async checkPositionsForInstrument(
    symbol: string,
    currentPrice: number,
  ): Promise<void> {
    try {
      const positions = await this.prisma.position.findMany({
        where: {
          status: PositionStatus.OPEN,
          instrument: { symbol },
        },
        include: { instrument: true },
      });

      for (const position of positions) {
        await this.checkPositionLiquidation(position, currentPrice);
      }
    } catch (error) {
      console.error(`❌ Error checking positions for ${symbol}:`, error);
    }
  }

  private async checkPositionLiquidation(
    position: Position,
    currentPrice: number,
  ): Promise<void> {
    try {
      const entryPrice = new Decimal(position.entryPrice);
      const currentPriceDecimal = new Decimal(currentPrice);
      const quantity = new Decimal(position.quantity);
      const leverage = position.leverage;

      // Calculate current PnL
      let currentPnL: Decimal;
      if (position.side === PositionSide.LONG) {
        currentPnL = currentPriceDecimal.sub(entryPrice).mul(quantity);
      } else {
        currentPnL = entryPrice.sub(currentPriceDecimal).mul(quantity);
      }

      // Calculate margin ratio
      const margin = new Decimal(position.margin);
      const marginRatio = currentPnL.div(margin);

      // Check if position should be liquidated
      if (marginRatio.lte(-this.liquidationThreshold)) {
        await this.liquidatePosition(position, currentPrice);
      } else {
        // Update position with current PnL
        await this.updatePositionPnL(position.id, currentPnL);
      }
    } catch (error) {
      console.error(
        `❌ Error checking liquidation for position ${position.id}:`,
        error,
      );
    }
  }

  private async liquidatePosition(
    position: Position,
    liquidationPrice: number,
  ): Promise<void> {
    try {
      console.log(
        `🚨 LIQUIDATING POSITION ${position.id} at price ${liquidationPrice}`,
      );

      // Update position status to liquidated
      const liquidatedPosition = await this.prisma.position.update({
        where: { id: position.id },
        data: {
          status: PositionStatus.LIQUIDATED,
          closedAt: new Date(),
          closedPrice: liquidationPrice.toString(),
          pnl: await this.calculateFinalPnL(position, liquidationPrice),
        },
      });

      // Cancel any open orders for this position
      await this.prisma.order.updateMany({
        where: {
          positionId: position.id,
          status: { in: [OrderStatus.NEW, OrderStatus.FILLED] },
        },
        data: {
          status: OrderStatus.CANCELLED,
        },
      });

      // Publish liquidation event
      await this.kafkaService.sendMessage(KafkaTopics.POSITION_LIQUIDATED, {
        positionId: position.id,
        userId: position.userId,
        instrumentId: position.instrumentId,
        side: position.side,
        entryPrice: position.entryPrice,
        liquidationPrice: liquidationPrice.toString(),
        quantity: position.quantity,
        leverage: position.leverage,
        pnl: liquidatedPosition.pnl,
      });

      console.log(`✅ Position ${position.id} liquidated successfully`);
    } catch (error) {
      console.error(`❌ Error liquidating position ${position.id}:`, error);
    }
  }

  private async updatePositionPnL(
    positionId: string,
    currentPnL: Decimal,
  ): Promise<void> {
    try {
      await this.prisma.position.update({
        where: { id: positionId },
        data: {
          pnl: currentPnL.toFixed(8),
        },
      });
    } catch (error) {
      console.error(`❌ Error updating PnL for position ${positionId}:`, error);
    }
  }

  private async calculateFinalPnL(
    position: Position,
    closePrice: number,
  ): Promise<string> {
    const entryPrice = new Decimal(position.entryPrice);
    const closePriceDecimal = new Decimal(closePrice);
    const quantity = new Decimal(position.quantity);

    let pnl: Decimal;
    if (position.side === PositionSide.LONG) {
      pnl = closePriceDecimal.sub(entryPrice).mul(quantity);
    } else {
      pnl = entryPrice.sub(closePriceDecimal).mul(quantity);
    }

    return pnl.toFixed(8);
  }

  private async getCurrentPrice(symbol: string): Promise<number | null> {
    try {
      const priceStr = await this.redisService.get(symbol);
      return priceStr ? parseFloat(priceStr) : null;
    } catch (error) {
      console.error(`❌ Error getting current price for ${symbol}:`, error);
      return null;
    }
  }

  async getLiquidationRisk(userId: string): Promise<any[]> {
    try {
      const positions = await this.prisma.position.findMany({
        where: {
          userId,
          status: PositionStatus.OPEN,
        },
        include: { instrument: true },
      });

      const riskData = [];
      for (const position of positions) {
        const currentPrice = await this.getCurrentPrice(
          position.instrument.symbol,
        );
        if (currentPrice) {
          const entryPrice = new Decimal(position.entryPrice);
          const currentPriceDecimal = new Decimal(currentPrice);
          const quantity = new Decimal(position.quantity);
          const leverage = position.leverage;

          let currentPnL: Decimal;
          if (position.side === PositionSide.LONG) {
            currentPnL = currentPriceDecimal.sub(entryPrice).mul(quantity);
          } else {
            currentPnL = entryPrice.sub(currentPriceDecimal).mul(quantity);
          }

          const margin = new Decimal(position.margin);
          const marginRatio = currentPnL.div(margin);
          const liquidationPrice = this.calculateLiquidationPrice(
            position,
            currentPrice,
          );

          riskData.push({
            positionId: position.id,
            symbol: position.instrument.symbol,
            side: position.side,
            entryPrice: position.entryPrice,
            currentPrice,
            quantity: position.quantity,
            leverage,
            currentPnL: currentPnL.toFixed(8),
            marginRatio: marginRatio.toFixed(4),
            liquidationPrice: liquidationPrice.toFixed(8),
            riskLevel: marginRatio.lte(-0.5)
              ? 'HIGH'
              : marginRatio.lte(-0.2)
              ? 'MEDIUM'
              : 'LOW',
          });
        }
      }

      return riskData;
    } catch (error) {
      console.error('❌ Error getting liquidation risk:', error);
      throw error;
    }
  }

  private calculateLiquidationPrice(
    position: Position,
    currentPrice: number,
  ): Decimal {
    const entryPrice = new Decimal(position.entryPrice);
    const quantity = new Decimal(position.quantity);
    const leverage = position.leverage;
    const margin = new Decimal(position.margin);

    // Calculate liquidation price based on margin threshold
    const liquidationThreshold = new Decimal(this.liquidationThreshold);
    const maxLoss = margin.mul(liquidationThreshold);

    let liquidationPrice: Decimal;
    if (position.side === PositionSide.LONG) {
      liquidationPrice = entryPrice.sub(maxLoss.div(quantity));
    } else {
      liquidationPrice = entryPrice.add(maxLoss.div(quantity));
    }

    return liquidationPrice;
  }
}
