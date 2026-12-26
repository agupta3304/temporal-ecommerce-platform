// Local/test-only stand-in for Spring Boot internal payment endpoints. It stores synthetic order states in memory and simulates successful, rejected and reconciled payments; it does not contact Razorpay or persist production data.
// Stand-in for the Spring Boot internal endpoints: for tests and load tests only. No real payments.
import { createServer } from 'node:http';

const orders = new Map<string, string>();
const delay = Number(process.env.MOCK_LATENCY_MS ?? 50);

export const mockServer = createServer((req, res) => {
  const [, id, action] = req.url?.match(/payments\/(\d+)\/(\w+)/) ?? [];
  let body = '';
  req.on('data', (c) => (body += c));
  req.on('end', () => setTimeout(() => {
    let status = orders.get(id) ?? 'AWAITING_PAYMENT';
    if (action === 'settle') {
      if (body.includes('pay_bad')) return void res.writeHead(400).end();
      status = 'PAID';
    }
    // Order ids ending in 7 behave as "paid at the gateway but never confirmed".
    if (action === 'reconcile' && id.endsWith('7')) status = 'PAID';
    if (action === 'expire' && status !== 'PAID') status = 'EXPIRED';
    if (action === 'cancel' && status === 'AWAITING_PAYMENT') status = 'CANCELLED';
    orders.set(id, status);
    res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ status }));
  }, delay));
});

if (require.main === module) mockServer.listen(Number(process.env.MOCK_PORT ?? 8186), () => console.log('mock API listening'));
