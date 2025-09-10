import express from 'express';
import 'reflect-metadata';
import { DatabaseService } from './services/database.service';
import { RedisService } from './services/redis.service';
import { KafkaService } from './services/kafka.service';
import { container } from 'tsyringe';
import { PositionEngine } from './services/position-engine.service';
import { LiquidationEngine } from './services/liquidation-engine.service';

const app = express();

// Start the application

container.register(DatabaseService, { useClass: DatabaseService });
container.register(RedisService, { useClass: RedisService });
container.register(KafkaService, { useClass: KafkaService });
container.register(PositionEngine, { useClass: PositionEngine });
container.register(LiquidationEngine, { useClass: LiquidationEngine });

const databaseService = container.resolve(DatabaseService);
const redisService = container.resolve(RedisService);
const kafkaService = container.resolve(KafkaService);

const positionService = container.resolve(PositionEngine);
const liquidationService = container.resolve(LiquidationEngine);

app.listen(process.env.PORT || process.env.PLN_ENGINE_PORT || 8001, () => {
  console.log(
    `Application started on port ${
      process.env.PORT || process.env.PLN_ENGINE_PORT || 8001
    }`,
  );

  Promise.all([]).then(() => {
    positionService.start();
    liquidationService.start();
  });
});

process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully');

  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, shutting down gracefully');

  process.exit(0);
});
