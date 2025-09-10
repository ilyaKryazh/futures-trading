# Futures Trading Platform

A comprehensive microservices-based futures trading platform built with Node.js, featuring real-time market data ingestion, order management, position tracking, and risk management systems.

## 🏗️ Architecture Overview

This platform consists of multiple microservices working together to provide a complete futures trading solution:

- **Ticker Ingestor**: Real-time market data ingestion and processing
- **API Gateway**: Centralized API management with authentication and routing
- **PLN Engine**: Position and liquidation engine for risk management
- **Kafka**: Message streaming for inter-service communication
- **PostgreSQL**: Primary database for persistent data storage
- **Redis**: Caching and real-time data storage

## 🚀 Services

### Core Services

| Service | Port | Description |
|---------|------|-------------|
| **Ticker Ingestor** | 3000 | Market data ingestion and real-time processing |
| **API Gateway** | 8000 | Centralized API with authentication and routing |
| **PLN Engine** | 8001 | Position management and liquidation engine |
| **Kafka UI** | 8080 | Kafka cluster management interface |

### Infrastructure Services

| Service | Port | Description |
|---------|------|-------------|
| **PostgreSQL** | 5432 | Primary database |
| **Redis** | 6379 | Caching and real-time data |
| **Kafka** | 9092 | Message streaming platform |

## 📋 Prerequisites

Before setting up the platform, ensure you have the following installed:

- **Docker** (version 20.10+)
- **Docker Compose** (version 2.0+)
- **Git** (for cloning the repository)

## ⚙️ Setup Guide

### 1. Clone the Repository

```bash
git clone <repository-url>
cd futures
```

### 2. Environment Configuration

1. **Copy the environment template:**
   ```bash
   cp env.example .env
   ```

2. **Edit the `.env` file** with your specific configuration:
   ```bash
   nano .env  # or use your preferred editor
   ```

3. **Key configurations to update:**
   - Database passwords (`POSTGRES_PASSWORD`, `REDIS_PASSWORD`)
   - JWT secrets (`JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`)
   - Service ports (if different from defaults)
   - Kafka cluster settings

### 3. Start the Platform

**Start all services:**
```bash
docker-compose up -d
```

**View service logs:**
```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f api-gateway
```

**Check service status:**
```bash
docker-compose ps
```

### 4. Verify Installation

1. **Check API Gateway health:**
   ```bash
   curl http://localhost:8000/health
   ```

2. **Check Ticker Ingestor:**
   ```bash
   curl http://localhost:3000/health
   ```

3. **Access Kafka UI:**
   Open http://localhost:8080 in your browser

## 🔧 Development Setup

### Running Services Individually

**API Gateway:**
```bash
cd api-gateway
npm install
npm run start:dev
```

**Ticker Ingestor:**
```bash
cd ticker_ingestor
npm install
npm run dev
```

**PLN Engine:**
```bash
cd pln-engine
npm install
npm run start:dev
```

### Database Setup

**Run migrations:**
```bash
# API Gateway migrations
cd api-gateway
npx prisma migrate deploy

# PLN Engine migrations
cd pln-engine
npx prisma migrate deploy
```

**Seed the database:**
```bash
cd api-gateway
npm run seed
```

## 📡 API Documentation

### Authentication Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/auth/login` | User login |
| POST | `/auth/register` | User registration |
| POST | `/auth/refresh` | Refresh access token |
| POST | `/auth/logout` | User logout |

### Trading Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/orders` | Get user orders |
| POST | `/orders` | Create new order |
| PUT | `/orders/:id` | Update order |
| DELETE | `/orders/:id` | Cancel order |
| GET | `/positions` | Get user positions |

### Market Data Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/ticker` | Get all tickers |
| GET | `/api/ticker/:symbol` | Get specific ticker |
| POST | `/api/ticker` | Create ticker data |

## 🐳 Docker Commands

### Basic Operations

```bash
# Start all services
docker-compose up -d

# Start with rebuild
docker-compose up --build -d

# Stop all services
docker-compose down

# Stop and remove volumes
docker-compose down -v
```

### Service Management

```bash
# Restart specific service
docker-compose restart api-gateway

# View logs for specific service
docker-compose logs -f pln-engine

# Execute command in running container
docker-compose exec api-gateway bash
```

### Database Operations

```bash
# Access PostgreSQL
docker-compose exec postgres psql -U postgres -d futures_db

# Access Redis CLI
docker-compose exec redis redis-cli
```

## 🔍 Monitoring and Debugging

### Health Checks

- **API Gateway**: http://localhost:8000/health
- **Ticker Ingestor**: http://localhost:3000/health
- **PLN Engine**: http://localhost:8001/health

### Logs

```bash
# Follow all logs
docker-compose logs -f

# Follow specific service logs
docker-compose logs -f api-gateway

# View last 100 lines
docker-compose logs --tail=100 api-gateway
```

### Kafka Topics

Access Kafka UI at http://localhost:8080 to:
- View topic messages
- Monitor consumer groups
- Check topic configurations
- Debug message flow

## 🛠️ Troubleshooting

### Common Issues

1. **Port conflicts**: Ensure ports 3000, 8000, 8001, 5432, 6379, 9092, and 8080 are available
2. **Database connection**: Verify PostgreSQL is running and credentials are correct
3. **Kafka topics**: Check if topics are created properly using Kafka UI
4. **Memory issues**: Increase Docker memory allocation if services fail to start

### Reset Everything

```bash
# Stop and remove all containers and volumes
docker-compose down -v

# Remove all images (optional)
docker-compose down --rmi all

# Start fresh
docker-compose up --build -d
```

## 📚 Additional Resources

- [Docker Documentation](https://docs.docker.com/)
- [Docker Compose Documentation](https://docs.docker.com/compose/)
- [Kafka Documentation](https://kafka.apache.org/documentation/)
- [Prisma Documentation](https://www.prisma.io/docs/)

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.
