# MINDA Rebuild: Proposed Codebase Architecture

Author: Ben Rauzi (ben.rauzi@lic.co.nz)

Proposed codebase design for MINDA Rebuild.

The proposed architecture is based on patterns that Slalom and some of the engineers on this project have used before, and seen significant improvements in application reliability and implementation velocity when implemented. It's largely intended as one proposal for a way to build this project that can both be built at rapid pace, and be scalable + maintainable in the long term.

In order for AI to achieve maximum effectiveness, we also need to ensure maximum trust - by adding as much compile-time safety as we can, then it reduces the risk for AI to cause regressions. This increases both the dev cycles (if an agent breaks something, it can know and fix it), as well as reducing developer burden by needing to check in specific areas. A robust test suite is a key part of this process, but a test suite is only as good as covering what is tested. We want to maximimise the safety guardrails at compile time, to allow for more rapid and safe iteration - both by LLMs, and by developers.

Doc is built with AI assistance, you may notice some AI-isms in the wording. All to specifications and manually reviewed.

## Key Principles 

### Faster for developers and AI

- **One repo, one language, one set of types.** A change that runs from a DB column through the API to a screen is one PR, written in one language. A developer or an AI agent can follow the whole path without guessing across repos.
- **The compiler reviews first.** Change a Zod schema or service output and `pnpm typecheck` lists every affected line, frontend and backend, within seconds. That exact feedback is what lets AI agents make large changes reliably. Type errors, breaking API spec changes, all caught immediately.
- **Other teams get a native client in their own language.** The API's OpenAPI spec is generated from the code on every build, and CI generates clients from it (C#, Python, Java and more). Data teams, testing teams, other LIC services and partners such as Protrack can call the API with types that always match the current build, and nobody maintains DTOs or docs by hand.
- **Conventions are written down as code.** Generators (`turbo gen`), shared lint and TS configs, and an `AGENTS.md` in each package keep new code, human or AI, consistent with the existing code.
- **Everything important is versioned text:** API contract snapshots, Bruno (Modern Postman replacement) collections, migrations and ADRs. All of it can be reviewed in PRs, merged across many branches and read by agents.
- **We own the UI source.** Components are copied into the repo rather than installed from a package, so anyone can read and change the real implementation.
- **CI time grows with the size of the change, not the repo.** Turborepo caches results and runs only what a change affects.

### Safer for a fast-moving team

Each kind of regression has a guardrail, placed as early as possible: in the editor before CI, in CI before production, behind a flag before full rollout.

| What could regress | Guardrail | Caught |
|---|---|---|
| A field is renamed or removed | Shared Zod contract, so every consumer (FE and BE) gets a type error | Editor / `typecheck` |
| A change breaks app versions already on farmers' phones | OpenAPI snapshot + breaking-change diff in CI; version header + in-app update prompt | PR CI / runtime |
| Another team's client falls out of step with the API | Clients generated from each build's OpenAPI spec and versioned with the contract | Build time |
| A data-platform contract changes under us | Typed FDP client generated from the FDP API contract, plus a breaking-change diff when it updates | Build time |
| Bad data reaches the API | Zod validation at every boundary, typed errors | At request time, before any write |
| Client and server validate differently | Same Zod schemas and `domain` code on both sides | By design |
| A business rule changes by accident (forecast, ranking) | Pure-function tests + legacy parity fixtures | Pre-push (`--affected`) |
| Partial writes or lost integration messages | One transaction per mutation; idempotent FDP calls; outbox → SQS/Temporal with retries | By design |
| A risky feature reaches every farmer at once | AppConfig flags: staged rollout, auto-rollback on alarm, kill switch | Runtime, no deploy |
| The DB schema drifts from the code | Schema defined in TS; generated, committed migrations; CI check | PR CI |
| A user journey breaks | Playwright (web), Maestro (native), Bruno (API) | PR CI / nightly |
| A compromised or malicious dependency gets installed | No dependency install scripts, 10-day release-age gate, registry curation, behavioural scanning (§7) | Install / PR CI |

---

## Summary

The whole product lives in one **TypeScript monorepo**:

