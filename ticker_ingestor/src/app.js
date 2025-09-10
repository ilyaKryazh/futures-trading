const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const redis = require('redis');
const axios = require('axios');
const WebSocket = require('ws');
const { Kafka } = require('kafkajs')


require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

//TODO:add env file
// Redis client
const redisClient = redis.createClient({
  socket: {
    host: process.env.REDIS_HOST || 'localhost',
    port: process.env.REDIS_PORT || 6379
  },
  password: process.env.REDIS_PASSWORD
});

redisClient.on('error', (err) => {
  console.error('Redis Client Error:', err);
});

redisClient.on('connect', () => {
  console.log('Connected to Redis');
});

// Connect to Redis
(async () => {
  await Promise.all([redisClient.connect()]);
})();


//Kafka
const kafka = new Kafka({
  clientId: "ticker-ingestor",
  brokers: [process.env.KAFKA_BROKERS || "kafka:9092"],
});
let producer = null;

const ws = new WebSocket("wss://stream.binance.com:9443/ws");
app.get("/test", async (req, res) => {
  await producer.disconnect();
  res.json({ message: "Hello World" });
});

ws.on("open", async () => {
  producer = kafka.producer();
  await producer.connect();
  console.log("Connected to WebSocket");
});

ws.on("message", async (event) => {
  const data = event.data || event.toString();
  const jsonData = JSON.parse(data);

  const payload = {
    symbol: jsonData.s,
    latest_price: jsonData.c,
    mark_price: jsonData.mp,
    timestamp: jsonData.E,
  };
  try {
    if (!jsonData.hasOwnProperty("result")) {
      //TODO: add zod validation
      await Promise.all([
        redisClient.set(jsonData.s, JSON.stringify(payload)),
        producer &&
          producer.send({
            topic: "test-topic",
            messages: [{ value: JSON.stringify(payload) }],
          }),
      ]);

      console.log(await redisClient.get(jsonData.s));
    }
  } catch (error) {
    console.error("Error", error);
  }
});

ws.on("error", (error) => {
  console.error("WebSocket error:", error.message);
});
ws.on("close", () => {
  redisClient.quit();
  if (producer) {
    producer.disconnect();
  }
  console.log("Disconnected from WebSocket");
});

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

app.get('/subscribe', (req, res) => {
  ws.send(JSON.stringify({
    method: 'SUBSCRIBE',
    params: ['btcusdt@ticker'],
    id: 1
  }));
});

app.get('/unsubscribe', (req, res) => {
  ws.send(JSON.stringify({
    method: 'UNSUBSCRIBE',
    params: ['btcusdt@ticker'],
    id: 1
  }));
});


// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

app.listen(PORT, () => {
  console.log(`Ticker Ingestor service running on port ${PORT}`);
});

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM received, shutting down gracefully');
  await redisClient.quit();
  process.exit(0);
});

process.on('SIGINT', async () => {
  console.log('SIGINT received, shutting down gracefully');
  await redisClient.quit();
  process.exit(0);
});
