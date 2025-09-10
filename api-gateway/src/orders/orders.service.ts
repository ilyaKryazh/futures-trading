import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { OpenOrderDto, UpdateOrderDto } from './dto/index';
import { OrderStatus } from '@prisma/client';
import { KafkaService } from '../kafka/kafka.service';
import { KafkaTopics } from '../kafka/enums';
import { RedisService } from '../redis/redis.service';

interface User {
  sub: string;
  email: string;
  iat: number;
  exp: number;
}

@Injectable()
export class OrdersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly kafkaService: KafkaService,
    private readonly redisService: RedisService,
  ) {}

  async getInstruments() {
    return await this.prisma.instrument.findMany();
  }

  async openOrder(openOrderDto: OpenOrderDto, user: User) {
    const instrument = await this.prisma.instrument.findUnique({
      where: { id: openOrderDto.instrumentId },
    });

    if (!instrument) {
      throw new NotFoundException('Instrument not found');
    }

    const price = await this.getPrice(openOrderDto.instrumentId);

    const order = await this.prisma.order.create({
      data: {
        ...openOrderDto,
        userId: user.sub,
        status: OrderStatus.NEW,
        type: openOrderDto.type,
        side: openOrderDto.side,
        price: price.price,
        quantity: openOrderDto.quantity,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });

    this.kafkaService.send(KafkaTopics.ORDER_CREATED, {
      order,
    });

    return {
      message: 'Order opened successfully',
      order,
    };
  }

  async closeOrder(id: string, user: User) {
    const order = await this.prisma.order.findUnique({
      where: { id },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (order.userId !== user.sub) {
      throw new ForbiddenException('You can only close your own orders');
    }

    if (
      order.status === OrderStatus.FILLED ||
      order.status === OrderStatus.CANCELLED ||
      order.status === OrderStatus.REJECTED
    ) {
      throw new ForbiddenException('Order is already closed');
    }

    const updatedOrder = await this.prisma.order.update({
      where: { id },
      data: {
        status: OrderStatus.FILLED,
        updatedAt: new Date(),
      },
    });

    this.kafkaService.send(KafkaTopics.ORDER_CANCELLED, {
      order: updatedOrder,
    });

    return {
      message: 'Order closed successfully',
      order: updatedOrder,
    };
  }

  async updateOrder(id: string, updateOrderDto: UpdateOrderDto, user: User) {
    const order = await this.prisma.order.findUnique({
      where: { id },
    });

    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (order.userId !== user.sub) {
      throw new ForbiddenException('You can only update your own orders');
    }

    if (
      order.status !== OrderStatus.CANCELLED &&
      order.status !== OrderStatus.REJECTED
    ) {
      console.log(order.status);
      throw new ForbiddenException('Cannot update a closed order');
    }

    const updatedOrder = await this.prisma.order.update({
      where: { id },
      data: {
        ...updateOrderDto,
        updatedAt: new Date(),
      },
    });

    this.kafkaService.send(KafkaTopics.ORDER_UPDATED, {
      order: updatedOrder,
    });

    return {
      message: 'Order updated successfully',
      order: updatedOrder,
    };
  }

  async getPrice(instrumentId: string): Promise<{ price: string }> {
    const symbol = await this.prisma.instrument.findUnique({
      where: { id: instrumentId },
    });

    if (!symbol) {
      throw new NotFoundException('Instrument not found');
    }

    let price = await this.redisService.get(symbol.symbol);

    if (!price) {
      price = await this.redisService.get(`BTCUSDT`);
    }

    if (!price) {
      throw new NotFoundException('Price not found');
    }

    return price as { price: string };
  }
}
