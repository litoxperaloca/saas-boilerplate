# Agent Playbook

This document is designed for AI agents (and humans) that need to use this repository as a reusable base for new projects.

## 1. Purpose and Scope

This repo is a reusable SaaS template with:

- Next.js App Router frontend and backend routes
- Prisma multi-tenant data model
- Cookie-based JWT authentication
- i18n for `en/es/pt`
- Global light/dark theming
- Azure OpenAI Foundry integration via Azure CLI
- Agent interface example (`dashboard/agents`) for chat/config/logs
- CI quality pipeline (lint, typecheck, tests, dep cleanup, build)

Use this as a base for:

- Internal dashboards
- SaaS MVPs
- AI-assisted products
- Foundry-powered agent consoles

## 2. High-Level Architecture

```mermaid
flowchart TD
  A["UI (Next.js App Router)"] --> B["API Routes (/app/api/*)"]
  B --> C["Auth Layer (JWT cookie + middleware)"]
  B --> D["Prisma ORM"]
  D --> E["SQLite/PostgreSQL"]
  B --> F["AzureOpenAiFoundryService"]
  F --> G["Azure CLI (az)"]
  F --> H["Azure OpenAI deployments"]
  B --> I["Runtime Agent Store"]
  B --> J["Azure Monitor Logs Service"]
  J --> K["Application Insights (az monitor query)"]
```

## 3. Repository Map

- `app/`
  - `page.tsx`: landing page
  - `login/page.tsx`, `register/page.tsx`: auth pages
  - `dashboard/*`: internal app pages + agents area
  - `api/auth/*`: login/register/me/logout
  - `api/posts/*`: tenant-scoped CRUD endpoints
  - `api/foundry/*`: deployments/agents/chat/logs endpoints
- `components/`
  - `site-preferences-controls.tsx`: language + dark/light controls
  - `agent-interface.tsx`: complete Foundry agent interaction card
  - `ui/*`: reusable design primitives for generated projects
- `hooks/`
  - `use-site-preferences.ts`: locale/theme persistence via localStorage
- `lib/`
  - `auth.ts`: JWT helpers + session read/update
  - `prisma.ts`: singleton Prisma client
  - `i18n.ts`: dictionaries and locale coercion
  - `site-config.ts`: public branding/site config from env
  - `foundry/*`: deployment discovery, logs, runtime tracking, agent catalog
- `store/useStore.ts`: Zustand user/loading state
- `prisma/schema.prisma`: Tenant/User/Post schema
- `.github/workflows/ci.yml`: CI checks
- `scripts/ops/*.sh`: automation scripts for Ubuntu 24 operators/agents
- `docs/FRONTEND_COMPONENTS.md`: reusable UI/KPI/chart component reference
- `docs/REPO_CONTRACT.md`: mandatory engineering constraints
- `agent-manifest.json`: machine-readable capability + check manifest
- `openapi/openapi.json`: API source of truth
- `types/openapi.ts`: generated API types

## 4. Core Modules (Technical Details)

### 4.1 Auth and Session

- Session cookie key: `session`
- Token: HS256 JWT via `jose`
- Session payload fields: `id`, `email`, `role`, `tenantId`
- Middleware protects `/dashboard*`
- API auth endpoints:
  - `POST /api/auth/register`
  - `POST /api/auth/login`
  - `GET /api/auth/me`
  - `POST /api/auth/logout`

### 4.2 Data Layer (Prisma)

- Multi-tenant model by design:
  - `Tenant` has many `User` and `Post`
  - `Post` belongs to `tenantId` and `authorId`
- Default datasource in template: SQLite
- Can be swapped to PostgreSQL by changing `schema.prisma` + `DATABASE_URL`

### 4.3 Branding + i18n + Theme

- Site brand is controlled by `NEXT_PUBLIC_SITE_*` env vars
- Locale dictionaries in `lib/i18n.ts`
- Theme variables in `app/globals.css`
- `SitePreferencesControls` reused across landing/login/register/dashboard
- Reusable UI primitives in `components/ui`:
  - `Button`, `Input`, `Textarea`, `Card`, `Badge`, `Modal`, `EmptyState`, `PageHeader`, `StatCard`
  - Data surfaces: `DataTable`, `Pagination`, `FiltersBar`, `DateRangePicker`
  - KPI and metrics: `KpiCard`, `KpiGrid`
  - Charts: `SparklineChart`, `LineChart`, `BarChart`, `DonutChart`, `ChartCard`

### 4.4 Azure OpenAI Foundry Service

Main service: `lib/foundry/azure-openai-foundry-service.ts`

Key capabilities:

