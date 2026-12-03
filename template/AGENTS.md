# Working in this repo

For people and AI agents alike. Package-specific notes live in each package's `AGENTS.md`.

## Feedback loop

- `pnpm typecheck` is the fastest test. A change to a Zod schema or contract shows every affected line across the API and the app.
- `pnpm turbo run lint typecheck test --affected` before pushing (the pre-push hook runs it). `pnpm boundaries` checks the layer rules.
- `pnpm check` runs everything CI runs.

## Rules

1. **Layers point one way.** schemas → contract / domain → infra → services → apps. What each layer may import is in `turbo.json` (`boundaries`), and `pnpm boundaries` fails otherwise. Domain code does no I/O.
2. **Contract first.** A new or changed endpoint starts in `packages/contract`, with an `.output()` schema. The API implementation and the app's types follow from it ([add a route](docs/playbooks/add-a-route.md)).
3. **Routes are protected by default.** `meta.access` defaults to `user`. Making a route `public` or `service` changes the pinned list in `packages/contract/src/contract.test.ts`, on purpose.
4. **Breaking changes get a new version** (`v2/`), never an edit to `v1` ([API versioning](docs/architecture/api-versioning.md)).
5. **Configuration comes from the env module** (`apps/api/src/env.ts`, `apps/app/src/config.ts`), validated with Zod. Lint forbids `process.env` elsewhere.
6. **Services get their dependencies passed in** (`ServiceDeps`), built only in `apps/api/src/container.ts`. Don't import a concrete client into a service.
7. **Dates:** `PlainDate` for calendar dates (farm events), `Instant` for moments. Never truncate a UTC string to get a date.
8. **Relative imports in packages carry the `.ts` extension**, so Node runs the source directly. Only erasable TypeScript: no enums, namespaces or parameter properties.
9. **Dependencies:** prefer what's already in the catalog. A new dependency or build-script approval is a reviewed change to `pnpm-workspace.yaml` ([add a dependency](docs/playbooks/add-a-dependency.md)). Say so in the PR. Never weaken the supply-chain settings to get an install through.
10. **Tests sit next to the code** (`*.test.ts`, Vitest). E2E tests are in `tooling/e2e`.

## Where things go

| Adding                                  | Goes in                                                                                              |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| A field or a type shared by API and app | `packages/schemas/src/<domain>/`                                                                     |
| An endpoint                             | `packages/contract/src/<version>/<domain>.ts`, then `apps/api/src/orpc/routes/<version>/<domain>.ts` |
| A business rule                         | `packages/domain/src/<domain>/` (pure, unit-tested)                                                  |
| A use case touching DB/FDP/storage      | `packages/services/src/<domain>/`                                                                    |
| A table                                 | `packages/db/src/schema/<domain>/`, then `pnpm db:generate`                                          |
| A screen                                | `apps/app/app/` (Expo Router: the file path is the URL)                                              |
| A feature flag                          | `packages/flags/src/registry.ts`                                                                     |
| A background job                        | its definition next to the owning service, handled through `@minda/jobs`                             |
