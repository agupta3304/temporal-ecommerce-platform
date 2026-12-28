// Authenticated HTTP adapter between Spring Boot and the Temporal TypeScript SDK. Validates the shared internal token, exposes health/status/start/confirm/captured/cancel routes, and translates HTTP requests into Client calls. Keep this service private to the application network.
// Small HTTP front door so the Java API can reach Temporal through the TypeScript SDK.
import { timingSafeEqual } from 'node:crypto';
import { hostname } from 'node:os';
import { createServer, type IncomingMessage } from 'node:http';
import { createOrderClient } from './client';

const token = Buffer.from(process.env.INTERNAL_TOKEN ?? '');
const authorised = (req: IncomingMessage) => {
  const given = Buffer.from(String(req.headers['x-internal-token'] ?? ''));
  return given.length === token.length && timingSafeEqual(given, token);
};

async function readJson(req: IncomingMessage): Promise<{ paymentId?: string }> {
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 10_000) throw new Error('Body too large');
  }
  return body ? JSON.parse(body) : {};
}

async function main() {
  if (token.length < 16) throw new Error('Set INTERNAL_TOKEN to at least 16 characters');
  const orders = await createOrderClient();
  createServer(async (req, res) => {
    const send = (code: number, body: unknown) => {
      res.writeHead(code, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(body));
    };
    try {
      if (req.url === '/healthz') {
        await orders.client.connection.workflowService.getSystemInfo({});
        return send(200, { ok: true, pod: hostname() });
      }
      if (!authorised(req)) return send(401, { message: 'Unauthorized' });
      const match = req.url?.match(/^\/orders\/(\d+)(?:\/(confirm|captured|cancel))?$/);
      if (!match) return send(404, { message: 'Not found' });
      const orderId = Number(match[1]);
      const action = match[2];
      if (req.method === 'GET' && !action) return send(200, { status: await orders.status(orderId) });
      if (req.method !== 'POST') return send(405, { message: 'Method not allowed' });
      if (!action) {
        await orders.start(orderId);
        return send(202, { workflowId: `order-${orderId}` });
      }
      if (action === 'cancel') return send(200, { status: await orders.cancel(orderId) });
      const { paymentId } = await readJson(req);
      if (!paymentId) return send(400, { message: 'paymentId is required' });
      if (action === 'confirm') return send(200, { status: await orders.confirm(orderId, paymentId) });
      await orders.captured(orderId, paymentId);
      return send(202, {});
    } catch (err) {
      console.error(err);
      send(502, { message: 'Workflow request failed' });
    }
  }).listen(Number(process.env.PORT ?? 8088), () => console.log('gateway listening'));
}

main().catch((err) => { console.error(err); process.exit(1); });