- deployment discovery from authenticated Azure CLI
- optional static deployment map via env JSON
- per-deployment endpoint + auth resolution
- API-key auth when available, fallback to AAD bearer token via `az account get-access-token`
- reusable methods:
  - `listDeployments()`
  - `resolveDeployment()`
  - `chatCompletion()`
  - `generateText()`
  - `embeddings()`
  - `listAgentsFromEnv()`

### 4.5 Agent Runtime + Logs

- Runtime state: `lib/foundry/agent-runtime-store.ts`
  - in-memory logs
  - token usage counters by `agentId`
- Logs provider service: `lib/foundry/azure-monitor-logs-service.ts`
  - provider modes:
    - `runtime`
    - `appinsights`
    - `hybrid`
  - App Insights query profile:
    - `basic`
    - `production` (traces + requests + dependencies + exceptions)

### 4.6 Agent Interface Component

Main UI sample: `components/agent-interface.tsx`

Features:

- current agent view (deployment/model/source)
- chat modal
- config modal (temperature, topP, maxTokens, system prompt)
- agent list modal (select active agent)
- logs modal (runtime/AppInsights source badge)
- token usage stats
- tools/skills/permissions/scheduled tasks panels
- behavior flags from `NEXT_PUBLIC_AGENT_UI_CONFIG_JSON`

## 5. Environment Configuration

### 5.1 App Runtime Variables

Defined in `.env.example`:

- Site branding/public metadata (`NEXT_PUBLIC_SITE_*`)
- Auth/data (`JWT_SECRET`, `DATABASE_URL`)
- Foundry discovery and model config (`FOUNDRY_*`)
- Agent UI config (`NEXT_PUBLIC_AGENT_*`)

### 5.2 Ops/Deployment Variables

Also in `.env.example` for scripts under `scripts/ops`:

- `OPS_ENV_FILE`
- `DOCKER_IMAGE_NAME`, `DOCKER_IMAGE_TAG`, `DOCKER_PLATFORM`
- `AZURE_SUBSCRIPTION_ID`, `AZURE_RESOURCE_GROUP`, `AZURE_LOCATION`
- `AZURE_ACR_NAME`
- `AZURE_CONTAINERAPPS_ENV`, `AZURE_CONTAINER_APP_NAME`
- `AZURE_CONTAINER_APP_TARGET_PORT`, `AZURE_CONTAINER_APP_INGRESS`
- `AZURE_CONTAINER_APP_CPU`, `AZURE_CONTAINER_APP_MEMORY`
- `AZURE_CONTAINER_APP_MIN_REPLICAS`, `AZURE_CONTAINER_APP_MAX_REPLICAS`
- `AZURE_ENABLE_ACR_ADMIN`
- `AZURE_ENV_INCLUDE_KEYS`

## 6. Prerequisites (Ubuntu 24)

Install:

- `bash`, `git`, `tar`, `jq`, `curl`
- Node.js 20+ and npm
- Docker Engine
- Azure CLI (`az`) + `containerapp` extension

Auth:

```bash
az login
az account set --subscription "<subscription-id>"
```

Validate everything:

```bash
bash scripts/ops/check-prereqs.sh --scope all
```

## 7. Getting Started (Agent-Friendly)

### 7.1 Replicate Template

```bash
bash scripts/ops/replicate-template.sh \
  --target-dir /workspace/new-project \
  --copy-env true \
  --init-git true
```

### 7.2 Configure Environment

```bash
bash scripts/ops/configure-env.sh \
  --env-file /workspace/new-project/.env.local \
  --site-url "https://example.com" \
  --site-name "Example AI App" \
  --site-slogan "Automate what matters" \
  --site-description "Reusable AI product baseline" \
  --support-email "support@example.com" \
  --jwt-secret "<strong-random-secret>" \
  --database-url "file:./dev.db"
```

You can also set any value directly:

```bash
bash scripts/ops/configure-env.sh \
  --set FOUNDRY_LOGS_PROVIDER=hybrid \
  --set FOUNDRY_APPINSIGHTS_APP_ID="<app-id>"
```

### 7.3 Bootstrap Local

```bash
bash scripts/ops/bootstrap-local.sh --run-quality true
```

## 8. Docker Build and Azure Deploy

### 8.1 Build Image

```bash
bash scripts/ops/build-image.sh --image-name saas-boilerplate --tag latest
```

### 8.2 Push to ACR

```bash
bash scripts/ops/push-acr.sh \
  --registry-name "<acr-name>" \
  --resource-group "<resource-group>" \
  --location "eastus" \
  --image-name "saas-boilerplate" \
  --tag "latest"
```

### 8.3 Deploy to Azure Container Apps

```bash
bash scripts/ops/deploy-aca.sh \
  --resource-group "<resource-group>" \
  --environment "<containerapps-env-name>" \
  --app-name "<container-app-name>" \
  --registry-name "<acr-name>" \
  --image-name "saas-boilerplate" \
  --tag "latest" \
  --env-file .env.local
```

