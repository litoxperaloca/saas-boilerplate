# Repository Contract (AI-First)

This contract defines non-negotiable rules for agents generating code in this repository.

## 1) Structure Contract

- App routes: `app/*` (Next.js App Router)
- API routes: `app/api/*/route.ts`
- Shared business logic: `lib/*`
- Reusable UI: `components/ui/*`
- Feature UI: `components/*`
- Persistence schema: `prisma/schema.prisma`
- Docs and agent runbooks: `docs/*`
- Automation scripts: `scripts/*`
- Infra as code: `infra/*`
- Prompt/eval assets: `prompts/*`, `evals/*`

## 2) API Contract

- Every public API route must be documented in `openapi/openapi.yaml`.
- Request/response payloads must be validated in the route handler.
- On validation failure, return:
  - status `400`
  - JSON body: `{ "error": "Invalid request", "issues": [...] }`

## 3) Security Contract

- Mutating endpoints (`POST`, `PUT`, `PATCH`, `DELETE`) must enforce:
  - same-origin check (origin/host policy)
  - rate limiting where applicable
- Auth endpoints must never return password hashes.
- Secrets are environment variables only; never hardcode.

## 4) Observability Contract

- Every API response should include `x-request-id`.
- API handlers should produce structured logs:
  - `level`, `message`, `requestId`, `route`, optional metadata.

## 5) Feature Delivery Contract

Every new feature must include:

1. API route(s) + validation
2. UI component/page integration
3. i18n labels (`lib/i18n.ts`) for user-facing text
4. tests (unit/integration/e2e as appropriate)
5. docs updates:
   - `docs/FRONTEND_COMPONENTS.md` (if reusable UI)
   - `docs/AGENT_PLAYBOOK.md` or feature-specific doc
   - `openapi/openapi.yaml` for APIs

## 6) Naming + Conventions

- Types/interfaces in PascalCase
- Helpers/functions in camelCase
- Route folders in kebab-case
- env vars in `UPPER_SNAKE_CASE`
- Prefer absolute alias imports `@/...`

## 7) CI Gates

The following must pass on PR:

- lint
- typecheck
- tests
- deps check
- build
- security checks
- prompt/eval checks

## 8) Change Boundaries

- Do not remove existing endpoints without:
  - migration note
  - changelog entry
  - replacement path
- Keep backwards compatibility for env vars whenever possible.
