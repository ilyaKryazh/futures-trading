import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { KafkaService } from './kafka.service';
import { KafkaMessageHandlerService } from './kafka-message-handler.service';
import { KafkaOrderServiceService } from './kafka-order-service.service';

@Module({
  imports: [
    ClientsModule.register([
      {
        name: 'KAFKA_CLIENT',
        transport: Transport.KAFKA,
        options: {
          client: {
            clientId: 'api-gateway',
            brokers: [process.env.KAFKA_BROKERS || 'kafka:9092'],
          },
          consumer: {
            groupId: 'api-gateway-consumer',
          },
        },
      },
    ]),
  ],
  controllers: [],
  providers: [
    KafkaService,
    KafkaMessageHandlerService,
    KafkaOrderServiceService,
  ],
  exports: [KafkaService],
})
export class KafkaModule {}
