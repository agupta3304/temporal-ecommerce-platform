# Read-only cluster discovery helper. Captures node, workload, Service, ConfigMap and Helm information to cluster-config for inspection. Treat these exports as sensitive: ConfigMaps and Helm values can contain credentials.
# Read-only. Shows the cluster and saves its current configuration to .\cluster-config
kubectl config use-context kind-temporal-scaling1
New-Item -ItemType Directory -Force cluster-config | Out-Null
kubectl get nodes -o wide | Tee-Object cluster-config/nodes.txt
kubectl get deploy,sts,svc,pods -n temporal-scaling1 --show-labels | Tee-Object cluster-config/temporal.txt
kubectl get cm -n temporal-scaling1 -o yaml | Out-File cluster-config/configmaps.yaml
helm list -A | Tee-Object cluster-config/helm.txt
helm list -n temporal-scaling1 -q | ForEach-Object { helm get values $_ -n temporal-scaling1 -a | Out-File "cluster-config/values-$_.yaml" }
"Review cluster-config before sharing it: values and ConfigMaps can contain passwords."
