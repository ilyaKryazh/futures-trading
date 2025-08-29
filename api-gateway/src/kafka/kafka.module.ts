import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { KafkaService } from './kafka.service';
import { KafkaMessageHandlerService } from './kafka-message-handler.service';
import { OrdersModule } from '../orders/orders.module';

@Module({
  imports: [
    ClientsModule.register([
      {
        name: 'KAFKA_CLIENT',
        transport: Transport.KAFKA,
        options: {
          client: {
            clientId: 'api-gateway',
            brokers: ['kafka:9092'],
          },
          consumer: {
            groupId: 'api-gateway-consumer',
          },
        },
      },
    ]),
    OrdersModule,
  ],
  providers: [KafkaService, KafkaMessageHandlerService],
  exports: [KafkaService],
})
export class KafkaModule {}