- an **Expo (React Native) app** for iOS, Android and web. Code only needs to be written once, less surface for potential business logic differences.
- an **oRPC API** (Typesafe, OpenAPI-generating) on AWS Lambda, authenticated with **Auth0**. Lambda is a pragmatic initial choice and well suited to MINDA's usage patterns. **oRPC** is a rapidly growing successor to the tRPC framework.
- data held in the **Animal and Animal Reproduction FDPs** where it belongs to the data platform (read and written through their synchronous API), and in a **MINDA Postgres DB** (via Drizzle) for everything else
- **background workers**, starting on SQS + Fargate, with Temporal as the target for complex workflows
- **shared packages** for Zod schemas, business logic, authorisation and UI

The same schemas and business logic run in the browser, on the phone and on the server. Offline isn't in the first release, but the design means it can be added later without a rewrite.

## 1. Monorepo

| Choice | Why |
|---|---|
| **pnpm** workspaces | Strict `node_modules` blocks undeclared ("phantom") dependencies. **Catalogs** pin one version of each shared dependency for the whole repo, so an upgrade is a one-line change. Fast and disk-efficient. Land & Feed already uses pnpm. pnpm also enforces the supply-chain controls in §7. |
| **Turborepo** | Task graph (`build → typecheck → test`), local and remote caching, `--affected` runs, `turbo gen` scaffolding. |
| **TypeScript strict** everywhere (+ `noUncheckedIndexedAccess`) | Catches null/undefined bugs at compile time. |

### Layout

```text
apps/
  app/          Expo app: iOS, Android, web (Expo Router)
  api/          oRPC API (Hono adapter), deployed to Lambda
  workers/      SQS consumers (CSV import, billing) + outbox relay
packages/
  schemas/      Zod schemas, enums, branded types (ids, dates, units), shared by everything
  contract/     oRPC contract: each route's input, output and typed errors; generates OpenAPI
  domain/       Pure business logic (feed-wedge forecast, paddock ranking, feed conversion, CSV checks)
                + repository interfaces. No I/O, so it can run on the server or the device.
  access/       Pure authorisation rules (farm × feature × action)
  db/           Drizzle schema + migrations for the MINDA Postgres DB
  fdp/          Typed client generated from the FDP API contract + repository adapters
  api-client/   Typed oRPC client + TanStack Query helpers
  ui/           LIC component library (owned source, NativeWind)
  flags/        Typed feature-flag registry
  config/       Shared ESLint, TS and Tailwind configs
tooling/        bruno/ collections, client-generation configs, turbo generators, scripts
infra/          Infrastructure as code (tool to be confirmed)
docs/           ADRs, playbooks
```

### Rules that keep the repo easy to navigate

- **Dependencies point one way.** Apps depend on packages, never the reverse. `schemas`, `domain` and `access` do no I/O. A boundary lint rule enforces this, so nobody (human or agent) can pull server code into the app.
- **The app imports the contract, never the API.** The frontend and backend are coupled only through the contract.
- **Internal packages export TS source**, so there's no build step between packages and a change is visible everywhere immediately.
- **There's an `AGENTS.md` at the root and in each package** covering purpose, commands, conventions and pitfalls. `docs/playbooks/` holds step-by-step guides for repeated tasks (add a route, add a screen, add an FDP read).

> Confirm which pnpm linker mode the chosen Expo SDK needs. Older SDKs required `node-linker=hoisted`.

---

## 2. Frontend overview

- **One app, three platforms.** Expo + React Native + react-native-web means one codebase instead of two or three, and makes React the standard across the organisation.
- **Expo is now a mature choice.** Its native APIs (camera, location, file system, SQLite, secure storage) go deep. EAS handles builds, store submission and **over-the-air JS updates**, so hotfixes don't wait for store review.
- **Typed end to end.** Screens call the API through an oRPC client typed from the contract, and forms validate with the same Zod schemas the API uses.
- **Auth0 sign-in** on every platform, behind one hook.
- **Built so offline can be added later.** Farmers often have no signal, so offline may matter. Design so this is an easy option to implement in the future without major refactoring
- **Purpose-built visuals:** Victory Native + Skia for charts (feed wedge, cover trends), and Mapbox satellite maps where farmers draw their paddocks.
- **Styling:** Tailwind (via NativeWind) and an owned LIC component library, with two options for its base (§4.3).

