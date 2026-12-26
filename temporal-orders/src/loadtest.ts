// Generates concurrent synthetic order workflows and reports throughput and latency percentiles. Point ORDER_API_URL at the mock API; do not run this test against real payment endpoints. Arguments: total order count and concurrent virtual users.
// Usage: node lib/loadtest.js <totalOrders> <concurrency>   (mock API only, never real Razorpay)
import { createOrderClient } from './client';

async function main() {
  const total = Number(process.argv[2] ?? 100);
  const concurrency = Number(process.argv[3] ?? 10);
  const orders = await createOrderClient();
  const latencies: number[] = [];
  let next = 0;
  let failed = 0;
  let stopped = false;
  const base = (Math.floor(Date.now() / 1000) % 20_000) * 100_000;
  const started = Date.now();
  const rate = () => +(latencies.length / ((Date.now() - started) / 1000)).toFixed(2);
  const progress = setInterval(() => console.log(`done=${latencies.length} failed=${failed} rate=${rate()}/s`), 5000);

  async function virtualUser() {
    while (next < total && !stopped) {
      const orderId = base + next++;
      const t0 = Date.now();
      try {
        const handle = await orders.start(orderId, 10 * 60_000);
        await orders.confirm(orderId, `pay_load_${orderId}`);
        await handle.result();
        latencies.push(Date.now() - t0);
      } catch (err) {
        if (failed++ === 0) console.error(err);
        // Stop condition: more than 5% failures.
        if (failed > 20 && failed > 0.05 * (failed + latencies.length)) stopped = true;
      }
    }
  }
  await Promise.all(Array.from({ length: concurrency }, virtualUser));
  clearInterval(progress);
  latencies.sort((a, b) => a - b);
  const pct = (p: number) => latencies[Math.min(latencies.length - 1, Math.floor(p * latencies.length))];
  console.log(JSON.stringify({ total, concurrency, completed: latencies.length, failed, stopped,
    seconds: +((Date.now() - started) / 1000).toFixed(1), throughputPerSec: rate(),
    p50ms: pct(0.5), p95ms: pct(0.95), p99ms: pct(0.99) }));
  await orders.client.connection.close();
}

main().catch((err) => { console.error(err); process.exit(1); });
