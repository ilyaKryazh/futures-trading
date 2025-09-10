import { Module } from '@nestjs/common';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { OrdersModule } from './orders/orders.module';
import { KafkaModule } from './kafka/kafka.module';
import { JwtModule } from '@nestjs/jwt';
import { RedisModule } from './redis/redis.module';

@Module({
  imports: [
    JwtModule.register({
      global: true,
    }),
    PrismaModule,
    AuthModule,
    OrdersModule,
    KafkaModule,
    RedisModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
