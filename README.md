# Futures Ticker Ingestor

A microservice architecture with Redis and Express for ticker data ingestion.

## Services

- **Redis**: Data storage service
- **ticker_ingestor**: Express.js service for managing ticker data

## Prerequisites

- Docker
- Docker Compose

## Environment Variables

A common `.env` file is located in the root directory with all necessary environment variables for all services. This file contains:

- Database configuration (PostgreSQL)
- Redis configuration
- Kafka configuration
- Service ports and hosts
- Docker volume names

All services automatically load this common environment file. You can modify the `.env` file to customize your configuration.

## Quick Start

1. **Start all services:**
   ```bash
   docker-compose up -d
   ```

2. **View logs:**
   ```bash
   docker-compose logs -f
   ```

3. **Stop services:**
   ```bash
   docker-compose down
   ```

## API Endpoints

### Health Check
- `GET /health` - Service health status

### Ticker Management
- `GET /api/ticker` - Get all tickers
- `GET /api/ticker/:id` - Get ticker by ID
- `POST /api/ticker` - Create new ticker
- `PUT /api/ticker/:id` - Update ticker
- `DELETE /api/ticker/:id` - Delete ticker

### Example Usage

**Create a ticker:**
```bash
curl -X POST http://localhost:${TICKER_INGESTOR_PORT:-3000}/api/ticker \
  -H "Content-Type: application/json" \
  -d '{"symbol": "AAPL", "price": 150.50, "volume": 1000}'
```

**Get all tickers:**
```bash
curl http://localhost:${TICKER_INGESTOR_PORT:-3000}/api/ticker
```

## Service Details

### Redis Service
- Port: ${REDIS_PORT:-6379}
- Password protected
- Persistent data storage
- Alpine Linux image for smaller size

### Ticker Ingestor Service
- Port: ${TICKER_INGESTOR_PORT:-3000}
- Node.js 18 Alpine
- Hot reload for development
- Redis integration
- RESTful API

## Development

To run the Express service locally for development:

```bash
cd ticker_ingestor
npm install
npm run dev
```

## Docker Commands

- **Build and start:** `docker-compose up --build`
- **Start in background:** `docker-compose up -d`
- **View logs:** `docker-compose logs -f ticker_ingestor`
- **Restart service:** `docker-compose restart ticker_ingestor`
- **Stop and remove:** `docker-compose down -v`
