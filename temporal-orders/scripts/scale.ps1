# Scale one Temporal server Deployment (Frontend, History or Matching) in temporal-scaling1, wait for rollout completion, then display the resulting Pods. If Helm owns the release, update Helm values too or a later upgrade may revert the manual scale.
# Usage: ./scripts/scale.ps1 -Service history -Replicas 3
param([Parameter(Mandatory)][ValidateSet("frontend","history","matching")][string]$Service,
      [Parameter(Mandatory)][ValidateRange(1,6)][int]$Replicas)
$sel = "app.kubernetes.io/component=$Service"
kubectl -n temporal-scaling1 scale deployment -l $sel --replicas=$Replicas
if ($LASTEXITCODE -ne 0) { throw "Scale failed" }
kubectl -n temporal-scaling1 rollout status deployment -l $sel --timeout=3m
kubectl -n temporal-scaling1 get pods -l $sel -o wide