---

## 3. Backend overview

```text
 Expo app (iOS / Android / web) ─────────── oRPC ───────────┐
 Other LIC services · data & testing teams ·                 │
 partners (e.g. Protrack) ── generated clients / REST ───────┤
                                                             ▼
                   API Gateway → Lambda: oRPC on Hono (Auth0 JWT)
                       │                       │                         │
                       ▼                       ▼                         ▼
          MINDA Postgres (Drizzle)     outbox relay → SQS → workers   fdp adapter
          data not held in an FDP                                        │ sync HTTPS (FDP API contract)
                                                                         ▼
                                                     Animal & Animal Reproduction FDPs
              AppConfig (flags) · S3 · EventBridge Scheduler · OpenTelemetry
```

- **Node.js + TypeScript + oRPC.** The whole team works in one language. The contract turns breaking changes into compile-time errors across frontend and backend, **generates OpenAPI automatically**, and makes **drift detection** possible, so a breaking change can't reach installed apps unnoticed.
- **oRPC rather than tRPC.** The developer experience is the same, and oRPC adds first-class OpenAPI/REST, contract-first design and typed errors. It's the newer of the two, but switching back would be cheap: schemas, domain and DB don't depend on it, so only the router glue and client hooks would change.
- **A native client for any language, generated at build time.** The same procedures serve our app over RPC and everyone else over REST. Each build's OpenAPI spec produces C#, Python, Java (and other) clients, so teams outside TypeScript get a typed client that matches that build exactly (§5.8).
- **Two places data lives.** Data that belongs to the data platform is held in the **Animal and Animal Reproduction FDPs**. Everything else goes in the **MINDA Postgres DB**. The app never needs to know which: the API hides the difference behind the `fdp` adapter, which calls the FDPs' synchronous API (§5.5).
- **Lambda** fits MINDA's load, which is mostly NZ-based, with sharp busy windows and quiet nights. It bursts when needed and scales to zero. Hono doesn't depend on the runtime, so moving to Fargate later would be a deployment change, not a rewrite.
- **Background work** starts on **SQS + Fargate/Lambda**. **Temporal** is the preferred target once workflows need orchestration. 
- **Auth0** issues tokens for users and for machine-to-machine consumers.
- **AWS AppConfig feature flags** turn features on or off, or roll them out gradually, without a deploy.

---

## 4. Frontend specifics

### 4.1 Stack

| Concern | Choice | Why |
|---|---|---|
| Framework | Expo (latest SDK, New Architecture, React Compiler), Expo Router with typed routes | File-based routing: a screen's URL tells you where its file is. The compiler handles memoisation, so a common class of subtle bugs disappears. |
| Builds & releases | EAS Build + EAS Update, `fingerprint` runtime versions | OTA fixes without store review. The fingerprint ensures a JS update never reaches a binary with incompatible native code. |
| Auth | `react-native-auth0` (native), Auth0 SPA SDK (web), behind one `useAuth()` | Tokens in the platform's secure storage. Refresh-token rotation keeps sessions long, which offline will also need. |
| API client | oRPC client + `@orpc/tanstack-query` | Query keys and options come from the contract, so there's no hand-written fetch code. |
| Server/API state | TanStack Query | Caching, retries, optimistic updates. |
| Client state | Zustand, for complex state only | Map and draw state, multi-step flows. Small and selector-based. |
| Forms | react-hook-form (or TanStack Form) + Zod resolver | Uses the same schema as the API input, so the form and the API can't disagree. |
| Styling | Tailwind via NativeWind; design tokens as CSS variables | Same classes on web and native. Utility classes are fast for devs and very predictable for AI. Brand themes switch at runtime. |
| Components | Owned LIC library on one of two bases (§4.3) | Source lives in the repo, so we can customise it freely. |
| Charts | Victory Native + React Native Skia | GPU-rendered, smooth on low-end phones. Feed wedge, cover trends, paddock ranking, fertiliser timeline. |
| Maps | Mapbox: `@rnmapbox/maps` (native), `mapbox-gl` / `react-map-gl` (web), Turf | Satellite imagery and paddock drawing. |
| Flags | Typed hook in `packages/flags`, values served by the API and cached on the device | Devices never hold AWS credentials. |

