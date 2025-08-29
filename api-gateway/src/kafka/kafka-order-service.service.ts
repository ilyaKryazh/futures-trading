import { Injectable, NotFoundException } from '@nestjs/common';
import { OrderStatusMessage } from './interfaces';
import { KafkaService } from './kafka.service';
import { PrismaService } from '../prisma';
import { OrderStatus } from '@prisma/client';
import { IOrderStatusHandler } from '../orders/interfaces';

@Injectable()
export class KafkaOrderServiceService implements IOrderStatusHandler {
  constructor(
    private readonly kafkaService: KafkaService,
    private readonly prisma: PrismaService,
  ) {}

  async handleOrderStatusUpdate(message: OrderStatusMessage): Promise<void> {
    try {
      await this.processOrderStatusChange(
        message.orderId,
        message.status,
        message.reason,
      );
    } catch (error) {
      console.error('Error handling order status update:', error);
      throw error;
    }
  }

  async processOrderStatusChange(
    orderId: string,
    status: string,
    reason?: string,
  ): Promise<void> {
    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      throw new NotFoundException(`Order with ID ${orderId} not found`);
    }

    await this.prisma.order.update({
      where: { id: orderId },
      data: {
        status: status as OrderStatus,
        updatedAt: new Date(),
        ...(reason && { reason }),
      },
    });

    console.log(`Order ${orderId} status updated to ${status}`);
  }
}
