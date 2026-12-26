// Shared contract used by Clients, Workers and Workflows. Queue names must match the queues polled by corresponding Workers; workflowId(orderId) provides a stable execution ID for each order.
export const PAYMENT_QUEUE = 'order-payments';
export const NOTIFY_QUEUE = 'order-notifications';
export const workflowId = (orderId: number) => `order-${orderId}`;
export type OrderStatus = 'AWAITING_PAYMENT' | 'PAID' | 'EXPIRED' | 'CANCELLED';

export const connectionOptions = () => ({ address: process.env.TEMPORAL_ADDRESS ?? 'localhost:7233' });
export const namespace = () => process.env.TEMPORAL_NAMESPACE ?? 'default';
