# Feature Scaffolding

Use the scaffold script to bootstrap a complete feature skeleton.

## Command

```bash
bash scripts/scaffold-feature.sh --name reports --with-api true --with-ui true --with-tests true
```

## Generated Files

- `app/api/<feature>/route.ts`
- `app/dashboard/<feature>/page.tsx`
- `lib/<feature>/service.ts`
- `lib/i18n/features/<feature>.ts`
- `tests/scaffolded/<feature>.test.ts`
- `docs/features/<feature>.md`

## Follow-up Checklist

1. Implement real business logic in `lib/<feature>/service.ts`
2. Add request/response schemas and validation if route mutates data
3. Update `openapi/openapi.json`
4. Run `npm run openapi:types`
5. Add route navigation where appropriate
6. Replace scaffold test with behavior tests
