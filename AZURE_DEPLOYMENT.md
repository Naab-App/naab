# Azure Deployment Guide for DMS (Naab) Application

This document outlines all the steps to deploy the DMS frontend and backend applications on Azure.

## Prerequisites

- Azure CLI installed and logged in
- Docker installed (for local image building)
- Access to Azure subscription with $200 free credits
- GitHub repositories for frontend and backend

## Architecture Overview

- **Frontend**: Azure Web App for Containers (naab-fe)
- **Backend**: Azure Web App for Containers (naab-be)
- **Database**: Azure PostgreSQL Flexible Server (naab-postgres)
- **Container Registry**: Azure Container Registry (naabacr)
- **Region**: Israel Central (with Europe as fallback)

## Deployment Steps

### 1. Login to Azure

```bash
az login --use-device-code
```

Follow the device code authentication flow.

### 2. Set Subscription (if needed)

```bash
az account set --subscription "Azure subscription 1"
```

### 3. Create Resource Group

```bash
az group create --name naab-rg --location israelcentral
```

### 4. Create Azure Container Registry

```bash
az acr create --name naabacr --resource-group naab-rg --sku Basic --admin-enabled true --location israelcentral
```

### 5. Create PostgreSQL Flexible Server

```bash
az postgres flexible-server create \
  --name naab-postgres \
  --resource-group naab-rg \
  --location israelcentral \
  --admin-user naabadmin \
  --admin-password "NaabPass123!" \
  --database-name naab_db \
  --sku-name Standard_B1ms \
  --storage-size 32 \
  --tier Burstable \
  --version 16 \
  --public-access 0.0.0.0
```

**Note**: The B1ms tier is the most cost-effective option (~$15/month).

### 6. Add Firewall Rule for PostgreSQL (for local migrations)

```bash
az postgres flexible-server firewall-rule create \
  --name naab-postgres \
  --resource-group naab-rg \
  --rule-name AllowLocalDev \
  --start-ip-address 0.0.0.0 \
  --end-ip-address 255.255.255.255
```

### 7. Create App Service Plan

```bash
az appservice plan create \
  --name naab-plan \
  --resource-group naab-rg \
  --sku B1 \
  --is-linux \
  --location israelcentral
```

### 8. Create Backend Web App

```bash
az webapp create \
  --name naab-be \
  --resource-group naab-rg \
  --plan naab-plan \
  --deployment-container-image-name naabacr.azurecr.io/dms-backend:latest
```

### 9. Create Frontend Web App

```bash
az webapp create \
  --name naab-fe \
  --resource-group naab-rg \
  --plan naab-plan \
  --deployment-container-image-name naabacr.azurecr.io/dms-frontend:latest
```

### 10. Configure ACR Credentials for Web Apps

```bash
# Get ACR credentials
az acr credential show --name naabacr

# Configure for backend
az webapp config container set \
  --name naab-be \
  --resource-group naab-rg \
  --docker-registry-server-url https://naabacr.azurecr.io \
  --docker-registry-server-user naabacr \
  --docker-registry-server-password <ACR_PASSWORD>

# Configure for frontend
az webapp config container set \
  --name naab-fe \
  --resource-group naab-rg \
  --docker-registry-server-url https://naabacr.azurecr.io \
  --docker-registry-server-user naabacr \
  --docker-registry-server-password <ACR_PASSWORD>
```

### 11. Configure Backend Environment Variables

```bash
az webapp config appsettings set --name naab-be --resource-group naab-rg --settings \
  NODE_ENV=production \
  PORT=3000 \
  HOST=0.0.0.0 \
  FE_URL=https://naab-fe.azurewebsites.net \
  CORS_ORIGIN=https://naab-fe.azurewebsites.net \
  DATABASE_URL="postgresql://naabadmin:NaabPass123!@naab-postgres.postgres.database.azure.com:5432/naab_db?sslmode=require" \
  LOG_LEVEL=info \
  BETTER_AUTH_SECRET="<32+ character secret WITHOUT the word 'change'>" \
  BETTER_AUTH_URL=https://naab-be.azurewebsites.net \
  WEBSITES_PORT=3000
  # Add other environment variables as needed (AWS, Stripe, Google OAuth, etc.)
```

**Important**: The `BETTER_AUTH_SECRET` must be at least 32 characters and must NOT contain the word "change" in production.

### 12. Configure Frontend Environment Variables

```bash
az webapp config appsettings set --name naab-fe --resource-group naab-rg --settings \
  WEBSITES_PORT=3000
```

### 13. Enable Continuous Deployment

```bash
az webapp deployment container config --name naab-be --resource-group naab-rg --enable-cd true
az webapp deployment container config --name naab-fe --resource-group naab-rg --enable-cd true
```

### 14. Build and Push Docker Images

```bash
# Login to ACR
az acr login --name naabacr

# Build and push backend
cd dms-be
docker build -t naabacr.azurecr.io/dms-backend:latest .
docker push naabacr.azurecr.io/dms-backend:latest

# Build and push frontend (with build arg)
cd dms-fe
docker build -t naabacr.azurecr.io/dms-frontend:latest --build-arg VITE_API_BASE_URL=https://naab-be.azurewebsites.net .
docker push naabacr.azurecr.io/dms-frontend:latest
```

### 15. Run Database Migrations

```bash
cd dms-be
$env:DATABASE_URL="postgresql://naabadmin:NaabPass123!@naab-postgres.postgres.database.azure.com:5432/naab_db?sslmode=require"
bun run db:migrate
bun run db:seed
```

### 16. Restart Web Apps

```bash
az webapp restart --name naab-be --resource-group naab-rg
az webapp restart --name naab-fe --resource-group naab-rg
```

## GitHub Actions Configuration

Update the following secrets in both GitHub repositories:

| Secret Name      | Value                                              |
| ---------------- | -------------------------------------------------- |
| ACR_LOGIN_SERVER | naabacr.azurecr.io                                 |
| ACR_USERNAME     | naabacr                                            |
| ACR_PASSWORD     | (Get from `az acr credential show --name naabacr`) |

## URLs

- **Frontend**: https://naab-fe.azurewebsites.net
- **Backend**: https://naab-be.azurewebsites.net
- **Database**: naab-postgres.postgres.database.azure.com

## Troubleshooting

### Check Logs

```bash
# Enable Docker logging
az webapp log config --name naab-be --resource-group naab-rg --docker-container-logging filesystem

# Tail logs
az webapp log tail --name naab-be --resource-group naab-rg
```

### Common Issues

1. **"Invalid environment variables" error**: Check that `BETTER_AUTH_SECRET` doesn't contain the word "change" and is at least 32 characters.

2. **Container not starting**: Ensure `WEBSITES_PORT` is set to match the port your app listens on (3000 for both FE and BE).

3. **Database connection timeout**: Add a firewall rule to allow connections from Azure services or your local IP.

## Cost Optimization Tips

1. Use the **B1ms** SKU for PostgreSQL (~$15/month) instead of higher tiers.
2. Use **B1** App Service plan for Web Apps.
3. Use **Basic** SKU for Container Registry.
4. Consider using Azure Free Tier when available.

## Clean Up

To delete all resources:

```bash
az group delete --name naab-rg --yes --no-wait
```