### 4.2 Patterns

- **One hook per domain.** A screen calls `usePaddocks()` and never calls the API directly. For now the hook has only an online implementation. This is the hook an offline implementation would sit behind later.
- **Platform splits stay at the leaf components** (`Map.native.tsx` / `Map.web.tsx`, `Chart.*`, `useAuth.*`). Data shaping and styling specs are shared.
- **Version gate.** The app compares the contract version it was built with against the API's version header, and shows a soft or blocking update prompt (§5.7).
- **Dev builds from day one.** Mapbox and Auth0 are native modules, which rules out Expo Go, so the team uses EAS dev clients.

### 4.3 Component library

A decision would need to be made on design systems, pick up one already implemented at LIC or build new. I've proposed some options for a new design system build (or just building an existing system at a technical level into RN). Regardless of choice, we'd want a design system we can maintain and expand. This could be built with shadcn/ui or gluestack ui - packages where you clone their components but own them yourself, allowing deeper customisation.

This could then be linked from Code -> Storybook -> Figma via CI using `storybook-to-figma`, ensuring the designs the UX teams use are always up to date against the code. When they wish to create new components, devs could implement these (even using the Figma MCP) and then sync them back into the design system, so any future code changes are preserved in the designs.

### 4.4 Maps and paddocks

- **Farmers redraw their paddocks.** Today's paddocks are pins on an uploaded image with no geo coordinates. Implement Mapbox as a service to give farmers a better map experience and allow them to draw their paddocks. This also allows for things like automatic area calculation.
- **Drawn areas will differ from typed-in areas**, which changes feed-wedge and ranking totals (kg DM/ha × ha). Show the farmer the difference and let them confirm. Parity fixtures (§6) use the legacy areas.
- Satellite base style, with farm data rendered as GeoJSON layers on top. Layer styles are defined once and used by both renderers.
- Turf gives instant area feedback on the device. **PostGIS is authoritative** for area and validity.
- Cost: Mapbox web bills per map load, so reuse map instances. Native bills per MAU. MapLibre is the fallback if cost becomes a problem.

### 4.5 Offline-ready (not in the first release)

Offline workflows are out of scope for now. These choices cost little today, and they mean offline can be added later without reworking what's already built:

| Built now | Why it matters later |
|---|---|
| Business logic in the pure `domain` package | The device can run the same rules, and throw the same errors, as the server |
| One hook per domain, online implementation only | An offline implementation can be added behind the same hook without changing any screens |
| UUIDv7 IDs that the client may generate | Records created offline keep their IDs |
| An idempotency key on every mutation | Queued writes can be replayed safely |
| `version` column + compare-and-swap | Offline edits can't overwrite newer data |
| Soft deletes + a server-assigned change sequence | Devices can pull deltas, including deletes |
| Contract drift gate + version header | Old app versions holding queued writes are handled deliberately |

**Deferred unless offline is in scope:**
- local SQLite (`expo-sqlite` + SQLCipher, via Drizzle)
- a command queue replayed through the same API procedures
- a sync engine
- offline map tiles

FDP-backed data would sync through the MINDA API like everything else. That needs the FDP API to support delta reads ("changes since a cursor") by the time offline lands, or do a full FDP->App sync on load for any tenant's info. This could be scoped to what is critical for offline app access.

---

## 5. Backend specifics

### 5.1 Stack

