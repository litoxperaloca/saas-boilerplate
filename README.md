# SaaS Boilerplate Template

Reusable SaaS starter built with Next.js App Router, Prisma, JWT auth, Zustand, and Tailwind CSS.

## Agent playbook

For full architecture, module-level technical notes, ops automation, and Azure container deployment:

- `docs/AGENT_PLAYBOOK.md`
- `docs/REPO_CONTRACT.md`
- `docs/AI_BASE_ROADMAP.md`

This is the recommended entrypoint for AI agents using this repo as a base template.

## API contract

- OpenAPI source: `openapi/openapi.json`
- Generated API types: `types/openapi.ts`
- Regenerate types: `npm run openapi:types`
- Guide: `docs/API_CONTRACT.md`

## Quick start

1. Install dependencies:
   `npm install`
2. Create local env file:
   `cp .env.example .env.local`
3. Push Prisma schema to your database:
   `npm run db:push`
4. Start development server:
   `npm run dev`

## Template branding via env vars

The landing page and metadata read from `.env.local`:

- `NEXT_PUBLIC_SITE_PUBLIC_URL`
- `NEXT_PUBLIC_SITE_NAME`
- `NEXT_PUBLIC_SITE_SLOGAN`
- `NEXT_PUBLIC_SITE_DESCRIPTION`
- `NEXT_PUBLIC_SITE_LOGO_URL`
- `NEXT_PUBLIC_SITE_PRIMARY_CTA_LABEL`
- `NEXT_PUBLIC_SITE_PRIMARY_CTA_HREF`
- `NEXT_PUBLIC_SITE_LOCALES`
- `NEXT_PUBLIC_SITE_DEFAULT_LOCALE`
- `NEXT_PUBLIC_SUPPORT_EMAIL`

Language selector and dark/light theme are shared across landing, login/register, and dashboard pages.

## Azure OpenAI Foundry service

This template includes a generic Foundry integration layer:

- Server service:
  `lib/foundry/azure-openai-foundry-service.ts`
- Foundry API routes:
  `/api/foundry/deployments`, `/api/foundry/agents`, `/api/foundry/chat`, `/api/foundry/logs`
- Agent UI example:
  `components/agent-interface.tsx`
  mounted at `app/dashboard/agents/page.tsx`

### How it works

1. Uses authenticated Azure CLI (`az`) to discover OpenAI accounts and deployments.
2. Resolves endpoint + key/token depending on the selected deployment.
3. Exposes reusable methods for:
   - chat completions
   - text generation
   - embeddings
4. Supports optional env-based static deployment and agent catalogs.

### Azure Monitor / App Insights logs

`/api/foundry/logs` supports three providers via `FOUNDRY_LOGS_PROVIDER`:

- `runtime`: in-memory logs from this app process
- `appinsights`: logs queried from Azure Application Insights with `az monitor app-insights query`
- `hybrid`: combined appinsights + runtime logs

For `appinsights` and `hybrid`, set at least:

- `FOUNDRY_APPINSIGHTS_APP_ID`
- `FOUNDRY_APPINSIGHTS_QUERY_PROFILE` (`production` or `basic`)
- optional `FOUNDRY_APPINSIGHTS_QUERY_TEMPLATE`
- optional `FOUNDRY_APPINSIGHTS_OFFSET`

The `production` profile template already includes `operation_Id`, `cloud_RoleName`,
`itemType`, and `durationMs` and combines `traces`, `requests`, `dependencies`, and `exceptions`.

See `.env.example` for all `FOUNDRY_*` and `NEXT_PUBLIC_AGENT_*` variables.

## Useful scripts

- `npm run dev` - development server
- `npm run build` - production build
- `npm run start` - run built app
- `npm run lint` - lint project
- `npm run typecheck` - run TypeScript checks
- `npm run test` - run tests
- `npm run db:push` - sync Prisma schema
- `npm run db:migrate` - create/apply local migrations
- `npm run db:deploy` - deploy migrations (CI/CD)
- `npm run db:seed` - seed baseline tenant/admin
- `npm run deps:check` - detect unused runtime dependencies
- `npm run security:scan` - local secret/static pattern scan
- `npm run smoke:test` - runtime smoke checks
- `npm run evals:run` - prompt/eval baseline checks
- `npm run openapi:types` - regenerate API contract types

## Ubuntu 24 ops scripts (agent-friendly)

The repository now includes reusable automation scripts under `scripts/ops`:

- `check-prereqs.sh` - validate local/Azure tooling
- `replicate-template.sh` - copy this repo into a clean new project
- `configure-env.sh` - upsert env vars in `.env.local`
- `bootstrap-local.sh` - install + prisma + optional quality checks
- `build-image.sh` - docker build
- `push-acr.sh` - push image to Azure Container Registry
- `deploy-aca.sh` - deploy/update Azure Container Apps
- `deploy-all.sh` - full end-to-end flow (checks -> build -> push -> deploy)
- `deploy-infra.sh` - provision baseline Azure infra from Bicep

The root `deploy.sh` script is now a wrapper for `scripts/ops/deploy-all.sh`.

## Scaffolding for AI-generated features

- Script: `scripts/scaffold-feature.sh`
- Example:
  - `bash scripts/scaffold-feature.sh --name reports --with-api true --with-ui true --with-tests true`

This scaffolds:

- `app/api/<feature>/route.ts`
- `app/dashboard/<feature>/page.tsx`
- `lib/<feature>/service.ts`
- `lib/i18n/features/<feature>.ts`
- `tests/scaffolded/<feature>.test.ts`
- `docs/features/<feature>.md`

## Reusable frontend components

A reusable UI layer is now available in `components/ui`:

- `Button`
- `Input`
- `Textarea`
- `Card` (+ `CardHeader`, `CardContent`, `CardFooter`, etc.)
- `Badge`
- `Modal`
- `EmptyState`
- `PageHeader`
- `StatCard`
- `KpiCard` + `KpiGrid`
- `ChartCard`
- `DataTable` + `Pagination`
- `FiltersBar` + `DateRangePicker`
- Charts:
  - `SparklineChart`
  - `LineChart`
  - `BarChart`
  - `DonutChart`

These are already integrated in login/register/dashboard pages and in `dashboard/ui-kit`.
Component API quick guide: `docs/FRONTEND_COMPONENTS.md`.

## Additional baseline docs

- Infra: `docs/INFRA_AZURE.md`
- DB production baseline: `docs/DB_PRODUCTION_BASELINE.md`
- PromptOps/EvalOps: `docs/PROMPTOPS_EVALOPS.md`
- Scaffolding guide: `docs/SCAFFOLDING.md`
