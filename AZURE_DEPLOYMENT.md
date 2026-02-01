# Azure Deployment Guide for DMS (Naab) Application

This document outlines all the steps to deploy the DMS frontend and backend applications on Azure.

## Prerequisites

- Azure CLI installed and logged in
- Docker installed (for local image building)
- Access to Azure subscription with $200 free credits
- GitHub repositories for frontend and backend

## Architecture Overview

- **Frontend**: Azure Web App for Containers (naab-app-fe)
- **Backend**: Azure Web App for Containers (naab-app-be)
- **Database**: Azure PostgreSQL Flexible Server (naab-postgres-italy)
- **Container Registry**: Azure Container Registry (naabacritaly)
- **Region**: Italy North

## Current Infrastructure

| Resource | Name | Location | URL |
|----------|------|----------|-----|
| Resource Group | naab-italy-rg | Italy North | - |
| Container Registry | naabacritaly | Italy North | naabacritaly.azurecr.io |
| PostgreSQL | naab-postgres-italy | Italy North | naab-postgres-italy.postgres.database.azure.com |
| App Service Plan | naab-plan-italy | Italy North | - |
| Backend Web App | naab-app-be | Italy North | https://naab-app-be.azurewebsites.net |
| Frontend Web App | naab-app-fe | Italy North | https://naab-app-fe.azurewebsites.net |

## Performance Optimizations (Pre-configured)

- **Always On**: Enabled (prevents cold starts)
- **HTTPS Only**: Enabled (security)
- **Health Check**: `/api/v1/health` (backend)
- **App Service Plan**: S1 Standard (supports Always On)
- **Continuous Deployment**: Enabled via ACR webhooks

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
az group create --name naab-italy-rg --location italynorth
```

### 4. Create Azure Container Registry

```bash
az acr create --name naabacritaly --resource-group naab-italy-rg --sku Basic --admin-enabled true --location italynorth
```

### 5. Create PostgreSQL Flexible Server

```bash
az postgres flexible-server create \
  --name naab-postgres-italy \
  --resource-group naab-italy-rg \
  --location italynorth \
  --admin-user naabadmin \
  --admin-password "YourSecurePassword123!" \
  --sku-name Standard_B1ms \
  --storage-size 32 \
  --tier Burstable \
  --version 16 \
  --public-access 0.0.0.0 \
  --yes
```

**Note**: The B1ms tier is the most cost-effective option (~$15/month).

### 6. Create Database

```bash
az postgres flexible-server db create \
  --resource-group naab-italy-rg \
  --server-name naab-postgres-italy \
  --database-name naab_db
```

### 7. Add Firewall Rule for PostgreSQL

```bash
az postgres flexible-server firewall-rule create \
  --name naab-postgres-italy \
  --resource-group naab-italy-rg \
  --rule-name AllowAll \
  --start-ip-address 0.0.0.0 \
  --end-ip-address 255.255.255.255
```

### 8. Create App Service Plan (S1 for Always On support)

```bash
az appservice plan create \
  --name naab-plan-italy \
  --resource-group naab-italy-rg \
  --sku S1 \
  --is-linux \
  --location italynorth
```

**Important**: Use S1 tier or higher to enable Always On feature.

### 9. Create Backend Web App

```bash
az webapp create \
  --name naab-app-be \
  --resource-group naab-italy-rg \
  --plan naab-plan-italy \
  --deployment-container-image-name naabacritaly.azurecr.io/dms-backend:latest
```

### 10. Create Frontend Web App

```bash
az webapp create \
  --name naab-app-fe \
  --resource-group naab-italy-rg \
  --plan naab-plan-italy \
  --deployment-container-image-name naabacritaly.azurecr.io/dms-frontend:latest
```

### 11. Configure ACR Credentials for Web Apps

```bash
# Get ACR credentials
az acr credential show --name naabacritaly

