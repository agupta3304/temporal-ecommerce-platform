# Build the Temporal TypeScript image, load it into the selected Kind cluster, create/update the namespace Secret, apply worker/gateway resources, discover the Temporal Frontend Service and patch its DNS address. The supplied token must match Spring Boot INTERNAL_TOKEN; never commit or expose it.
param([Parameter(Mandatory)][string]$InternalToken)   # same value as INTERNAL_TOKEN in the Spring Boot .env
$ErrorActionPreference = "Stop"
function Check { if ($LASTEXITCODE -ne 0) { throw "Previous command failed" } }
kubectl config use-context kind-temporal-scaling1; Check
docker build -t temporal-orders:1.0.0 .; Check
kind load docker-image temporal-orders:1.0.0 --name temporal-scaling1; Check
kubectl create namespace temporal-orders --dry-run=client -o yaml | kubectl apply -f -; Check
kubectl -n temporal-orders create secret generic temporal-orders --from-literal=INTERNAL_TOKEN=$InternalToken --dry-run=client -o yaml | kubectl apply -f -; Check
kubectl -n temporal-orders apply -f k8s/app.yaml; Check
$svc = kubectl get svc -n temporal-scaling1 -l app.kubernetes.io/component=frontend -o json | ConvertFrom-Json
$frontend = $svc.items | Where-Object { $_.spec.clusterIP -ne "None" } | Select-Object -First 1
if (-not $frontend) { throw "No frontend Service found. Run scripts/discover.ps1" }
$address = "$($frontend.metadata.name).temporal-scaling1.svc.cluster.local:7233"
$patch = @{ data = @{ TEMPORAL_ADDRESS = $address } } | ConvertTo-Json -Compress
$patch | Set-Content -Encoding ascii "$env:TEMP\cm-patch.json"
kubectl -n temporal-orders patch configmap temporal-orders --type merge --patch-file "$env:TEMP\cm-patch.json"; Check
kubectl -n temporal-orders rollout restart deployment/order-worker deployment/notification-worker deployment/order-gateway; Check
kubectl -n temporal-orders rollout status deployment/order-worker --timeout=3m; Check
kubectl -n temporal-orders rollout status deployment/order-gateway --timeout=3m; Check
"Now run: kubectl -n temporal-orders port-forward svc/order-gateway 8088"
