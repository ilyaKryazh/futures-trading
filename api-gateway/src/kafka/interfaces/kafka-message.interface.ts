export interface KafkaMessage<T = any> {
  key: string;
  value: T;
  timestamp: number;
  partition: number;
  offset: number;
  headers?: Record<string, string>;
}

export interface OrderStatusMessage {
  orderId: string;
  status: string;
  updatedAt: string;
  reason?: string;
  metadata?: Record<string, any>;
}
