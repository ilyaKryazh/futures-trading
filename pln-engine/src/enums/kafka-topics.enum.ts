export enum KafkaTopics {
  // Order events
  ORDER_CREATED = 'order-created',
  ORDER_UPDATED = 'order-updated',
  ORDER_CANCELLED = 'order-cancelled',
  ORDER_REJECTED = 'order-rejected',
  ORDER_FILLED = 'order-filled',
  ORDER_STATUS = 'order-status',

  // Position events
  POSITION_CREATED = 'position-created',
  POSITION_UPDATED = 'position-updated',
  POSITION_CLOSED = 'position-closed',
  POSITION_LIQUIDATED = 'position-liquidated',

  // Price events
  PRICE_UPDATE = 'price-update',
  PRICE_ALERT = 'price-alert',

  // Risk events
  RISK_ALERT = 'risk-alert',
  LIQUIDATION_WARNING = 'liquidation-warning',

  // System events
  SYSTEM_HEALTH = 'system-health',
  ENGINE_STATUS = 'engine-status'
}
