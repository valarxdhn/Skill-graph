# Persistence Architecture Evaluation: PostgreSQL vs. Supabase

## Current State

SkillGraph currently persists all student data in browser `localStorage` under the versioned key `skillgraph:v1`, validated by `AppStateSchema` in `src/lib/schemas.js` and accessed exclusively through `src/lib/storage.js` (wrapped by `localStoragePersistenceAdapter` in `src/lib/persistence/localStorageAdapter.js`).

## Evaluation

| Criterion | Managed PostgreSQL (e.g. Neon / RDS) | Supabase (PostgreSQL + Auth + RLS) |
|---|---|---|
| Relational model | Full PostgreSQL JSONB + relational constraints | Full PostgreSQL JSONB + relational constraints |
| Auth integration | Requires separate auth provider (NextAuth / Clerk) | Built-in Auth + Row-Level Security (`auth.uid()`) |
| Migration tooling | Drizzle / Prisma / raw SQL migrations | Supabase CLI SQL migrations |
| Vendor lock-in | Low (standard `pg` driver) | Low-Medium (standard Postgres underneath) |

**Recommendation:** Use **Supabase** (or standard PostgreSQL + Auth) when authentication is approved, keeping `postgresSchema.sql` as the baseline relational model.

## Migration & Rollback Strategy

1. **Zero-data-loss import:** On first authenticated sign-in, read `skillgraph:v1` from `localStorage` and POST it to a validated `/api/sync/import` endpoint inside a single database transaction.
2. **Versioned SQL migrations:** Every schema change uses forward-only numbered SQL files (`0001_init.sql`, etc.) with paired down-migrations tested in staging before production.
3. **Rollback:** Keep `skillgraph:v1` read-only in `localStorage` until server import is confirmed; if server persistence is disabled, the client falls back cleanly to `localStoragePersistenceAdapter`.