# Configure for backend
az webapp config container set \
  --name naab-app-be \
  --resource-group naab-italy-rg \
  --container-registry-url https://naabacritaly.azurecr.io \
  --container-registry-user naabacritaly \
  --container-registry-password <ACR_PASSWORD>

# Configure for frontend
az webapp config container set \
  --name naab-app-fe \
  --resource-group naab-italy-rg \
  --container-registry-url https://naabacritaly.azurecr.io \
  --container-registry-user naabacritaly \
  --container-registry-password <ACR_PASSWORD>
```

### 12. Configure Backend Environment Variables

```bash
az webapp config appsettings set --name naab-app-be --resource-group naab-italy-rg --settings \
  NODE_ENV=production \
  PORT=3000 \
  HOST=0.0.0.0 \
  FE_URL=https://naab-app-fe.azurewebsites.net \
  CORS_ORIGIN=https://naab-app-fe.azurewebsites.net \
  DATABASE_URL="postgresql://naabadmin:YourSecurePassword123!@naab-postgres-italy.postgres.database.azure.com:5432/naab_db?sslmode=require" \
  LOG_LEVEL=info \
  BETTER_AUTH_SECRET="<32+ character secret WITHOUT the word 'change'>" \
  BETTER_AUTH_URL=https://naab-app-be.azurewebsites.net \
  WEBSITES_PORT=3000
  # Add other environment variables as needed (AWS, Stripe, Google OAuth, etc.)
```

**Important**: The `BETTER_AUTH_SECRET` must be at least 32 characters and must NOT contain the word "change" in production.

### 13. Configure Frontend Environment Variables

```bash
az webapp config appsettings set --name naab-app-fe --resource-group naab-italy-rg --settings \
  WEBSITES_PORT=3000
```

### 14. Enable Performance Optimizations

```bash
# Enable Always On and Health Check for Backend
az webapp config set --name naab-app-be --resource-group naab-italy-rg \
  --always-on true \
  --generic-configurations '{"healthCheckPath": "/api/v1/health"}'

# Enable HTTPS Only for Backend
az webapp update --name naab-app-be --resource-group naab-italy-rg --https-only true

# Enable Always On for Frontend
az webapp config set --name naab-app-fe --resource-group naab-italy-rg --always-on true

# Enable HTTPS Only for Frontend
az webapp update --name naab-app-fe --resource-group naab-italy-rg --https-only true
```

### 15. Enable Continuous Deployment

```bash
az webapp deployment container config --name naab-app-be --resource-group naab-italy-rg --enable-cd true
az webapp deployment container config --name naab-app-fe --resource-group naab-italy-rg --enable-cd true
```

### 16. Create ACR Webhooks for Auto-Deploy

```bash
# Get webhook URLs
BE_WEBHOOK=$(az webapp deployment container show-cd-url --name naab-app-be --resource-group naab-italy-rg --query "CI_CD_URL" -o tsv)
FE_WEBHOOK=$(az webapp deployment container show-cd-url --name naab-app-fe --resource-group naab-italy-rg --query "CI_CD_URL" -o tsv)

# Create webhooks
az acr webhook create --name webhookNaabBe --registry naabacritaly --uri $BE_WEBHOOK --actions push --scope dms-backend:latest
az acr webhook create --name webhookNaabFe --registry naabacritaly --uri $FE_WEBHOOK --actions push --scope dms-frontend:latest
```

### 17. Build and Push Docker Images

```bash
# Login to ACR
az acr login --name naabacritaly

# Build and push backend
cd dms-be
docker build -t naabacritaly.azurecr.io/dms-backend:latest .
docker push naabacritaly.azurecr.io/dms-backend:latest

