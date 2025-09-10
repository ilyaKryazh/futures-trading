import { OrderSide, OrderStatus, OrderType } from '@prisma/client';

export class OpenOrderDto {
  instrumentId: string;
  type: OrderType;
  side: OrderSide;
  quantity: number;
  status: OrderStatus;
}
