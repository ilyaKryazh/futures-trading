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
  private isConsumerRunning: boolean = false;
  private subscriptions: Map<
    string,
    (payload: EachMessagePayload) => Promise<void>
  > = new Map();
  private pendingSubscriptions: Array<{
    topic: KafkaTopics;
    callback: (payload: EachMessagePayload) => Promise<void>;
  }> = [];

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
      this.isConsumerRunning = false;
      this.subscriptions.clear();
      this.pendingSubscriptions = [];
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
      // Store the callback for this topic
      this.subscriptions.set(topic, callback);
      this.pendingSubscriptions.push({ topic, callback });

      console.log(`✅ Registered subscription for topic ${topic}`);

      // If consumer is not running, we'll start it after all subscriptions are collected
      // The actual subscription and consumer start will happen in startConsumer()
    } catch (error) {
      console.error(
        `❌ Failed to register subscription for topic ${topic}:`,
        error,
      );
      throw error;
    }
  }

  async startConsumer(): Promise<void> {
    if (this.isConsumerRunning) {
      return;
    }

    if (this.pendingSubscriptions.length === 0) {
      console.log('⚠️ No subscriptions to start consumer with');
      return;
    }

    try {
      // Subscribe to all topics at once
      const topics = this.pendingSubscriptions.map(sub => sub.topic);
      await this.consumer.subscribe({
        topics: topics,
        fromBeginning: false,
      });

      console.log(`✅ Subscribed to topics: ${topics.join(', ')}`);

      // Start the consumer
      await this.consumer.run({
        eachMessage: async payload => {
          try {
            const topic = payload.topic;
            const callback = this.subscriptions.get(topic);

            if (callback) {
              console.log(
                `📥 Message received from topic ${topic}:`,
                payload.message.value?.toString(),
              );
              await callback(payload);
            } else {
              console.warn(`⚠️ No callback found for topic ${topic}`);
            }
          } catch (error) {
            console.error(
              `❌ Error processing message from topic ${payload.topic}:`,
              error,
            );
          }
        },
      });

      this.isConsumerRunning = true;
      console.log('✅ Kafka consumer started successfully');
    } catch (error) {
      console.error('❌ Failed to start Kafka consumer:', error);
      throw error;
    }
  }

  async healthCheck(): Promise<boolean> {
    return this.isConnected;
  }
}
