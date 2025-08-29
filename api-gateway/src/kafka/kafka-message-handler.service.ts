import { Injectable } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { KafkaTopics } from './enums';
import type { KafkaMessage, OrderStatusMessage } from './interfaces';
import { OrdersService } from '../orders/orders.service';

@Injectable()
export class KafkaMessageHandlerService {
  constructor(private readonly ordersService: OrdersService) {}

  @MessagePattern(KafkaTopics.ORDER_STATUS)
  async handleOrderStatusMessage(
    @Payload() message: KafkaMessage<OrderStatusMessage>,
  ) {
    try {
      console.log('Processing order status message:', message);

      await this.ordersService.handleOrderStatusUpdate(message.value);

      return {
        success: true,
        messageId: message.offset,
        orderId: message.value.orderId,
        processedAt: new Date(),
      };
    } catch (error) {
      console.error('Error processing order status message:', error);

      return {
        success: false,
        messageId: message.offset,
        error: error instanceof Error ? error.message : 'Unknown error',
        processedAt: new Date(),
      };
    }
  }
}
