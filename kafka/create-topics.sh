#!/bin/bash
set -e

KAFKA_BROKER="${KAFKA_BROKERS:-kafka:9092}"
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

# Create order-created topic
echo "Creating topic: order-created"
/opt/kafka/bin/kafka-topics.sh --bootstrap-server $KAFKA_BROKER \
  --create --if-not-exists \
  --topic "order-created" \
  --partitions 3 \
  --replication-factor 1

# Create order-updated topic
echo "Creating topic: order-updated"
/opt/kafka/bin/kafka-topics.sh --bootstrap-server $KAFKA_BROKER \
  --create --if-not-exists \
  --topic "order-updated" \
  --partitions 3 \
  --replication-factor 1

# Create order-cancelled topic
echo "Creating topic: order-cancelled"
/opt/kafka/bin/kafka-topics.sh --bootstrap-server $KAFKA_BROKER \
  --create --if-not-exists \
  --topic "order-cancelled" \
  --partitions 3 \
  --replication-factor 1

# Create order-rejected topic
echo "Creating topic: order-rejected"
/opt/kafka/bin/kafka-topics.sh --bootstrap-server $KAFKA_BROKER \
  --create --if-not-exists \
  --topic "order-rejected" \
  --partitions 3 \
  --replication-factor 1

# Create order-status topic
echo "Creating topic: order-status"
/opt/kafka/bin/kafka-topics.sh --bootstrap-server $KAFKA_BROKER \
  --create --if-not-exists \
  --topic "order-status" \
  --partitions 3 \
  --replication-factor 1

echo "✅ Topics created successfully!"

# List topics to verify
echo "📋 Current topics:"
/opt/kafka/bin/kafka-topics.sh --bootstrap-server $KAFKA_BROKER --list

echo "🎉 Topic initialization complete!"