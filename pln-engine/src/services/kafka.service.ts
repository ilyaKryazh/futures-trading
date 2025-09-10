import { Kafka, Consumer, Producer, EachMessagePayload } from 'kafkajs';
import { KafkaTopics } from '../enums/kafka-topics.enum';
import { injectable, singleton } from 'tsyringe';

@injectable()
@singleton()
export class KafkaService {
  private kafka: Kafka;
  private producer: Producer;
  private consumer: Consumer;
  private isConnected: boolean = false;

  constructor() {
    this.kafka = new Kafka({
      clientId: process.env.KAFKA_CLIENT_ID || 'pln-engine',
      brokers: [process.env.KAFKA_BROKERS || 'kafka:9092'],
      retry: {
        initialRetryTime: 100,
        retries: 8,
      },
    });

    this.producer = this.kafka.producer();
    this.consumer = this.kafka.consumer({
      groupId: process.env.KAFKA_GROUP_ID || 'pln-engine-group',
    });
  }

  async connect(): Promise<void> {
    try {
      await this.producer.connect();
      await this.consumer.connect();
      this.isConnected = true;
      console.log('✅ Kafka connected successfully');
    } catch (error) {
      console.error('❌ Kafka connection failed:', error);
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    try {
      await this.producer.disconnect();
      await this.consumer.disconnect();
      this.isConnected = false;
      console.log('✅ Kafka disconnected successfully');
    } catch (error) {
      console.error('❌ Kafka disconnection failed:', error);
      throw error;
    }
  }

  async sendMessage(topic: KafkaTopics, message: any): Promise<void> {
    if (!this.isConnected) {
      throw new Error('Kafka producer is not connected');
    }

    try {
      await this.producer.send({
        topic,
        messages: [
          {
            key: message.id || Date.now().toString(),
            value: JSON.stringify(message),
            timestamp: Date.now().toString(),
          },
        ],
      });
      console.log(`📤 Message sent to topic ${topic}:`, message);
    } catch (error) {
      console.error(`❌ Failed to send message to topic ${topic}:`, error);
      throw error;
    }
  }

  async subscribe(
    topic: KafkaTopics,
    callback: (payload: EachMessagePayload) => Promise<void>,
  ): Promise<void> {
    if (!this.isConnected) {
      throw new Error('Kafka consumer is not connected');
    }

    try {
      await this.consumer.subscribe({ topic, fromBeginning: false });
      await this.consumer.run({
        eachMessage: async payload => {
          try {
            console.log(
              `📥 Message received from topic ${topic}:`,
              payload.message.value?.toString(),
            );
            await callback(payload);
          } catch (error) {
            console.error(
              `❌ Error processing message from topic ${topic}:`,
              error,
            );
          }
        },
      });
      console.log(`✅ Subscribed to topic ${topic}`);
    } catch (error) {
      console.error(`❌ Failed to subscribe to topic ${topic}:`, error);
      throw error;
    }
  }

  async healthCheck(): Promise<boolean> {
    return this.isConnected;
  }
}
