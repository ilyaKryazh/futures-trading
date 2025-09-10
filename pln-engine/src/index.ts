import express from 'express';
import 'reflect-metadata';
import { DatabaseService } from './services/database.service';
import { RedisService } from './services/redis.service';
import { KafkaService } from './services/kafka.service';
import { container } from 'tsyringe';

const app = express();

// Start the application
app.listen(process.env.PORT || process.env.PLN_ENGINE_PORT || 8001, () => {
  console.log(`Application started on port ${process.env.PORT || process.env.PLN_ENGINE_PORT || 8001}`);
});

container.register(DatabaseService, { useClass: DatabaseService })
container.register(RedisService, { useClass: RedisService })
container.register(KafkaService, { useClass: KafkaService })

process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully');

  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, shutting down gracefully');

  process.exit(0);
});
