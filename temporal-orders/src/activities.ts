// Activities are the side-effect boundary: they call the Spring Boot internal payment/order API. Keep payment credentials and database access in Spring Boot, not in workflow code. Configure ORDER_API_URL and INTERNAL_TOKEN through the runtime environment.
import { ApplicationFailure, log } from '@temporalio/activity';
import type { OrderStatus } from './shared';

const API = () => process.env.ORDER_API_URL ?? 'http://localhost:8186';

// The Spring Boot API owns the database and the Razorpay keys; activities only call it.
async function call(path: string, body?: unknown): Promise<OrderStatus> {
  const res = await fetch(`${API()}/api/internal/payments/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Internal-Token': process.env.INTERNAL_TOKEN ?? '' },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(10_000),
  });
  if (res.ok) return ((await res.json()) as { status: OrderStatus }).status;
  const message = `Order API returned ${res.status} for ${path}`;
  // Retrying a rejected request cannot succeed. Timeouts, 429 and 5xx are retried.
  if (res.status >= 400 && res.status < 500 && res.status !== 408 && res.status !== 429) {
    throw ApplicationFailure.nonRetryable(message, 'OrderApiRejected');
  }
  throw new Error(message);
}

// All of these are idempotent on the API side, so Temporal can safely retry them.
export const settlePayment = (orderId: number, paymentId: string) => call(`${orderId}/settle`, { paymentId });
export const reconcilePayment = (orderId: number) => call(`${orderId}/reconcile`);
export const expireOrder = (orderId: number) => call(`${orderId}/expire`);
export const cancelUnpaidOrder = (orderId: number) => call(`${orderId}/cancel`);

export async function sendConfirmation(orderId: number): Promise<void> {
  // Replace with your email or SMS provider. Use orderId as the idempotency key.
  log.info('Order confirmation sent', { orderId });
}
