import { Order, Position, OrderStatus, PositionStatus, PositionSide } from '../generated/prisma';
import { DatabaseService } from './database.service';
import { KafkaService } from './kafka.service';
import { KafkaTopics } from '../enums/kafka-topics.enum';
import Decimal from 'decimal.js';
import { PrismaClient } from '@prisma/client';
import { inject, injectable } from 'tsyringe';

export type OrderData = {
  id: string;
  userId: string;
  instrumentId: string;
  side: PositionSide;
  quantity: number;
};

@injectable()
export class PositionEngine {
  private prisma: PrismaClient;
  private kafkaService: KafkaService;

  constructor(
    @inject(DatabaseService) databaseService: DatabaseService,
    @inject(KafkaService) kafkaService: KafkaService,
  ) {
    this.prisma = databaseService.client;
    this.kafkaService = kafkaService;
  }

  async start(): Promise<void> {
    console.log('🚀 Starting Position Engine...');
    await this.kafkaService.connect();
    // Subscribe to order events
    await this.kafkaService.subscribe(
      KafkaTopics.ORDER_CREATED,
      this.handleOrderCreated.bind(this),
    );
    await this.kafkaService.subscribe(
      KafkaTopics.ORDER_UPDATED,
      this.handleOrderUpdated.bind(this),
    );
    await this.kafkaService.subscribe(
      KafkaTopics.ORDER_FILLED,
      this.handleOrderFilled.bind(this),
    );

    console.log('✅ Position Engine started successfully');
  }

  private async handleOrderCreated(payload: any): Promise<void> {
    try {
      const orderData = JSON.parse(payload.message.value?.toString() || '{}');
      console.log('📋 Processing order created:', orderData);

      // Validate order and create position if needed
      await this.processOrder(orderData);
    } catch (error) {
      console.error('❌ Error handling order created:', error);
    }
  }

  private async handleOrderUpdated(payload: any): Promise<void> {
    try {
      const orderData = JSON.parse(payload.message.value?.toString() || '{}');
      console.log('📝 Processing order updated:', orderData);

      // Update position based on order changes
      await this.updatePositionFromOrder(orderData);
    } catch (error) {
      console.error('❌ Error handling order updated:', error);
    }
  }

  private async handleOrderFilled(payload: any): Promise<void> {
    try {
      const orderData = JSON.parse(payload.message.value?.toString() || '{}');
      console.log('✅ Processing order filled:', orderData);

      // Update position with filled order
      await this.updatePositionFromFilledOrder(orderData);
    } catch (error) {
      console.error('❌ Error handling order filled:', error);
    }
  }

  private async processOrder(orderData: any): Promise<void> {
    const { userId, instrumentId } = orderData;

    // Check if position exists for this user and instrument
    const existingPosition = await this.prisma.position.findFirst({
      where: {
        userId,
        instrumentId,
        status: PositionStatus.OPEN,
      },
    });

    if (existingPosition) {
      // Update existing position
      await this.updateExistingPosition(existingPosition, orderData);
    } else {
      // Create new position
      await this.createNewPosition(orderData);
    }
  }

  private async createNewPosition(orderData: any): Promise<void> {
    const {
      userId,
      instrumentId,
      side,
      quantity,
      price,
      leverage = 10,
    } = orderData;

    const entryPrice = new Decimal(price || 0);
    const positionQuantity = new Decimal(quantity);
    const margin = entryPrice.mul(positionQuantity).div(leverage);

    const position = await this.prisma.position.create({
      data: {
        userId,
        instrumentId,
        side: side === 'BUY' ? PositionSide.LONG : PositionSide.SHORT,
        entryPrice: entryPrice.toFixed(8),
        quantity: positionQuantity.toFixed(8),
        leverage,
        margin: margin.toFixed(8),
        status: PositionStatus.OPEN,
        openedAt: new Date(),
      },
    });

    console.log('📈 New position created:', position.id);

    // Publish position created event
    await this.kafkaService.sendMessage(KafkaTopics.POSITION_CREATED, {
      positionId: position.id,
      userId,
      instrumentId,
      side: position.side,
      entryPrice: position.entryPrice,
      quantity: position.quantity,
      leverage: position.leverage,
      margin: position.margin,
    });
  }