| Concern | Choice | Why |
|---|---|---|
| Runtime | Node.js LTS + TypeScript strict | One language across the stack. |
| API | oRPC contract-first (`packages/contract`), served by Hono | Types, OpenAPI and typed errors all come from one definition. |
| Hosting | Lambda + API Gateway (HTTP API), bundled with esbuild/tsdown | Bursty load, scales to zero, small cold starts. |
| Auth | Auth0: JWTs verified against the Auth0 JWKS (`jose`) in the `authed` middleware. M2M client credentials for services, workers and partners. | One identity provider for users and machines. Farm-level access is resolved server-side, so changes take effect immediately. |
| MINDA data | Aurora PostgreSQL (+ PostGIS) via Drizzle, behind RDS Proxy | Schema as code, typed queries, SQL-first migrations. The proxy pools Lambda's short-lived connections. |
| Platform data | Animal and Animal Reproduction FDPs, through their synchronous API via `packages/fdp` (§5.5) | The data platform stays the single source for its data. |
| Queues | SQS for internal jobs, with Temporal later (§5.6) | AWS-native and cheap. FDP integration is synchronous, so MINDA doesn't need Kafka. |
| Validation | Zod 4 at every boundary: API, env, queue messages, CSV rows | Bad data is rejected at the edge with a typed error. |
| Scheduling | EventBridge Scheduler | Monthly billing and other recurring jobs. |
| Files | S3 | Farm images, CSV uploads. |
| Flags | AWS AppConfig feature flags (§5.9) | Ability to introduce more robust feature flagging to MINDA, changes need no deploy and we can peform gradual+targetted rollouts with backoff protections. |
| Config | Env validated with Zod at startup; Secrets Manager / SSM | A bad config fails fast instead of failing mid-request. Devs don't store secrets locally, keeps our application development secure. |
| Observability | OpenTelemetry → Datadog (to be confirmed) |  |

### 5.3 Transactions and outbox

- Each mutation runs in **one transaction**, and batch endpoints are all-or-nothing.
- Messages for other systems are written to an **outbox table in the same transaction**. A relay then pushes them to SQS (or Temporal), with retries. This replaces dual writes that only log their failures.
- **`onCommit` hooks** run side-effects (emails, starting jobs) so nothing fires for a rolled-back write.

### 5.4 Data conventions

| Concern | Convention | Why |
|---|---|---|
| IDs | UUIDv7, can be generated by the client | Supports offline creates later; time-ordered indexes. |
| Dates | Branded **`PlainDate`** (`YYYY-MM-DD`, Postgres `date`) for farm events (+ AM/PM session). Branded **`Instant`** (ISO UTC, `timestamptz`) for audit times. Zod codecs at the boundary. | The compiler stops an instant from being passed where a farm date is expected, which removes off-by-one-day timezone bugs (NZ is UTC+12/13). |
| Units | Stored in canonical units (kg DM/ha, ha, kg) and converted at the edge | No unit confusion in calculations. |
| Concurrency | `version` column, compare-and-swap on update | Concurrent edits can't silently overwrite each other. |
| Deletes | Soft delete (`deleted_at`) | Audit trail; devices will be able to sync deletes. |
| Geometry | PostGIS `geometry(…, 4326)`, exposed as GeoJSON in the API | The server is authoritative for area and validity. |

### 5.5 FDP integration

The FDPs are adding an **API contract for synchronous reads and writes**, and MINDA calls it directly over HTTPS. The FDP host already publishes Swagger, so this assumes the contract will be OpenAPI.

- **One way in.** All FDP access goes through `packages/fdp`. Procedures call it like any other repository, without knowing whether the data came from an FDP or from MINDA Postgres.
- **Typed from their contract.** A TS client (with Zod schemas) is generated from the FDP OpenAPI spec at build time. It's the same idea as the clients we generate for other teams, in the other direction. A change to the FDP contract becomes a type error in MINDA.
- **Pinned and diffed.** MINDA pins the FDP contract version it builds against. When the FDPs publish a new version, CI regenerates the client and runs `oasdiff breaking`, so we see a breaking FDP change before deploying rather than in production.
- **Responses are validated.** The adapter parses every FDP response with the generated Zod schemas, so unexpected data is rejected at the boundary instead of travelling further into MINDA.
- **Writes are synchronous.** The caller gets success or a typed error straight away, and a read immediately reflects the write, so there's no pending state to design for.
- **Writes spanning both stores.** A mutation that writes to an FDP and to MINDA Postgres can't be one transaction. Call the FDP first with an idempotency key, then commit MINDA; a retry with the same key is then safe. If a flow needs several steps across both stores, run it as a Temporal workflow.
- **The FDP is on MINDA's request path.** Calls get short timeouts, retries (idempotent calls only) and a circuit breaker. FDP latency and availability count toward MINDA's own, so agree targets with the data platform team.
- **Dates.** The Animal FDP currently models business dates as instants. Ideally the new API contract uses plain dates. Until it does, the adapter converts them through `Pacific/Auckland` into `PlainDate`, so a UTC truncation can't leak into MINDA (it would read a day early for half of each NZ day).
- MINDA never writes to FDP tables directly.

