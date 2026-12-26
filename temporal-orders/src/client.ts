// Client-side operations used by the gateway and test programs. Connects to the configured Temporal namespace, starts one workflow per order ID, sends payment confirmations/Signals/cancellation Updates, and queries current order status.
import { Client, Connection } from '@temporalio/client';
import { connectionOptions, namespace, PAYMENT_QUEUE, workflowId } from './shared';
import { cancelOrder, confirmPayment, getStatus, orderPaymentWorkflow, paymentCaptured } from './workflows';

export async function createOrderClient() {
  const client = new Client({ connection: await Connection.connect(connectionOptions()), namespace: namespace() });
  const handle = (orderId: number) => client.workflow.getHandle(workflowId(orderId));
  return {
    client,
    start: (orderId: number, windowMs = Number(process.env.PAYMENT_WINDOW_MS ?? 30 * 60_000)) =>
      client.workflow.start(orderPaymentWorkflow, {
        taskQueue: PAYMENT_QUEUE,
        workflowId: workflowId(orderId),
        args: [orderId, windowMs],
        workflowIdConflictPolicy: 'USE_EXISTING',
      }),
    confirm: (orderId: number, paymentId: string) => handle(orderId).executeUpdate(confirmPayment, { args: [paymentId] }),
    captured: (orderId: number, paymentId: string) => handle(orderId).signal(paymentCaptured, paymentId),
    cancel: (orderId: number) => handle(orderId).executeUpdate(cancelOrder),
    status: (orderId: number) => handle(orderId).query(getStatus),
  };
}
