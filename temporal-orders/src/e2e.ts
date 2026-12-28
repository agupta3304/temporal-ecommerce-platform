// End-to-end integration test: starts a mock Spring Boot-compatible API and Temporal Workers, then exercises waiting tasks, payment confirmation, webhook Signals, expiry/reconciliation, cancellation races, worker restarts and notification backlog recovery. Uses mock payment IDs only.
// Needs a Temporal server. Starts its own mock API and workers.
import assert from 'node:assert';
import { NativeConnection, Worker } from '@temporalio/worker';
import * as activities from './activities';
import { createOrderClient } from './client';
import { mockServer } from './mock-api';
import { connectionOptions, namespace, NOTIFY_QUEUE, PAYMENT_QUEUE } from './shared';

async function main() {
  process.env.ORDER_API_URL = 'http://localhost:18186';
  mockServer.listen(18186);
  const connection = await NativeConnection.connect(connectionOptions());
  const make = () => Promise.all([
    Worker.create({ connection, namespace: namespace(), taskQueue: PAYMENT_QUEUE, activities, workflowsPath: require.resolve('./workflows') }),
    Worker.create({ connection, namespace: namespace(), taskQueue: NOTIFY_QUEUE, activities }),
  ]);
  const orders = await createOrderClient();
  const base = Math.floor(Date.now() / 1000) % 100000 * 10;
  const pass = (m: string) => console.log('PASS', m);

  // Order accepted while no worker is running: state waits in Temporal.
  const waiting = await orders.start(base + 1, 60_000);
  let workers = await make();
  let runs = workers.map((w) => w.run());
  assert.equal(await orders.confirm(base + 1, 'pay_ok'), 'PAID');
  assert.equal(await waiting.result(), 'PAID');
  pass('started without a worker, then confirmed through an Update');

  const signalled = await orders.start(base + 2, 60_000);
  await orders.captured(base + 2, 'pay_hook');
  assert.equal(await signalled.result(), 'PAID');
  pass('webhook Signal marks the order paid');

  assert.equal(await (await orders.start(base + 3, 2_000)).result(), 'EXPIRED');
  pass('unpaid order expires');
  assert.equal(await (await orders.start(base + 7, 2_000)).result(), 'PAID');
  pass('timeout reconciles a payment that was never confirmed');

  const bad = await orders.start(base + 4, 60_000);
  await assert.rejects(orders.confirm(base + 4, 'pay_bad'));
  assert.equal(await orders.status(base + 4), 'AWAITING_PAYMENT');
  pass('rejected payment fails the Update but keeps the order open');

  const toCancel = await orders.start(base + 5, 60_000);
  assert.equal(await orders.status(base + 5), 'AWAITING_PAYMENT'); // Query
  assert.equal(await orders.cancel(base + 5), 'CANCELLED');
  assert.equal(await toCancel.result(), 'CANCELLED');
  pass('Query, then cancel before payment');

  const race = await orders.start(base + 6, 60_000);
  const results = await Promise.all([orders.confirm(base + 6, 'pay_a'), orders.cancel(base + 6).catch(() => 'closed')]);
  assert.equal(await race.result(), results[0]);
  pass(`confirm and cancel together give one outcome: ${results[0]}`);

  workers.forEach((w) => w.shutdown());
  await Promise.all(runs);
  await orders.captured(base + 4, 'pay_later');
  workers = await make();
  runs = workers.map((w) => w.run());
  assert.equal(await bad.result(), 'PAID');
  pass('order resumes after a full worker restart');

  // Separate queue: with no notification worker the workflow stays open, payment already done.
  workers[1].shutdown();
  await runs[1];
  const held = await orders.start(base + 8, 60_000);
  assert.equal(await orders.confirm(base + 8, 'pay_ok'), 'PAID');
  assert.equal((await held.describe()).status.name, 'RUNNING');
  const notify = await Worker.create({ connection, namespace: namespace(), taskQueue: NOTIFY_QUEUE, activities });
  const notifyRun = notify.run();
  assert.equal(await held.result(), 'PAID');
  pass('notification backlog drains when its worker returns');
  workers[0].shutdown();
  notify.shutdown();
  await Promise.all([runs[0], notifyRun]);
  await connection.close();
  await orders.client.connection.close();
  mockServer.close();
}

main().catch((err) => { console.error(err); process.exit(1); });
