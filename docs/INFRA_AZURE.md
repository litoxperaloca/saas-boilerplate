# Azure Infrastructure Baseline

This repository includes Infrastructure-as-Code assets for baseline Azure deployment.

## Files

- Bicep template: `infra/bicep/main.bicep`
- Params example: `infra/bicep/parameters.example.json`
- Deploy script: `scripts/ops/deploy-infra.sh`

## Resources Provisioned

- Azure Container Registry (ACR)
- Log Analytics Workspace
- Container Apps Environment
- Container App

## Quick Start

```bash
bash scripts/ops/deploy-infra.sh \
  --resource-group rg-saas-template \
  --location eastus \
  --acr-name saastemplateacr \
  --env-name cae-saas-template \
  --app-name saas-template-app
```

## Notes

- For production, prefer managed identity pull from ACR instead of admin credentials.
- Parameterize staging/production separately.
- Keep secrets in Key Vault; avoid plain env in scripts for production environments.
