# @minda/db

Drizzle schema and migrations for the MINDA Postgres DB (data that isn't held in an FDP).

- Tables: `src/schema/<domain>/*.ts`, re-exported from `src/schema/index.ts`. Use `id()` and `...auditColumns` from `src/columns.ts`.
- Column names are snake_case from the TypeScript keys (`casing: 'snake_case'`).
- `pnpm db:generate`, then review the SQL in `drizzle/` and commit it. Never edit an applied migration; add a new one.
- Ship schema changes expand-then-contract: add the new column, deploy code that uses it, and only then drop the old one.
- Migrations run as a deploy step (`pnpm db:migrate`), never on app start.