# Build and push frontend (with build arg)
cd dms-fe
docker build -t naabacritaly.azurecr.io/dms-frontend:latest --build-arg VITE_API_BASE_URL=https://naab-app-be.azurewebsites.net .
docker push naabacritaly.azurecr.io/dms-frontend:latest
```

### 18. Run Database Migrations

```bash
cd dms-be
$env:DATABASE_URL="postgresql://naabadmin:YourSecurePassword123!@naab-postgres-italy.postgres.database.azure.com:5432/naab_db?sslmode=require"
bun run db:migrate
bun run db:seed
```

### 19. Restart Web Apps

```bash
az webapp restart --name naab-app-be --resource-group naab-italy-rg
az webapp restart --name naab-app-fe --resource-group naab-italy-rg
```

## GitHub Actions Configuration

Update the following secrets in both GitHub repositories:

| Secret Name      | Value                                                     |
| ---------------- | --------------------------------------------------------- |
| ACR_LOGIN_SERVER | naabacritaly.azurecr.io                                   |
| ACR_USERNAME     | naabacritaly                                              |
| ACR_PASSWORD     | (Get from `az acr credential show --name naabacritaly`)   |

### Backend GitHub Actions Workflow

Update `.github/workflows/main_dms-backend-api.yml`:

```yaml
env:
  IMAGE_NAME: dms-backend

# In the build-and-push step:
tags: |
  ${{ secrets.ACR_LOGIN_SERVER }}/${{ env.IMAGE_NAME }}:latest
  ${{ secrets.ACR_LOGIN_SERVER }}/${{ env.IMAGE_NAME }}:${{ github.sha }}
```

### Frontend GitHub Actions Workflow

Update `.github/workflows/main_dms-frontend.yml`:

```yaml
env:
  IMAGE_NAME: dms-frontend

# In the build-and-push step, add build-arg:
build-args: |
  VITE_API_BASE_URL=https://naab-app-be.azurewebsites.net

tags: |
  ${{ secrets.ACR_LOGIN_SERVER }}/${{ env.IMAGE_NAME }}:latest
  ${{ secrets.ACR_LOGIN_SERVER }}/${{ env.IMAGE_NAME }}:${{ github.sha }}
```

## URLs

- **Frontend**: https://naab-app-fe.azurewebsites.net
- **Backend**: https://naab-app-be.azurewebsites.net
- **Backend API Docs**: https://naab-app-be.azurewebsites.net/api-docs
- **Database**: naab-postgres-italy.postgres.database.azure.com

## Troubleshooting

### Check Logs

```bash
# Enable Docker logging
az webapp log config --name naab-app-be --resource-group naab-italy-rg --docker-container-logging filesystem

# Tail logs
az webapp log tail --name naab-app-be --resource-group naab-italy-rg
```

### Common Issues

1. **"Invalid environment variables" error**: Check that `BETTER_AUTH_SECRET` doesn't contain the word "change" and is at least 32 characters.

2. **Container not starting**: Ensure `WEBSITES_PORT` is set to match the port your app listens on (3000 for both FE and BE).

3. **Database connection timeout**: Add a firewall rule to allow connections from Azure services or your local IP.

4. **Cold starts**: Verify Always On is enabled (`az webapp show --name naab-app-be --resource-group naab-italy-rg --query "siteConfig.alwaysOn"`).

## Cost Optimization Tips

1. Use the **B1ms** SKU for PostgreSQL (~$15/month) instead of higher tiers.
2. Use **S1** App Service plan for Web Apps (required for Always On).
3. Use **Basic** SKU for Container Registry.
4. Consider using Azure Free Tier when available.

## Clean Up

To delete all resources:

```bash
az group delete --name naab-italy-rg --yes --no-wait
```

## Migration from Old Infrastructure

If migrating from the old Israel Central deployment:

1. Export database: `pg_dump -h naab-postgres.postgres.database.azure.com -U naabadmin -d naab_db > backup.sql`
2. Import to new database: `psql -h naab-postgres-italy.postgres.database.azure.com -U naabadmin -d naab_db < backup.sql`
3. Update GitHub secrets to new ACR
4. Update any custom domains
5. Delete old resource group: `az group delete --name naab-rg --yes --no-wait`
