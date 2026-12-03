# MINDA

The rebuilt MINDA platform: one TypeScript monorepo for the web app (Expo, web-only for now), the API (oRPC on Hono, deployable to Lambda and ECS), and the shared packages between them. The architecture and its reasoning are in `../minda-proposed-architecture.md`. This scaffold is a reference build for getting familiar with it. The real repo will be regenerated from `../minda-base-repo-spec.md` in the new JFrog environment, so the registry workarounds below belong to this build only.

## Before the first install

Three external issues affect the first `pnpm install`. Each one is recorded where it's handled:

| Issue                                                                                                                                                                      | Effect                                                                     | Where it's handled                                                                  |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| JFrog's cached metadata for `@orpc/*` doesn't list 1.16.3+ yet. Curation blocks `@orpc/server` ≤ 1.16.2 (GHSA-28h3-pfw2-56pr, GHSA-p4q5-rhgr-hg46), and 1.16.6 is the fix. | `pnpm install` fails until a JFrog admin refreshes the `@orpc/*` packages. | `pnpm-workspace.yaml`: catalog `^1.16.6`, plus age-gate exclusions until 2026-12-05 |
| JFrog returns HTTP 400 for every `fb-dotslash` tarball.                                                                                                                    | React Native's native debugger can't be installed.                         | Removed by an override. The web build never uses it.                                |
| `node-forge` 1.4.1–1.4.3 are blocked by Curation, and 1.4.4 is younger than 10 days.                                                                                       | Needs one age-gate exclusion.                                              | Excluded until 2026-12-03                                                           |

There's no `pnpm-lock.yaml` yet. The first successful install writes it, and from then on it's committed.

## Prerequisites

- **Node 24** (`.nvmrc`).
- **pnpm**: any recent pnpm switches to the pinned version (`packageManager`).
- **The JFrog npm registry** in your user `~/.npmrc` (registry plus token). The repo doesn't hold registry credentials.
- **Docker** with Compose v2. Rootless Docker also works (see [local development](docs/local-development.md)).

## Start

```sh
cp .env.example .env
cp apps/app/.env.example apps/app/.env
pnpm install
pnpm exec lefthook install   # git hooks: format + lint on commit, checks on push
pnpm infra:up                # Postgres, pgAdmin, S3 (RustFS), FDP mock, Caddy
pnpm db:migrate
pnpm dev                     # API on :3000, web app on :8081
```

| URL                                       | What                                        |
| ----------------------------------------- | ------------------------------------------- |
| http://app.localhost                      | Web app (Expo dev server)                   |
| http://api.localhost/api/v1/system/health | API, REST/OpenAPI                           |
| http://api.localhost/api/v1/openapi.json  | Generated OpenAPI spec (local only)         |
| http://pgadmin.localhost                  | pgAdmin, already connected to the local DB  |
| http://s3-console.localhost               | S3 console (`minda` / `minda-local-secret`) |
| http://fdp.localhost/health               | FDP mock                                    |

## Commands

| Command                                      | Does                                                                                               |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `pnpm dev`                                   | API (Node watch mode, no build step) and web app                                                   |
| `pnpm check`                                 | Lint, typecheck and tests, then boundaries, sherif and format check                                |
| `pnpm test` / `pnpm lint` / `pnpm typecheck` | One task across the repo, cached by Turborepo                                                      |
| `pnpm turbo run test --affected`             | Only packages changed against `main`                                                               |
| `pnpm e2e`                                   | Playwright against the built web app ([no-sudo setup](docs/local-development.md#end-to-end-tests)) |
| `pnpm boundaries`                            | Enforce the layer rules between packages                                                           |
| `pnpm format`                                | Prettier (no semicolons)                                                                           |
| `pnpm gen package`                           | Scaffold a new package with its tag, tests and AGENTS.md                                           |
| `pnpm db:generate` / `pnpm db:migrate`       | Drizzle migrations: generate SQL from the schema, apply it                                         |
| `pnpm contract:openapi`                      | Write `packages/contract/openapi/*.json` (drift baseline, client generation)                       |
| `pnpm --filter @minda/api build`             | `dist/lambda.mjs` (Lambda) and `dist/node.mjs` (ECS)                                               |

## Layout

```text
apps/
  api/          oRPC API on Hono. entry/lambda.ts (Lambda), entry/node.ts (ECS + local)
  app/          Expo app, web-only for now. Standalone SPA or embedded in another app
packages/       Layers. Each has a boundary tag in its turbo.json:
  schemas/      layer:schemas   Zod schemas and branded types, shared by everything
  contract/     layer:contract  The API contract (versioned) -> types, OpenAPI, clients
  domain/       layer:domain    Pure business rules (no I/O)
  access/       layer:domain    Pure authorisation decisions
  db/ fdp/ storage/ flags/ jobs/ logger/
                layer:infra     Adapters to the outside world
  services/     layer:services  Use cases: domain rules + infra
  api-client/ ui/
                layer:client    What the app may use
tooling/        Shared configs, e2e, FDP mock, Bruno collection, client generation
docs/           Architecture notes and playbooks
```

Inside each layer, code is grouped by domain (`src/system/`, `src/session/`, later `src/land-and-feed/`), so CODEOWNERS can give a team a domain across every layer.

## Docs

- [Modules and dependencies](docs/architecture/modules-and-dependencies.md): layers, domains, the composition root
- [API versioning](docs/architecture/api-versioning.md): contract versions, internal and partner routes, drift checks
- [Background jobs](docs/architecture/background-jobs.md): SQS/SNS now, Temporal later, behind one interface
- [Observability](docs/architecture/observability.md): the logger, and switching Datadog on
- [Supply chain](docs/architecture/supply-chain.md): pnpm policies, and what to do when something is blocked
- [Environments](docs/architecture/environments.md)
- [Local development](docs/local-development.md)
- Playbooks: [add a route](docs/playbooks/add-a-route.md), [add a domain](docs/playbooks/add-a-domain.md), [add a package](docs/playbooks/add-a-package.md), [add a dependency](docs/playbooks/add-a-dependency.md)
