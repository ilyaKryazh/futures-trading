import { OrderSide, OrderStatus, OrderType } from '@prisma/client';

export class OpenOrderDto {
  instrumentId: string;
  userId: string;
  positionId: string;
  type: OrderType;
  side: OrderSide;
  price: number;
  quantity: number;
  status: OrderStatus;
}