### 5.6 Background work

| Option | Fits | Trade-off |
|---|---|---|
| **SQS + Fargate / Lambda** (start here) | MINDA's own jobs: CSV import, billing run | Cheap and AWS-native, with retries and a DLQ built in. Multi-step orchestration would have to be hand-built. |
| **Temporal** (preferred target) | Multi-step stateful workflows, long timers, schedules, retries across steps | Durable workflows you can inspect. Adds a cluster to run (or a Temporal Cloud bill); workers run on Fargate. |
| Kafka (MSK / Confluent Cloud) | High-volume event streams with many consumers and replay | The most ops effort. Not needed now that FDP integration is a synchronous API. |

Callers go through a small `jobs.enqueue()` interface. Moving a job from SQS to Temporal then means swapping an adapter, not touching every caller.

### 5.7 Contract governance (drift detection)

TypeScript protects everything inside the repo. It **can't protect app binaries already installed on farmers' phones, or clients other teams have generated**.

1. `contract` generates OpenAPI, and a snapshot is committed for each release.
2. CI runs **`oasdiff breaking`** against the last release snapshot. A breaking change fails the build unless the contract version is deliberately bumped. This ensures breaking changes are always pushed out safely and cannot be accidentally missed (at least from a contract perspective)
3. A lint rule requires every route to declare `.output()`, because an undeclared output can't be diffed and makes a poor generated client.
4. The app is built with the contract version baked in, and the API returns its own version in a header. The app then shows a soft or blocking update prompt, and the API can refuse clients below a minimum version.
6. Breaking changes ship in three steps: **expand → migrate → contract**. Add the new field, move consumers across, and remove the old field once adoption allows.

If we ever moved to tRPC, the same gate would work with a JSON-Schema snapshot diff instead of oasdiff.

**Code Ownership**: Proper drift detection can be very helpful as teams grow and expand - we can get the benefits of a monorepo but also the segmentation of microservices by assigning teams ownership of particular services. Any code changes that touch their services can be analysed in static drift detection and require review, while those that don't cause any API drift for those teams don't. This gives us more granular control than codeowners, while getting the benefits of working out of a monorepo.

### 5.8 Generated clients for other languages and teams

The OpenAPI spec is **produced from the contract on every build**. It's an output of the code, not a document someone maintains, so it can't drift from the implementation. CI then generates a native client for each language that consumers need and publishes it to LIC's package registry (JFrog). oRPC differs from traditional swagger spec generation that is used across LIC, in terms of how tightly validated the responses are, and it is verified across both frontend/backend directly at compile time.

| Consumer | Typical client |
|---|---|
| Other LIC services (.NET) | C# (NSwag or Kiota) → NuGet |
| Testing teams | Python, Java/Kotlin, or TS |
| minda-bff, Space | TS / C# |
| Other organisations and apps (e.g. Protrack) | Their language (OpenAPI Generator covers dozens), or the published spec |

- **A client always matches the build it came from:** the client comes from the spec, the spec from the contract, the contract from the build. Nobody hand-writes DTOs or depends on a Swagger page that has gone stale.
- **Breaking changes are visible before consumers upgrade.** The drift gate (§5.7) catches them, and they ship as a new major version of every client package.
- **The generated code reads well.** Lint enforces stable operation IDs, named schemas (no `InlineObject12` models) and a declared output on every route.
- Non-user consumers authenticate with Auth0 M2M credentials, through the `service` middleware.
- Bruno collections can be seeded from the same spec.

### 5.9 Feature flags (AWS AppConfig)

