#!/bin/bash
set -e

echo "Waiting for Kafka to be ready..."
until kafka-topics.sh --bootstrap-server ${KAFKA_BROKERS:-kafka:9092} --list >/dev/null 2>&1; do
  echo "Kafka not ready, waiting..."
  sleep 5
done

echo "Kafka is ready! Creating topics..."

# Create topics
kafka-topics.sh --bootstrap-server ${KAFKA_BROKERS:-kafka:9092} \
  --create --if-not-exists \
  --topic "test-topic" \
  --partitions 3 \
  --replication-factor 1

kafka-topics.sh --bootstrap-server ${KAFKA_BROKERS:-kafka:9092} \
  --create --if-not-exists \
  --topic "prices" \
  --partitions 3 \
  --replication-factor 1

echo "Topics created successfully!"
