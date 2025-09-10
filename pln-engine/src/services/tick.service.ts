import { DatabaseService } from "./database.service";
import { KafkaService } from "./kafka.service";

export type Tick = {
  symbol: string;
  price: number;
  timestamp: number;
}

export class TickService {
  constructor(
    private readonly databaseService: DatabaseService,
    private readonly kafkaService: KafkaService) {}

    async handleTick(tick: Tick) {
        const { symbol, price, timestamp } = tick;
    }
}