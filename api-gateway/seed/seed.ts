import { NestFactory } from '@nestjs/core';
import { PrismaService } from '../src/prisma/prisma.service';
import { SeedModule } from './seed.module';
import axios from 'axios';

async function bootstrap() {
  console.log('Starting database seeding...');

  // Create a minimal app context for Prisma
  const app = await NestFactory.createApplicationContext(SeedModule);

  const prisma = app.get(PrismaService);

  try {
    const data = await axios.get<{ symbols: { symbol: string }[] }>(
      'https://api.binance.com/api/v3/exchangeInfo',
    );
    const symbols = data.data.symbols;
    for (const symbol of symbols) {
      await prisma.instrument.create({
        data: {
          symbol: symbol.symbol,
        },
      });
    }

    console.log('Database seeding completed successfully!');
  } catch (error) {
    console.error('Error during seeding:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
    await app.close();
  }
}

bootstrap();
