// Worker process entry point. Connects to the configured Temporal namespace and polls either the payment queue (including workflow code) or notification queue (rate-limited Activity execution). Run separate processes/Deployments with WORKER_ROLE to isolate workloads.
import { NativeConnection, Runtime, Worker } from '@temporalio/worker';
import * as activities from './activities';
import { connectionOptions, namespace, NOTIFY_QUEUE, PAYMENT_QUEUE } from './shared';

const num = (name: string, fallback: number) => Number(process.env[name] ?? fallback);

async function main() {
  Runtime.install({
    telemetryOptions: { metrics: { prometheus: { bindAddress: process.env.METRICS_ADDRESS ?? '0.0.0.0:9464' } } },
  });
  const connection = await NativeConnection.connect(connectionOptions());
  const role = process.env.WORKER_ROLE ?? 'payments';
  const common = {
    connection,
    namespace: namespace(),
    activities,
    maxConcurrentActivityTaskExecutions: num('MAX_ACTIVITIES', 50),
    shutdownGraceTime: '20s' as const,
  };
  const worker = await Worker.create(
    role === 'notifications'
      ? // Separate queue with a rate limit that protects the email provider.
        { ...common, taskQueue: NOTIFY_QUEUE, maxTaskQueueActivitiesPerSecond: num('NOTIFY_PER_SECOND', 20) }
      : {
          ...common,
          taskQueue: PAYMENT_QUEUE,
          workflowsPath: require.resolve('./workflows'),
          maxConcurrentWorkflowTaskExecutions: num('MAX_WORKFLOW_TASKS', 40),
        },
  );
  console.log(`${role} worker started`);
  await worker.run();
  await connection.close();
}

main().catch((err) => { console.error(err); process.exit(1); });