- A **typed registry** lives in `packages/flags`. Deleting a flag causes compile errors wherever it's still used, so no dead flag checks are left behind.
- **Staged rollouts** with **automatic rollback on a CloudWatch alarm**. Multi-variant flag rules target specific farms or users.
- Lambda reads flags through the AppConfig extension (cached locally). The app gets flags from the API.

### 5.10 Lambda notes

- Migrations run as a pipeline step before deploy, never at cold start.
- Keep long-running work out of the request path and in workers.

---

## 6. Testing and quality gates

| Layer | Tool | What it protects |
|---|---|---|
| Domain logic | **Vitest** | Forecast, ranking, CSV checks, feed conversion. Pure functions, so tests are fast. |
| API | Vitest + real Postgres (Testcontainers or PGlite), calling procedures in-process | Auth, validation and DB behaviour, without HTTP. |
| API collections | **Bruno**, with `bru run` in CI | Collections are plain-text files committed next to the code. They change in the same PR as the API, work across many branches, and AI can write them. They replace the Postman/newman collection. |
| Contract | oasdiff on the OpenAPI snapshot | Installed app versions and other teams' generated clients. |
| Generated clients | Generate and compile at least one non-TS client (e.g. C#) in CI | The spec stays generatable, and the output stays usable. |
| FDP API | Client generated from the FDP OpenAPI spec; `oasdiff` when the spec updates; a mock server generated from the spec for API tests | FDP contract changes, and API tests that run in CI without a live FDP. |
| RN components | jest-expo + React Native Testing Library | Vitest's React Native support is still limited. |
| Web E2E | **Playwright** | Critical journeys on web. |
| Native E2E | **Maestro** (proposed addition) | Playwright can't drive native apps. |
| Legacy parity | Fixtures recording current Land & Feed outputs for sample farms | The rebuild doesn't silently change the numbers farmers see. Fixes for known legacy bugs are recorded as deliberate differences. |

```text
pre-push (Lefthook)  typecheck · lint · affected tests · contract drift check
PR CI                + Bruno against an ephemeral API/DB · Playwright · migration check · client generation
                       · Knip (dead code) · sherif · dependency review + Snyk + behavioural scan (§7)
nightly              Maestro on devices · full E2E
```

Lint: ESLint flat config (with Oxlint as a fast first pass) plus custom rules: no direct `process.env`, mandatory `.output()`, package boundaries. Renovate groups dependency upgrades by pnpm catalog and waits 10 days after each release (§7).

---

## 7. Supply-chain security

Most of the code we ship is other people's. Recent npm attacks share a pattern:

1. A maintainer's token is stolen.
2. A malicious version is published.
3. Its `postinstall` script steals credentials from developer machines and CI, sometimes spreading to other packages from there.

These versions are usually found and pulled within hours or days. The required controls close most of that window, and the recommended ones add depth.

### 7.1 Required

| Control | Setting | What it stops |
|---|---|---|
| **No dependency build scripts** | pnpm runs no `preinstall` / `install` / `postinstall` scripts from dependencies except a reviewed allow-list (`allowBuilds`). `strictDepBuilds: true` fails the install when a new dependency brings an unreviewed script. | Install-time malware, the usual way a compromised package steals npm, GitHub and AWS credentials. |
| **Minimum release age: 10 days** | `minimumReleaseAge: 14400` (pnpm counts minutes). Renovate waits the same 10 days (`minimumReleaseAge: "10 days"`, `internalChecksFilter: "strict"`), so it never proposes a version pnpm would refuse. | Freshly published malicious versions, which are normally caught and removed well within 10 days. It also blocks newly registered typosquats. |
| **Provenance downgrade check** | `trustPolicy: no-downgrade` fails the install if a package that used to be published with provenance (trusted publishing) suddenly isn't. | A publish from a stolen token, which typically lacks the provenance the real pipeline adds. |
| **No exotic transitive sources** | `blockExoticSubdeps: true` means only our own direct dependencies may come from git repos or tarball URLs, and only through a reviewed change. | A transitive dependency pulling code that never went through the registry, its checks or the age gate. |

The age gate has one escape hatch, `minimumReleaseAgeExclude`. It's for urgent security fixes only, and each entry comes out once that version is 10 days old.

Blocking scripts doesn't stop malicious code that runs when a package is *imported* (in tests, builds or the app). That's why the age gate and the scanning in §7.2 still matter.

```yaml
# pnpm-workspace.yaml (pnpm 12; verified in template/). pnpm 11 replaced
# onlyBuiltDependencies with allowBuilds, and ignores the old name.
# Required
minimumReleaseAge: 14400          # 10 days, in minutes
minimumReleaseAgeExclude: []      # urgent fixes only, removed after 10 days
strictDepBuilds: true             # unreviewed build scripts fail the install
allowBuilds:                      # reviewed decisions: true runs the script, false doesn't
  esbuild: false
trustPolicy: no-downgrade         # refuse a release that lost its provenance
blockExoticSubdeps: true          # transitive deps can't come from git or tarball URLs
# Recommended
catalogMode: strict               # dependency versions come from the catalog
```

These settings live in the repo, so they apply wherever pnpm runs: laptops, CI and EAS Build. Pin the pnpm version in `packageManager` so all three enforce the same rules.

### 7.2 Recommended

| Control | What it adds |
|---|---|
| **JFrog as the only registry, with Curation policies** | LIC already uses JFrog Curation. Policies for known-malicious packages, critical CVEs and immature versions apply the age gate at the registry as well, so even a misconfigured machine can't fetch a day-old release. |
| **Frozen lockfile** | CI and EAS install with `--frozen-lockfile` (pnpm's default in CI). Nothing resolves that isn't in the reviewed lockfile, and every tarball is checked against its integrity hash. |
| **Behavioural scanning on PRs** (e.g. Socket) | Flags new or updated dependencies that add install scripts, network or filesystem access, or obfuscated code. It catches malicious packages before a CVE exists, which a CVE scanner can't do. |
| **Snyk / Xray + GitHub dependency review** | Known-vulnerability scanning on every PR, and continuously on `main`. LIC already uses Snyk. |
| **SBOM per build** (CycloneDX) | When a zero-day is announced, we can answer "are we affected, and where?" in minutes. |
| **Hardened CI** | Third-party GitHub Actions are pinned to commit SHAs (tags can be repointed, SHAs can't), with Renovate keeping the pins current. Workflows get least-privilege `permissions:`, and AWS access goes through OIDC, with no long-lived keys. |
| **Provenance on what we publish** | Generated clients (§5.8) and container images are published from CI with build attestations and short-lived credentials, so consumers can check they came from our pipeline. |
| **Pinned base images** | Worker and tooling images come through JFrog, pinned by digest and scanned. |

### 7.3 Dependency changes need a reviewer

- `catalogMode: strict` and a CI check that every dependency uses `catalog:` mean every version lives in `pnpm-workspace.yaml`. With CODEOWNERS on that file and on `pnpm-lock.yaml`, a person approves every new dependency, version change and allow-list entry, including ones an AI agent proposes.
- `AGENTS.md` tells agents to prefer existing dependencies and to flag in the PR any dependency they add, upgrade or allow-list.
- Renovate batches routine upgrades by catalog. New dependencies are never auto-merged.

### 7.4 When a zero-day lands

1. **Find:** search the SBOM, Snyk and Xray for the affected package and versions.
2. **Contain:** if it's exploitable through the app, switch off the affected feature with an AppConfig kill switch.
3. **Fix:** force a patched version everywhere with a pnpm `overrides` entry, or use `pnpm patch` if no fix exists yet. Let the patched release past the age gate with a time-boxed `minimumReleaseAgeExclude` entry.
4. **Rotate:** if a malicious package was installed and run anywhere, rotate every credential that machine or runner could reach.

---

## 8. Reference base repo

`template/` in this repo is a working scaffold of this architecture, for getting familiar with it before the real repository exists. It was built against the current JFrog environment, so it carries a few registry-specific workarounds, each explained in its `pnpm-workspace.yaml`.

[minda-base-repo-spec.md](minda-base-repo-spec.md) is the environment-independent spec for regenerating it, with an acceptance checklist. The real repo will be scaffolded from that spec in the new JFrog environment.
