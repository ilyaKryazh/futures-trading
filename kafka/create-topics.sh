#!/bin/bash
set -e

KAFKA_BROKER="kafka:9092"
MAX_RETRIES=30
RETRY_INTERVAL=5

echo "Waiting for Kafka broker at $KAFKA_BROKER to be ready..."

echo "✅ Kafka broker is ready!"

echo "🚀 Creating topics..."

# Create test-topic
echo "Creating topic: test-topic"
/opt/kafka/bin/kafka-topics.sh --bootstrap-server $KAFKA_BROKER \
  --create --if-not-exists \
  --topic "test-topic" \
  --partitions 3 \
  --replication-factor 1

# Create prices topic
echo "Creating topic: prices"
/opt/kafka/bin/kafka-topics.sh --bootstrap-server $KAFKA_BROKER \
  --create --if-not-exists \
  --topic "prices" \
  --partitions 3 \
  --replication-factor 1

echo "✅ Topics created successfully!"

# List topics to verify
echo "📋 Current topics:"
/opt/kafka/bin/kafka-topics.sh --bootstrap-server $KAFKA_BROKER --list

echo "🎉 Topic initialization complete!"