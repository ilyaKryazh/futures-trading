import { NestFactory } from '@nestjs/core';
import { PrismaService } from '../src/prisma/prisma.service';
import { SeedModule } from './seed.module';

async function bootstrap() {
  console.log('Starting database seeding...');

  // Create a minimal app context for Prisma
  const app = await NestFactory.createApplicationContext(SeedModule);

  const prisma = app.get(PrismaService);

  try {
    // TODO: Implement your seeding logic here
    console.log('Seeding database...');

    // Example seeding operations:
    // await prisma.user.createMany({
    //   data: [
    //     { email: 'admin@example.com', password: 'hashedPassword' },
    //     { email: 'user@example.com', password: 'hashedPassword' }
    //   ]
    // });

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
