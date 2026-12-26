<!-- Project overview and quick-start guide. The TypeScript gateway connects the Spring Boot API to Temporal; workers execute durable workflow tasks. The full student walkthrough and operational details live in docs/GUIDE.md. -->

# Temporal Orders (TypeScript)

Durable payment workflow for `onlineshoppingapi`, running on an existing Temporal cluster.

    React -> Spring Boot API -> order-gateway (TS) -> Temporal -> workers (TS) -> Spring Boot /api/internal

Spring Boot keeps the database and Razorpay keys. If the gateway URL is empty or unreachable, payments are settled directly as before.

## Try it locally first (no cluster, no Razorpay)
Install the Temporal CLI, then:

    temporal server start-dev
    npm install
    npm run build
    npm run e2e

## Deploy to kind-temporal-scaling1
1. `./scripts/discover.ps1`, then correct `TEMPORAL_ADDRESS` in `k8s/app.yaml` and the labels in `k8s/monitoring.yaml`.
2. In the Spring Boot `.env` set `TEMPORAL_GATEWAY_URL=http://localhost:8088` and `INTERNAL_TOKEN=<random, 16+ characters>`. Restart the API.
3. `./scripts/deploy.ps1 -InternalToken <same value>`
4. `kubectl -n temporal-orders port-forward svc/order-gateway 8088`
5. `kubectl apply -f k8s/monitoring.yaml` (after the monitoring stack is installed)

The full run and demo steps are in the PDF manual.

See `docs/GUIDE.md` for the nine course modules.
