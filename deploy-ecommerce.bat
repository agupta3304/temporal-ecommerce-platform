
@echo off
setlocal
set KUBECONFIG=C:\Users\agupt\.kube\config
set KIND=C:\Tools\kind.exe
set CLUSTER=temporal-scaling1
set NAMESPACE=temporal-orders

echo ========================================
echo Loading Ecommerce Docker Images into Kind
echo ========================================

"%KIND%" load docker-image temporal-ecommerce-api:1.0 --name %CLUSTER%
if errorlevel 1 exit /b 1

"%KIND%" load docker-image temporal-ecommerce-frontend:1.0 --name %CLUSTER%
if errorlevel 1 exit /b 1

"%KIND%" load docker-image temporal-orders:1.0 --name %CLUSTER%
if errorlevel 1 exit /b 1

echo ========================================
echo Creating Application Namespace
echo ========================================

kubectl create namespace %NAMESPACE% --dry-run=client -o yaml | kubectl apply -f -
if errorlevel 1 exit /b 1

echo ========================================
echo Applying Application Secrets
echo ========================================

REM Secrets will be created separately before deployment.

echo ========================================
echo Deploying Spring Boot API and React UI
echo ========================================

kubectl apply -f temporal-orders/k8s/ecommerce-app.yaml
if errorlevel 1 exit /b 1

echo ========================================
echo Deploying Temporal Application
echo ========================================

kubectl apply -f temporal-orders/k8s/app.yaml
if errorlevel 1 exit /b 1

echo ========================================
echo Waiting for API Deployment
echo ========================================

kubectl rollout status deployment/onlineshoppingapi -n %NAMESPACE% --timeout=240s
if errorlevel 1 exit /b 1

echo ========================================
echo Waiting for Frontend Deployment
echo ========================================

kubectl rollout status deployment/ecommerce-frontend -n %NAMESPACE% --timeout=180s
if errorlevel 1 exit /b 1

echo ========================================
echo Waiting for Temporal Workers
echo ========================================

kubectl rollout status deployment/order-worker -n %NAMESPACE% --timeout=180s
if errorlevel 1 exit /b 1

kubectl rollout status deployment/notification-worker -n %NAMESPACE% --timeout=180s
if errorlevel 1 exit /b 1

kubectl rollout status deployment/order-gateway -n %NAMESPACE% --timeout=180s
if errorlevel 1 exit /b 1

echo ========================================
echo Deployed Application Pods
echo ========================================

kubectl get pods -n %NAMESPACE%

echo ========================================
echo Application Services
echo ========================================

kubectl get services -n %NAMESPACE%

echo ========================================
echo Ecommerce Deployment Completed
echo ========================================

endlocal