### 8.4 End-to-End Deployment

```bash
bash scripts/ops/deploy-all.sh --run-quality true
```

Compatibility wrapper:

```bash
bash deploy.sh
```

## 9. API Contracts (Quick Reference)

- OpenAPI source: `openapi/openapi.json`
- Generated API types: `types/openapi.ts`
- Regeneration command: `npm run openapi:types`
- API contract guide: `docs/API_CONTRACT.md`

- `GET /api/foundry/deployments?refresh=true|false`
- `GET /api/foundry/agents`
- `POST /api/foundry/chat`
  - body: `agentId` or `deployment`, `messages`, optional `temperature/maxTokens/topP`
- `GET /api/foundry/logs?agentId=<id>&limit=200&deployment=<name>`
- `GET|POST /api/posts`
- `GET /api/posts/:id`
- auth endpoints under `/api/auth/*`

## 10. How to Extend as a New Agent

Recommended sequence:

1. Read this playbook and `.env.example`
2. Verify dependencies with `scripts/ops/check-prereqs.sh`
3. Scaffold feature baseline:
   - `bash scripts/scaffold-feature.sh --name <feature> --with-api true --with-ui true --with-tests true`
4. Add new feature module in `lib/<feature>` + `app/api/<feature>/route.ts`
5. Update `openapi/openapi.json` and run `npm run openapi:types`
6. Reuse `azureOpenAiFoundryService` for LLM calls
7. Reuse `AgentInterface` or copy it as a pattern for new UI modules
8. Add dictionary keys in `lib/i18n.ts` for visible labels
9. Run CI-equivalent local checks

## 11. CI and Quality Gates

CI workflow (`.github/workflows/ci.yml`) runs:

1. `npm ci`
2. `npx prisma generate`
3. `npm run lint`
4. `npm run typecheck`
5. `npm run test`
6. `npm run deps:check`
7. `npm run openapi:types` + generated type diff check
8. `npm run security:scan`
9. `npm audit --audit-level=high`
10. `npm run evals:run`
11. `npm run build`
12. `npm run smoke:test` (runtime)

Additional security workflow (`.github/workflows/security.yml`) runs gitleaks.

## 12. Infrastructure and Operations

- Infra IaC:
  - Bicep: `infra/bicep/main.bicep`
  - Deploy script: `scripts/ops/deploy-infra.sh`
  - Guide: `docs/INFRA_AZURE.md`
- DB production baseline:
  - guide: `docs/DB_PRODUCTION_BASELINE.md`
  - seed: `npm run db:seed`
  - backup: `bash scripts/db/backup.sh`
  - restore: `bash scripts/db/restore.sh <file>`
- PromptOps/EvalOps:
  - guide: `docs/PROMPTOPS_EVALOPS.md`
  - prompt assets: `prompts/system/*`
  - eval dataset: `evals/datasets/agent-smoke.jsonl`
  - runner: `npm run evals:run`

## 13. Troubleshooting

- `Invalid request` + `issues` payload:
  - request failed schema validation (`lib/api/schemas.ts`)
- `Rate limit exceeded`:
  - caller exceeded in-memory limiter window
- OpenAPI types mismatch in CI:
  - run `npm run openapi:types` and commit `types/openapi.ts`
- security scan failures:
  - remove hardcoded tokens/secrets from tracked files
- missing request IDs in logs:
  - verify middleware and `jsonWithContext` usage in routes
- `Deployment "... not found"`:
  - verify `az login`, subscription, and `FOUNDRY_*` settings
- `No API key ... and no AAD token available`:
  - run `az login` and ensure token access to Cognitive Services
- App Insights logs empty:
  - verify `FOUNDRY_LOGS_PROVIDER`, `FOUNDRY_APPINSIGHTS_APP_ID`, query profile/template
- Container Apps deploy fails with registry auth:
  - enable ACR admin or configure managed identity/role assignment
- Prisma DB errors:
  - verify `DATABASE_URL` and run `npm run db:push`

## 14. Minimal Agent Runbook

For a fresh derived project:

1. `bash scripts/ops/replicate-template.sh --target-dir <new-dir> --init-git true`
2. `bash scripts/ops/configure-env.sh --env-file <new-dir>/.env.local ...`
3. `bash scripts/ops/bootstrap-local.sh --run-quality true`
4. `bash scripts/scaffold-feature.sh --name <feature> --with-api true --with-ui true --with-tests true`
5. Build feature
6. `npm run openapi:types`
7. `bash scripts/ops/deploy-infra.sh`
8. `bash scripts/ops/deploy-all.sh`

This sequence is the fastest path from template copy to deployed container with guardrails.
