#!/bin/bash
# Example deploy script for Azure Container Apps
# Requires Azure CLI to be installed and authenticated

RESOURCE_GROUP="my-saas-rg"
ENVIRONMENT="my-saas-env"
APP_NAME="saas-boilerplate"
LOCATION="eastus"
REGISTRY_NAME="mysaasregistry"

echo "Building Docker image..."
az acr build --registry $REGISTRY_NAME --image $APP_NAME:latest .

echo "Deploying to Azure Container Apps..."
az containerapp up \
  --name $APP_NAME \
  --resource-group $RESOURCE_GROUP \
  --location $LOCATION \
  --environment $ENVIRONMENT \
  --image $REGISTRY_NAME.azurecr.io/$APP_NAME:latest \
  --target-port 3000 \
  --ingress external \
  --query properties.configuration.ingress.fqdn

echo "Deployment complete!"
