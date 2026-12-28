// Durable order-payment orchestration. Workflow code must remain deterministic: use Activities for network/database side effects and Temporal timers/conditions for waiting. Defines Update, Signal and Query contracts, serializes concurrent state transitions, reconciles uncertain payments before cancellation/expiry, and sends confirmation on a separate queue.
import { allHandlersFinished, condition, defineQuery, defineSignal, defineUpdate, log, proxyActivities, setHandler } from '@temporalio/workflow';
import type * as activities from './activities';
import { NOTIFY_QUEUE, type OrderStatus } from './shared';

export const confirmPayment = defineUpdate<OrderStatus, [string]>('confirmPayment');
export const paymentCaptured = defineSignal<[string]>('paymentCaptured');
export const cancelOrder = defineUpdate<OrderStatus>('cancelOrder');
export const getStatus = defineQuery<OrderStatus>('getStatus');

// A browser is waiting on this one, so give up quickly.
const { settlePayment } = proxyActivities<typeof activities>({
  startToCloseTimeout: '15s',
  scheduleToCloseTimeout: '25s',
  retry: { initialInterval: '1s', maximumAttempts: 3 },
});
// Background steps keep retrying through an API outage.
const { reconcilePayment, expireOrder, cancelUnpaidOrder } = proxyActivities<typeof activities>({
  startToCloseTimeout: '15s',
  retry: { initialInterval: '2s', backoffCoefficient: 2, maximumInterval: '1m' },
});
const { sendConfirmation } = proxyActivities<typeof activities>({
  taskQueue: NOTIFY_QUEUE,
  startToCloseTimeout: '30s',
  retry: { maximumAttempts: 10 },
});

export async function orderPaymentWorkflow(orderId: number, paymentWindowMs = 30 * 60_000): Promise<OrderStatus> {
  let status = 'AWAITING_PAYMENT' as OrderStatus;
  const captured: string[] = [];

  // Update, Signal, cancel and timer can arrive together. Run one change at a time.
  let busy = false;
  async function transition(change: () => Promise<OrderStatus>): Promise<OrderStatus> {
    await condition(() => !busy);
    if (status !== 'AWAITING_PAYMENT') return status; // already final: duplicates do nothing
    busy = true;
    try {
      status = await change();
      return status;
    } finally {
      busy = false;
    }
  }

  const seen = new Set<string>(); // ignores repeated webhook deliveries
  setHandler(getStatus, () => status);
  setHandler(paymentCaptured, (paymentId) => {
    if (!seen.has(paymentId)) { seen.add(paymentId); captured.push(paymentId); }
  });
  setHandler(confirmPayment, (paymentId) => transition(() => settlePayment(orderId, paymentId)));
  // Never cancel without first asking the gateway whether money has arrived.
  setHandler(cancelOrder, () => transition(async () => {
    const found = await reconcilePayment(orderId);
    return found === 'AWAITING_PAYMENT' ? cancelUnpaidOrder(orderId) : found;
  }));

  const deadline = Date.now() + paymentWindowMs; // deterministic inside a workflow
  while (status === 'AWAITING_PAYMENT') {
    const woke = await condition(
      () => status !== 'AWAITING_PAYMENT' || captured.length > 0,
      Math.max(1, deadline - Date.now()),
    );
    if (status !== 'AWAITING_PAYMENT') break;
    if (woke) {
      const paymentId = captured.shift()!;
      try {
        await transition(() => settlePayment(orderId, paymentId));
      } catch (err) {
        seen.delete(paymentId); // a redelivered webhook may try again
        log.warn('Could not settle signalled payment', { orderId, error: String(err) });
      }
      continue;
    }
    // Window closed: ask the gateway before giving up on the money.
    await transition(async () => {
      const found = await reconcilePayment(orderId);
      return found === 'AWAITING_PAYMENT' ? expireOrder(orderId) : found;
    });
  }

  await condition(allHandlersFinished);
  if (status === 'PAID') await sendConfirmation(orderId);
  return status;
}
