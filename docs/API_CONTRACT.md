# API Contract and OpenAPI Workflow

## Source of Truth

- OpenAPI contract: `openapi/openapi.json`
- Generated types: `types/openapi.ts`
- Type generation script: `npm run openapi:types`

## Development Flow

1. Update route logic and payload validation.
2. Update `openapi/openapi.json`.
3. Regenerate types:
   - `npm run openapi:types`
4. Use generated types in clients/tests where applicable.

## Validation Rule

Critical endpoints use schema validation helpers in:

- `lib/api/schemas.ts`

Validation failure response format:

```json
{
  "error": "Invalid request",
  "issues": [
    { "path": "field", "message": "why invalid" }
  ]
}
```

## CI Enforcement

CI runs:

- `npm run openapi:types`
- `git diff --exit-code -- types/openapi.ts`

If the generated file differs, the pipeline fails.
