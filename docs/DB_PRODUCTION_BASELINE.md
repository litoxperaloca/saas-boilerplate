# Database Production Baseline

## Scripts and Commands

- Push schema (dev): `npm run db:push`
- Create migrations (dev): `npm run db:migrate`
- Apply migrations (deploy): `npm run db:deploy`
- Seed data: `npm run db:seed`
- Backup DB: `bash scripts/db/backup.sh`
- Restore DB: `bash scripts/db/restore.sh <backup-file>`

## Seed

Seed script:

- `prisma/seed.mjs`

Default env values:

- `SEED_ADMIN_EMAIL=admin@example.com`
- `SEED_ADMIN_PASSWORD=ChangeMe123!`
- `SEED_TENANT_NAME=Default Tenant`

## Backup Strategy

- SQLite:
  - file copy backup
- PostgreSQL:
  - `pg_dump` / `psql` restore

Recommended:

- daily backup schedule
- offsite retention (7/30/90 days)
- quarterly restore drill

## Production Guidance

- Prefer PostgreSQL in production.
- Use `db:deploy` in CI/CD, not `db:push`.
- Keep migration files under version control.
