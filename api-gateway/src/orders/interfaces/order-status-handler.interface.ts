import type { OrderStatusMessage } from '../../kafka/interfaces';

export interface IOrderStatusHandler {
  handleOrderStatusUpdate(message: OrderStatusMessage): Promise<void>;
  processOrderStatusChange(
    orderId: string,
    status: string,
    reason?: string,
  ): Promise<void>;
}
