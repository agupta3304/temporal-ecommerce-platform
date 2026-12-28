<!-- Teaching guide for the nine modules. Commands and examples are tied to this repository's queues, services, namespaces and scripts; verify live cluster names before running operational commands. -->

# Course guide: nine modules on this project

Commands assume Temporal is in namespace `temporal-scaling1` with deployments named `temporal-frontend`, `temporal-history`, `temporal-matching`, `temporal-worker`. Confirm with `scripts/discover.ps1`. `temporal` CLI commands need `kubectl -n temporal-scaling1 port-forward svc/temporal-frontend 7233`.

## 1. Architecture and TypeScript SDK foundations
- Problem solved: an order survives restarts and outages between checkout and payment.
- Frontend accepts requests; History stores each workflow's events and timers; Matching hands tasks to pollers; the internal Worker service runs system jobs (not your code).
- In code: Workflow `src/workflows.ts`, Activities `src/activities.ts`, Workers `src/worker.ts`, Client `src/client.ts`, Task Queues `src/shared.ts`.
- Self-hosted: you run the servers, database, upgrades and backups. Temporal Cloud: Temporal runs the service; you still run Workers and Clients.
- Exercise: start an order with workers scaled to 0, inspect it in the UI, then scale them back.

## 2. Self-hosted deployment
- Topology: Frontend, History, Matching and Worker services, PostgreSQL (persistence and Visibility), UI; your workers and gateway in namespace `temporal-orders`.
- Dev: `temporal server start-dev`. Test: Kind. Production: managed Kubernetes, external HA database, TLS, separate clusters or at least separate namespaces and credentials.
- Containers: `Dockerfile`, `k8s/app.yaml`. Connectivity: `TEMPORAL_ADDRESS` uses Service DNS.
- Exercise: set a wrong port, read the worker logs, fix it.

## 3. Persistence, Visibility and History Shards
- Persistence holds execution state and Event History. Visibility indexes executions for searching.
- A workflow ID is hashed to one History Shard; shards are spread across History pods. The count is fixed at first initialisation, so read yours, do not change it: look for `numHistoryShards` in the server ConfigMap.
- More shards allow more parallelism but cost more memory and database load.
- Retention: `temporal operator namespace describe default`. Search: `temporal workflow list --query 'WorkflowType="orderPaymentWorkflow" AND ExecutionStatus="Running"'`
- History size: `temporal workflow show -w order-<id>`.
- Database growth: run `SELECT pg_size_pretty(pg_database_size('temporal'));` before and after a load test.

## 4. Scaling Server services
- `kubectl -n temporal-scaling1 scale deploy temporal-frontend --replicas=2` (same for history, matching). If installed with Helm, make the change in values, or the next upgrade reverts it.
- Signals: Frontend: request rate and latency. History: CPU, memory, shard lock and persistence latency. Matching: task schedule-to-start with idle workers.
- More History pods cannot exceed the shard count or fix a slow database.

## 5. Scaling TypeScript Workers
- Two queues: `order-payments` and `order-notifications` (rate limited by `NOTIFY_PER_SECOND`), so slow email cannot block payments.
- Tune `MAX_ACTIVITIES`, `MAX_WORKFLOW_TASKS`, replicas. Change one at a time.
- Backlog: `temporal task-queue describe --task-queue order-payments`.
- Razorpay rate limits are a downstream cap: more replicas will not help once you reach them.

## 6. Kubernetes and resilience
- `k8s/app.yaml` has Deployments, a Service, ConfigMap, Secret, requests and limits, probes, PodDisruptionBudgets, topology spread and an HPA.
- HPA on CPU misses I/O-bound backlog; watch schedule-to-start too.
- Exercises: delete a worker pod during a load test; drain a node with `kubectl drain <node> --ignore-daemonsets --delete-emptydir-data`, then `kubectl uncordon <node>`.
- A single PostgreSQL pod is a single point of failure. Replicating Temporal services does not remove it.

## 7. Monitoring and capacity planning
- `k8s/monitoring.yaml`: scraping, dashboard and three alerts. In Prometheus, check that server metric names match before relying on them.
- Watch: throughput, service latency and errors, schedule-to-start, free slots, persistence latency, pod CPU and memory.
- Capacity: measure the highest rate one worker sustains within your latency target, then plan replicas = peak rate / that rate, plus 30-50% headroom.

## 8. Load testing
Use the mock API, never Razorpay. Point `ORDER_API_URL` at a machine running `npm run mock-api`, then port-forward Frontend and run `npm run loadtest -- <total-orders> <concurrency>`. Restore the URL afterwards.

Record the results in the run manual (stages: 1000 at 10, 10000 at 25, 25000 at 50, 100000 at 50).

## 9. Production operations
- Configuration: ConfigMap per environment; secrets in a secret manager, rotated. Never put secrets or card data in workflow inputs.
- Server upgrades: read release notes, go one minor version at a time, update database schema first, rehearse in test, watch errors and latency.
- Worker changes: running workflows replay their history, so guard logic changes with `patched()` or Worker Versioning. Replay-test saved histories with `Worker.runReplayHistory`.
- Security: TLS/mTLS on Frontend, an authorizer, NetworkPolicies, UI not exposed publicly. The shared token here is a lab measure.
- Backup: `scripts/backup.ps1`. Restore with `pg_restore` into an empty database while Temporal services are scaled to 0, then verify workflows. A backup is untested until restored. After a restore, reconcile orders with Razorpay.
- Incidents: check pods and events, then Frontend errors, persistence latency, backlog, worker logs, in that order.