  private async updateExistingPosition(
    position: Position,
    orderData: any,
  ): Promise<void> {
    const { side, quantity, price } = orderData;
    const currentQuantity = new Decimal(position.quantity);
    const orderQuantity = new Decimal(quantity);
    const orderPrice = new Decimal(price || 0);
    const currentEntryPrice = new Decimal(position.entryPrice);

    let newQuantity: Decimal;
    let newEntryPrice: Decimal;

    if (position.side === PositionSide.LONG && side === 'BUY') {
      // Adding to long position
      newQuantity = currentQuantity.add(orderQuantity);
      newEntryPrice = currentEntryPrice
        .mul(currentQuantity)
        .add(orderPrice.mul(orderQuantity))
        .div(newQuantity);
    } else if (position.side === PositionSide.SHORT && side === 'SELL') {
      // Adding to short position
      newQuantity = currentQuantity.add(orderQuantity);
      newEntryPrice = currentEntryPrice
        .mul(currentQuantity)
        .add(orderPrice.mul(orderQuantity))
        .div(newQuantity);
    } else {
      // Reducing position
      newQuantity = currentQuantity.sub(orderQuantity);
      newEntryPrice = currentEntryPrice; // Keep same entry price when reducing
    }

    const newMargin = newEntryPrice.mul(newQuantity).div(position.leverage);

    const updatedPosition = await this.prisma.position.update({
      where: { id: position.id },
      data: {
        quantity: newQuantity.toFixed(8),
        entryPrice: newEntryPrice.toFixed(8),
        margin: newMargin.toFixed(8),
        updatedAt: new Date(),
      },
    });

    console.log('📊 Position updated:', updatedPosition.id);

    // Publish position updated event
    await this.kafkaService.sendMessage(KafkaTopics.POSITION_UPDATED, {
      positionId: updatedPosition.id,
      userId: updatedPosition.userId,
      instrumentId: updatedPosition.instrumentId,
      side: updatedPosition.side,
      entryPrice: updatedPosition.entryPrice,
      quantity: updatedPosition.quantity,
      leverage: updatedPosition.leverage,
      margin: updatedPosition.margin,
    });
  }

  private async updatePositionFromOrder(orderData: any): Promise<void> {
    // Handle order updates that affect positions
    console.log('🔄 Updating position from order:', orderData);
  }

  private async updatePositionFromFilledOrder(orderData: any): Promise<void> {
    // Handle filled orders that affect positions
    console.log('✅ Updating position from filled order:', orderData);
  }

  async getPosition(positionId: string): Promise<Position | null> {
    return await this.prisma.position.findUnique({
      where: { id: positionId },
      include: {
        user: true,
        instrument: true,
        orders: true,
      },
    });
  }

  async getUserPositions(userId: string): Promise<Position[]> {
    return await this.prisma.position.findMany({
      where: {
        userId,
        status: PositionStatus.OPEN,
      },
      include: {
        instrument: true,
        orders: true,
      },
      orderBy: { openedAt: 'desc' },
    });
  }

  async closePosition(
    positionId: string,
    closePrice: number,
  ): Promise<Position> {
    const position = await this.prisma.position.findUnique({
      where: { id: positionId },
    });

    if (!position) {
      throw new Error('Position not found');
    }

    if (position.status !== PositionStatus.OPEN) {
      throw new Error('Position is not open');
    }

    const entryPrice = new Decimal(position.entryPrice);
    const closePriceDecimal = new Decimal(closePrice);
    const quantity = new Decimal(position.quantity);

    let pnl: Decimal;
    if (position.side === PositionSide.LONG) {
      pnl = closePriceDecimal.sub(entryPrice).mul(quantity);
    } else {
      pnl = entryPrice.sub(closePriceDecimal).mul(quantity);
    }

    const updatedPosition = await this.prisma.position.update({
      where: { id: positionId },
      data: {
        status: PositionStatus.CLOSED,
        closedAt: new Date(),
        closedPrice: closePriceDecimal.toFixed(8),
        pnl: pnl.toFixed(8),
      },
    });

    console.log('🔒 Position closed:', positionId, 'PNL:', pnl.toString());

    // Publish position closed event
    await this.kafkaService.sendMessage(KafkaTopics.POSITION_CLOSED, {
      positionId,
      userId: position.userId,
      instrumentId: position.instrumentId,
      side: position.side,
      entryPrice: position.entryPrice,
      closePrice: closePriceDecimal.toFixed(8),
      quantity: position.quantity,
      pnl: pnl.toFixed(8),
    });

    return updatedPosition;
  }
}
