import { OrderStatus } from '@prisma/client';

export class OrderStatusDto {
  orderId: string;
  status: OrderStatus;
  updatedAt: Date;
  reason?: string;
  metadata?: Record<string, any>;
}
