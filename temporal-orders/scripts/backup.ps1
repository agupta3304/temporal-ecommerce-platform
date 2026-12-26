# Export both Temporal persistence and Visibility databases from the selected PostgreSQL Pod, then copy dump files to a timestamped local folder. Run with a database user that has dump permissions; test restore procedures separately.
# Backs up both Temporal databases. Usage: ./scripts/backup.ps1 -Pod <postgres-pod> -Namespace <ns> -User <db-user>
param([Parameter(Mandatory)][string]$Pod, [string]$Namespace = "temporal-scaling1", [string]$User = "temporal")
$ErrorActionPreference = "Stop"
$dir = "backups/$(Get-Date -Format yyyyMMdd-HHmm)"
New-Item -ItemType Directory -Force $dir | Out-Null
foreach ($db in "temporal", "temporal_visibility") {
  kubectl exec -n $Namespace $Pod -- pg_dump -U $User -Fc -f "/tmp/$db.dump" $db
  if ($LASTEXITCODE -ne 0) { throw "Backup of $db failed" }
  kubectl cp "$Namespace/${Pod}:/tmp/$db.dump" "$dir/$db.dump"
  if ($LASTEXITCODE -ne 0) { throw "Copy of $db failed" }
}
"Saved to $dir"
