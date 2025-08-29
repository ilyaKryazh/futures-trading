import { KafkaTopics } from '../enums';
import type {
  KafkaMessage,
  OrderStatusMessage,
} from './kafka-message.interface';

export interface IKafkaConsumer<T = any> {
  topic: string;
  handleMessage(message: KafkaMessage<T>): Promise<void>;
}

export interface OrderStatusConsumer extends IKafkaConsumer {
  topic: KafkaTopics.ORDER_STATUS;
  handleMessage(message: KafkaMessage<OrderStatusMessage>): Promise<void>;
}
