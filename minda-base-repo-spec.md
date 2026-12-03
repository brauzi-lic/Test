# MINDA Base Repo: Regeneration Spec

This is the build spec for the MINDA base repository. `template/` in this repo is a reference build of it, there for people to explore before the real repo is created. When the new JFrog environment is ready, the real repo is re-scaffolded from this spec, not copied from `template/`.

- **Versions are a policy, not pins.** At scaffold time, take the newest stable release of each tool that is at least 10 days old. Never copy versions from `template/`.
- **Environment-specific workarounds aren't part of the spec.** Exclusions, overrides and version holds forced by the reference registry belong to that build alone. Resolve any new ones with the process in §3.
- **Section 13 is the acceptance checklist.** A regenerated repo is done when every item passes.

The reasoning for the choices is in [minda-proposed-architecture.md](minda-proposed-architecture.md). This doc covers *what to build*.

---

## 1. Scope of the base repo

| In | Out (later) |
|---|---|
| Monorepo, toolchain, lint/format/test/boundary gates | Real business domains (Land & Feed) |
| API skeleton: versioned contract, auth middleware chain, health, flags | Infrastructure as code, deployments, environments beyond config |
| Web app skeleton: hello-world page, router, Auth0 protected route, standalone/embedded mode | Native mobile builds (the code stays React Native) |
| Infra adapters: Postgres, FDP API client and mock, S3, feature flags, job queue interface, logger | SQS/Temporal job adapters (designed in docs only) |
| Local stack: Postgres, pgAdmin, S3 server, FDP mock, reverse proxy | Offline sync |
| Single CI build job, hooks, Renovate, CODEOWNERS, docs and playbooks | Design system (placeholder UI primitives only) |

---

## 2. Toolchain

| Concern | Choice | Notes |
|---|---|---|
| Runtime | Node.js 24 LTS | `.nvmrc` = `24`; `engines.node` = `>=24.x <25` |
| Package manager | pnpm, latest major | Pinned in root `packageManager`. pnpm then refuses misspelt settings (§3) |
| Task runner | Turborepo | Caching, `--affected`, `turbo boundaries`, `turbo gen` |
| Type-checking | TypeScript 7 (native) for `tsc` everywhere | |
| Type-aware lint | TypeScript 6, **only** as a dependency of the ESLint config package | typescript-eslint needs TS 6's compiler API. pnpm resolves its `typescript` peer from that package, so no alias is needed. Drop TS 6 once typescript-eslint supports TS 7 natively. |
| Lint | ESLint (flat config) + typescript-eslint (type-checked) + eslint-plugin-react-hooks + eslint-config-prettier | Custom rules in §5 |
| Format | Prettier | `semi: false`, `singleQuote: true`, `trailingComma: 'all'`, `printWidth: 100` |
| Unit tests | Vitest | In every package with logic |
| E2E | Playwright | Against the static web export |
| Git hooks | Lefthook | Installed explicitly (its postinstall is denied) |
| Dependency updates | Renovate | Same 10-day age, `internalChecksFilter: strict` |
| Repo hygiene | sherif, Knip | |
| API bundling | tsdown (rolldown) | One self-contained bundle per runtime |
| Migrations | drizzle-kit | Migrations applied by drizzle-orm's programmatic migrator |

| Layer | Libraries |
|---|---|
| App | Expo (latest SDK, **web only**), Expo Router, react-native-web, React (the version the SDK pins), TanStack Query, Zustand, `@auth0/auth0-react`. Take every Expo-related version from `expo/bundledNativeModules.json` for the chosen SDK. |
| API | Hono + `@hono/node-server` + `hono/aws-lambda`; oRPC (`contract`, `server`, `openapi`, `zod`, `client`, `tanstack-query`, all on one version); Zod 4; `jose`; pino; drizzle-orm + `pg`; `@aws-sdk/client-s3`; `uuid` (v7) |

**Router choice:** Expo Router, not TanStack Router. TanStack Router is web-only, and its React Native router was only an alpha placeholder when this was decided, so it would need replacing when mobile starts.

---

## 3. Supply-chain configuration

Everything below lives in `pnpm-workspace.yaml`:

```yaml
minimumReleaseAge: 14400          # 10 days, in minutes
minimumReleaseAgeExclude: []      # exact name@version, each with a comment: why + remove-after date
minimumReleaseAgeExcludePrune: true
strictDepBuilds: true             # an unreviewed build script fails the install
allowBuilds: {}                   # name: false (reviewed, don't run) | true (reviewed, run), each with a reason
trustPolicy: no-downgrade         # refuse a release that lost the provenance earlier releases had
blockExoticSubdeps: true          # transitive deps only from the registry, never git/tarball URLs
catalogMode: strict               # every dependency version lives in the catalog
```

- All versions go in `catalog:`. One named catalog, `ts6`, holds TypeScript 6 for the ESLint config package.
- CI installs with `--frozen-lockfile`.
- CODEOWNERS covers `pnpm-workspace.yaml` and `pnpm-lock.yaml`.
- GitHub Actions are pinned to commit SHAs, taking releases at least 10 days old.

**When an install is blocked, resolve it like this, and never by relaxing a setting:**

| Signal | Resolution |
|---|---|
| Too new | Use an older version. Exclude an exact version only for a security fix, with a removal date. |
| Trust downgrade | Pin the last version that has provenance. |
| Ignored build script | Read the script, then record `allowBuilds: name: false/true` with a reason. Banners, auto-installed hooks and optional binary copies get `false`. |
| Registry/Curation 403 | Move to the fixed version named in the response, using an `overrides` entry if the package is transitive. |
| Registry storage fault (400), or a package removed upstream | Remove it with an override only if the app doesn't use it at runtime. Otherwise escalate to the registry admins. |

---

## 4. Repository layout

```text
apps/
  api/            @minda/api       app:server
  app/            @minda/app       app:client
packages/
  schemas/        @minda/schemas     layer:schemas
  contract/       @minda/contract    layer:contract
  domain/         @minda/domain      layer:domain
  access/         @minda/access      layer:domain
  logger/         @minda/logger      layer:infra
  flags/          @minda/flags       layer:infra
  jobs/           @minda/jobs        layer:infra
  db/             @minda/db          layer:infra
  fdp/            @minda/fdp         layer:infra
  storage/        @minda/storage     layer:infra
  services/       @minda/services    layer:services
  api-client/     @minda/api-client  layer:client
  ui/             @minda/ui          layer:client
tooling/
  tsconfig/       @minda/tsconfig       tooling   (base.json, react.json)
  eslint-config/  @minda/eslint-config  tooling   (createConfig, TS 6 dependency)
  e2e/            @minda/e2e            tooling   (Playwright, serve-spa.ts)
  fdp-mock/       @minda/fdp-mock       tooling   (zero-dependency server.ts)
  bruno/          (not a package)       Bruno collection
  clients/        (not a package)       generate.sh: OpenAPI -> other-language clients
turbo/generators/ `pnpm gen package` generator and templates
docker/           caddy/Caddyfile, pgadmin/{servers.json, entrypoint.sh}
docs/             architecture/, playbooks/, adr/, local-development.md
```

- The workspace globs are `apps/*`, `packages/*` and `tooling/*`, minus `tooling/bruno` and `tooling/clients`.
- Package scope: `@minda/*`. Every internal package is `private`, `type: module`, version `0.0.0` (the contract package is `1.0.0`).
- Each package has `package.json`, `tsconfig.json` and `turbo.json` (with its tag). The packages that carry rules have an `AGENTS.md`.

---

## 5. Conventions (apply to every package)

**TypeScript** (`tooling/tsconfig/base.json`):

- Language: `target ES2023`, `lib [ES2023]`, `module preserve`, `moduleResolution bundler`, `moduleDetection force`, `types [node]`.
- Strictness: `strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`, `noFallthroughCasesInSwitch`, `useUnknownInCatchVariables`.
- Emit: `verbatimModuleSyntax`, `erasableSyntaxOnly`, `isolatedModules`, `allowImportingTsExtensions`, `resolveJsonModule`, `noEmit`, `skipLibCheck`.
- `react.json` extends the base with `lib [..., DOM, DOM.Iterable]`, `jsx react-jsx` and `types []`.
- Package tsconfigs `include` `src`, `scripts`, `tests` and `*.ts`.

**Source rules**

- Internal packages export **TypeScript source** through `exports` (e.g. `"." : "./src/index.ts"`, plus subpaths per domain). There's no build step between packages.
- Relative imports carry the **`.ts`/`.tsx` extension**, and only erasable syntax is used (no enums, namespaces or parameter properties). Node 24 then runs server code directly, and Metro accepts the same imports. Exception: platform-split files are imported without an extension (`./AuthProvider` resolves to `AuthProvider.web.tsx` on web).
- One folder per domain inside each layer (`src/system/`, `src/session/`, later `src/land-and-feed/`).
- Tests sit next to code as `*.test.ts`. Every package that runs tests declares `vitest` itself.

**Lint rules** (`createConfig({ tsconfigRootDir })` in `tooling/eslint-config/index.js`, used by the root `eslint.config.js`):

- `recommendedTypeChecked` with `projectService: true`.
- `consistent-type-imports` with separate type imports. `no-unused-vars` ignores `_`-prefixed names.
- `no-restricted-imports` bans `@minda/*/src` and `@minda/*/src/*`.
- `no-restricted-syntax` bans `process.env`, except in `**/env.ts`, `**/config.ts`, `**/*.config.*`, `**/scripts/**` and `tooling/**`.
- `.js/.mjs/.cjs` files skip type-checked rules. `metro.config.js` and `*.cjs` may use `require`.
- `*.tsx` files use `react-hooks/rules-of-hooks` and `react-hooks/exhaustive-deps` as errors.
- Ignored: `dist`, `coverage`, `.turbo`, `.expo`, `expo-env.d.ts`, Playwright output, and `packages/db/drizzle`.

**Data conventions**

- IDs are UUIDv7 (`z.uuidv7().brand<'Id'>()`, `newId()`).
- `PlainDate` (`z.iso.date()`, branded) is for calendar dates. `Instant` (`z.iso.datetime()`, branded) is for moments.
- `toPlainDate(instant, tz = 'Pacific/Auckland')` uses `Intl` with `en-CA` formatting. Never truncate a UTC string to get a date.
- Environments: `AppEnvironment = z.enum(['local','dev','test','accp','prod'])`.

---

## 6. Boundaries

The root `turbo.json` `boundaries.tags` (allow-lists; `tooling` is allowed everywhere it's needed):

| Tag | Allowed dependencies |
|---|---|
| `layer:schemas` | tooling |
| `layer:contract` | tooling, schemas |
| `layer:domain` | tooling, schemas |
| `layer:infra` | tooling, schemas, infra |
| `layer:services` | tooling, schemas, domain, infra |
| `layer:client` | tooling, schemas, contract, client |
| `app:server` | deny: client, app:client |
| `app:client` | deny: services, infra, app:server |

Turbo tasks: `build` (`dependsOn ^build`, outputs `dist/**`), `typecheck`, `lint` and `test` (no outputs), `e2e` (no cache), and `dev` (no cache, persistent). The app's `build` declares `env: ["EXPO_PUBLIC_*"]`.

---

## 7. Package specs

### schemas
- `shared/ids.ts`, `shared/dates.ts`, `shared/environment.ts` (`isProduction`) and `shared/env.ts`:
  - `parseEnv(schema, source)` throws with `z.prettifyError`.
  - `envBoolean` parses `true/false/1/0`.
  - `envList` splits on commas.
- `session/principal.ts`: `AccessLevel` enum (`public|user|service`), and `Principal` as a discriminated union on `kind` (`user`/`service`) with `subject` and `scopes`.
- `system/health.ts`: `DependencyCheck {name, status ok|down, latencyMs, detail?}`, `OverallStatus ok|degraded|down`, and `HealthStatus {status, environment, version, checkedAt: Instant, dependencies}`.
- `system/flags.ts`: `FlagValues` is a record of `boolean|string|number`.
- Tests: the NZ-versus-UTC date boundary, keeping `PlainDate` and `Instant` apart, and UUIDv7 validity and ordering.

### contract
- `base.ts`:
  ```ts
  interface RouteMeta { access?: AccessLevel; scopes?: readonly string[]; visibility?: 'internal' | 'partner' }
  export const base = oc.$meta<RouteMeta>({ access: 'user', visibility: 'internal' }).errors({
    UNAUTHORIZED: { status: 401, message: 'Sign in to continue.' },
    FORBIDDEN: { status: 403, message: 'You do not have access to this.' },
  })
  ```
- `v1/system.ts`: `health` (public) at `GET /system/health` returning `HealthStatus`, and `flags` (public) at `GET /system/flags` returning `FlagValues`.
- `v1/session.ts`: `me` (user) at `GET /session/me` returning `Principal`.
- `v1/index.ts`: `base.prefix('/v1').router({ session, system })`. `index.ts`: `contract = { v1 }`, `Contract`, `ApiVersion`, `CONTRACT_VERSION = '1.0.0'`, and `listRoutes` (a depth-first walk using `isContractProcedure`).
- `scripts/generate-openapi.ts` (run by Node directly): writes `openapi/<version>.json` (every route) and `openapi/<version>.partner.json` (`visibility: 'partner'` only), using `OpenAPIGenerator` with `ZodToJsonSchemaConverter`. `--check` fails if the committed files are stale.
- Tests (`contract.test.ts`):
  - every route declares `.output()`
  - every path starts with `/<version>/` and declares a method
  - a pinned map of route to access level, so a change shows in review

### domain
- `system/health.ts`: `summariseHealth(checks, critical)`. It returns `down` if a critical check is down, `degraded` if any other is down, and `ok` otherwise. Exported as the subpath `./system`. Tests cover all three.

### access
- `checkAccess(principal, { level, scopes? })` → `{allowed: true}` | `{allowed: false, reason: 'unauthenticated'|'forbidden', missingScopes?}`.
  - `public` always passes.
  - No principal → `unauthenticated`.
  - Kind mismatch → `forbidden`.
  - Missing scopes → `forbidden` with the list.
- Tests cover each case.

### logger
- `createLogger({service, environment, version, level?, pretty?, destination?})` wraps pino.
  - Base fields: `service`, `env`, `version`. Message key `message`, ISO time, string level (`formatters.level`).
  - Redacts authorisation, cookie, password, token, accessToken, refreshToken and secret.
  - `pretty` uses the pino-pretty transport (an optional dependency, local only).
  - It always writes JSON to stdout. Datadog is switched on outside the code (dd-trace via `NODE_OPTIONS` on ECS, the extension and layer on Lambda).
- Test: captures the output and asserts the fields and redaction.

### flags
- `registry.ts`: a typed registry of `{type: boolean|string|number, description, default}` with `satisfies FlagRegistry`, plus one example flag `example-banner` (boolean, false). Exports `FlagKey` and `FlagValues`.
- `providers.ts`:
  - `staticFlagProvider(values)`.
  - `appConfigFlagProvider({application, environment, profile, agentUrl = 'http://localhost:2772', timeoutMs, fetch})` reads `GET {agent}/applications/{app}/environments/{env}/configurations/{profile}`, parses `{key: {enabled, value?}}`, and maps it to `value ?? enabled`.
- `service.ts`:
  - `evaluateFlags(registry, provided)` returns `{values, invalid}`, ignoring unknown keys; a value of the wrong type falls back to the default.
  - `createFlagService({registry, provider, cacheTtlMs = 30s, onError, onInvalid})` caches values. On a provider error it keeps the last good values, or the defaults.
- Tests: defaults and invalid types, provider failure, caching, and the AppConfig mapping and URL.

### jobs
- `defineJob(name, zodSchema)`, and `JobQueue.enqueue(job, payload, {idempotencyKey?, delaySeconds?}) → {id}`.
- `createInlineQueue({logger})`: `register(job, handler)`, async `enqueue` (validates with `parseAsync`, drops a duplicate idempotency key, runs after the delay, logs the outcome), and `drain()` for tests.
- SQS and Temporal adapters are designed in `docs/architecture/background-jobs.md` but not built.
- Tests: validation and the handler call, and idempotent duplicates.

### db
- `createDb({connectionString, maxConnections = 5, ssl})` builds a `pg.Pool` with `drizzle(pool, {schema, casing: 'snake_case'})` and returns `{db, close}`. `Db` type. `pingDb(db)` runs `select 1`.
- `columns.ts`:
  - `id()`: a uuid primary key typed `Id`, defaulting to `newId`.
  - `reference()`: a uuid column typed `Id`, for foreign keys.
  - `auditColumns`: `createdAt` and `updatedAt` (timestamptz, `$onUpdate`), `version` (int, default 1), `deletedAt`.
- `schema/index.ts`: empty, with an example comment. `drizzle.config.ts`: postgresql, snake_case, strict, URL from `DATABASE_URL`.
- `drizzle/0000_init`: a custom baseline migration (no tables). Enable PostGIS here, or in the first migration that needs it, if the local image supports it.
- `scripts/migrate.ts`: the programmatic migrator, a pipeline step and never run on app start. Scripts: `db:generate`, `db:migrate` (with `--env-file-if-exists=../../.env`) and `db:studio`.

### fdp
- `createFdpClient({baseUrl, timeoutMs = 2000, retries = 1, getAccessToken?, fetch?})` provides:
  - `request(schema, path, init)`: `AbortSignal.timeout`, retries for GET only (on network errors and 5xx), and Zod-validated responses.
  - `health()`, validating `{status: 'ok'}`.
- `FdpError` has a `kind` of `timeout|unavailable|http|invalid-response`.
- `src/generated/README.md` is the placeholder for the client generated from the FDP OpenAPI spec (pinned spec version, with `oasdiff` on updates).
- Tests: validation, a schema mismatch, GET retries, and no retries for writes.

### storage
- `createObjectStorage({bucket, region, endpoint?, forcePathStyle?, credentials?})` provides `ping` (HeadBucket), `put` and `getText`.
- When `endpoint` is set (a local S3-compatible server), use `requestChecksumCalculation` and `responseChecksumValidation` = `WHEN_REQUIRED`.

### services
- `context.ts`: `ServiceDeps {db, fdp, storage, flags, jobs, logger, runtime: {environment, version}}` and `RequestContext {requestId, logger, principal?}`.
- `system`: `createSystemService(deps: Pick<...>)` with:
  - `health(ctx)`: database, fdp and storage checks in parallel, each with a 2 s timeout that is cleared afterwards. `database` is critical. Logs a warning when not ok.
  - `flags(ctx)`.
- `session`: `me(ctx)` returns `ctx.principal`, and throws if it's missing.
- `createServices(deps)` returns `{session, system}`, typed as `Services`. Subpath exports per domain.
- Tests: ok and degraded, with fakes.

### api-client
- `createApiClient({baseUrl, getAccessToken?, fetch?})`: oRPC `RPCLink` to `${baseUrl}/rpc`, adding a bearer token when one is available, typed `ContractRouterClient<Contract>`.
- `createApiQueryUtils(client)` = `createTanstackQueryUtils`.

### ui
- Placeholder primitives (`Heading`, `Body`, `Button`, `Card`) and tokens (`colors`, `spacing`, `radius`), built with React Native `StyleSheet`, until the design system is chosen.

### apps/api
- **`env.ts`:** a Zod schema with:
  - `APP_ENV`, `SERVICE_NAME`, `SERVICE_VERSION`, `PORT`, `LOG_LEVEL`, `LOG_PRETTY`, `CORS_ORIGINS`, `EXPOSE_OPENAPI`
  - `DATABASE_URL`, `DB_POOL_MAX`, `DB_SSL`, `FDP_BASE_URL`, `FDP_TIMEOUT_MS`
  - `S3_*` (bucket, region, endpoint, path style, keys), `AUTH0_DOMAIN`, `AUTH0_AUDIENCE`
  - `FLAGS_PROVIDER` (`static|appconfig`), `FLAGS_STATIC_VALUES` (JSON), `APPCONFIG_*`

  Refinements: Auth0 is required outside `local`, and AppConfig IDs are required when that provider is chosen. `loadEnv(source = process.env)`.
- **`auth/auth0.ts`:** `createAuth0Verifier({domain, audience})`. It verifies with `createRemoteJWKSet` and `jwtVerify` (issuer `https://<domain>/`, audience, RS256). Scopes come from `scope` and `permissions`, and `gty === 'client-credentials'` makes a service principal.
- **`container.ts`:** the composition root. It builds the logger, db, fdp client, storage, the flag service (static or AppConfig), the inline job queue, the services, and a verifier when Auth0 is configured. Returns `{env, logger, services, verifyToken, close}`.
- **`orpc/base.ts`:**
  ```ts
  const implementer = implement(contract).$context<ApiContext>()   // {requestId, logger, services, authorization, verifyToken}
  const logCall = implementer.middleware(...)   // one log line per call: procedure, code, durationMs
  const guard = implementer.middleware(async ({ context, procedure, next }) => {
    const meta = procedure['~orpc'].meta as RouteMeta
    const principal = await resolvePrincipal(context)   // Bearer -> verifier; no verifier or a bad token -> UNAUTHORIZED
    const decision = checkAccess(principal, { level: meta.access ?? 'user', scopes: meta.scopes })
    if (!decision.allowed) throw new ORPCError(decision.reason === 'unauthenticated' ? 'UNAUTHORIZED' : 'FORBIDDEN')
    return next({ context: { principal } })
  })
  export const os = implementer.use(logCall).use(guard)
  ```
  `requestContext(context)` maps this to the services' `RequestContext`.
- **`orpc/routes/v1/<domain>.ts`:** thin handlers (`os.v1.system.health.handler(...)`). `orpc/router.ts` is `os.router({ v1: { session, system } })`.
- **`http/app.ts`:** a Hono app.
  - Request-id middleware: takes `x-request-id` or generates one, creates a child logger, logs one line per request, and sets the `x-request-id` and `x-contract-version` response headers.
  - CORS: allow-list from env; exposes those two headers.
  - `/health` is liveness and `/ready` runs the health service (503 when down).
  - `/api/:version/openapi.json` is served when `EXPOSE_OPENAPI` is on.
  - `/rpc/*` → `RPCHandler`, and `/api/*` → `OpenAPIHandler` (prefixes `/rpc` and `/api`), both with an `onError` logging interceptor. A JSON 404 for anything else.
- **Entries:**
  - `entry/node.ts`: `serve()` with graceful shutdown on SIGTERM/SIGINT, which closes pools.
  - `entry/lambda.ts`: `handle(createApp(createContainer(loadEnv())))`.
- **`tsdown.config.ts`:** ESM for node24, entries `lambda` and `node`, `.mjs` output, sourcemaps, no dts.
  - Deps: `alwaysBundle: [/.*/]`, `neverBundle: ['pg-native']`.
  - Banner adds a `createRequire` shim.
  - `Dockerfile`: hardened Node 24 image, `COPY dist/`, `CMD node --enable-source-maps node.mjs`.
- **Scripts:** `dev` = `node --watch --env-file-if-exists=../../.env src/entry/node.ts`, `build` = `tsdown`, `start`.
- **Tests (`router.test.ts`, with `createRouterClient` and fake services):**
  - public health works without a token
  - `me` without a token, or with a bad one, is UNAUTHORIZED
  - a valid token returns the principal
  - with no verifier configured, the call is UNAUTHORIZED rather than a crash

### apps/app
- **`app.json`:** `platforms: ["web"]`, web `{bundler: metro, output: single}`, plugin `expo-router`.
- **Other config:** `main: expo-router/entry`. `metro.config.js` is just `getDefaultConfig(__dirname)`. The tsconfig extends `react.json` with `types: ["expo/types"]`.
- **Scripts:** `dev` = `expo start --web --port 8081`, `build` = `expo export --platform web --output-dir dist`.
- **`src/config.ts`:** reads `EXPO_PUBLIC_API_URL` (default `http://api.localhost`) and `EXPO_PUBLIC_AUTH0_DOMAIN/CLIENT_ID/AUDIENCE` by literal name, validated with Zod. `auth0` is optional.
- **`src/state/app-mode.ts`:**
  - `detectAppMode({search, isFramed, hasNativeBridge})`: `?mode=embedded|standalone` wins, then an iframe or `window.ReactNativeWebView` means embedded, otherwise undefined.
  - A Zustand store `useAppMode` (default `standalone`) persisted in **sessionStorage** (memory fallback), so the mode survives navigation and reloads within the tab.
  - `initialiseAppMode()` runs at module scope in the root layout.
- **`src/auth/`:**
  - `auth-context.ts`: `AuthState` = `unconfigured | loading | signed-out{signIn} | signed-in{user, signOut, getAccessToken(): Promise<string|undefined>}`, plus `useAuth()`.
  - `AuthProvider.web.tsx`: `Auth0Provider` with `redirect_uri = origin`, the audience, `useRefreshTokens`, and `onRedirectCallback` → `router.replace(returnTo)`. A bridge maps `useAuth0` onto `AuthState`. It's `unconfigured` without Auth0 config.
  - `AuthProvider.tsx` (native): `unconfigured`.
- **`src/api/ApiProvider.tsx`:** a QueryClient (retry 1, no refetch on focus) plus the API query utils, rebuilt when the token getter changes. `useApi()`.
- **`src/components/AppShell.tsx`:** standalone mode shows a header (`testID="app-header"`) with the brand and links Home and Profile. Embedded mode shows the content only.
- **Routes:**
  - `app/_layout.tsx`: AuthProvider → ApiProvider → AppShell → `Slot`.
  - `app/index.tsx`: "Hello, MINDA", an API health card (pending / unreachable / `API <status> · <env> · <version>`), and a banner when the `example-banner` flag is on.
  - `app/(authed)/_layout.tsx`: switches on auth status. Unconfigured shows the heading "Sign-in isn't configured" and env instructions; loading, signed out (Sign in button), and signed in (`Slot`).
  - `app/(authed)/profile.tsx`: calls `v1.session.me` and shows a sign-out button.
  - `app/+not-found.tsx`.
- **Test:** `app-mode.test.ts`, covering detection rules and the store.

### tooling
- **`fdp-mock/server.ts`:** `node:http` only. `GET /health` returns `{status:'ok', service:'fdp-mock'}`, and anything else returns 501 `NOT_MOCKED` and is logged. A handler map makes routes easy to add.
- **`e2e`:**
  - `playwright.config.ts`: `baseURL` from `E2E_BASE_URL`, otherwise the webServer runs `pnpm --filter @minda/app build && node serve-spa.ts ../../apps/app/dist 8082`. Chromium only.
  - `serve-spa.ts`: a static server with SPA fallback to `index.html`. Deep links must work.
  - `tests/app-shell.spec.ts`: three tests.
    - The home heading and header are visible.
    - `/?mode=embedded` hides the header. A fresh `goto('/profile')` stays embedded *and* shows the protected-route heading.
    - `/profile` explains that sign-in isn't configured.
- **`bruno/minda-api`:** `bruno.json`, `environments/local.bru` (`baseUrl`, secret `accessToken`), `system/health.bru`, `system/flags.bru`, `session/me.bru` (bearer).
- **`clients/generate.sh <generator> [version]`:** runs the openapi-generator image on `openapi/<version>.partner.json` (or `SPEC=all`), writing to `tooling/clients/out/` (gitignored).
- **`turbo/generators/config.ts`:** a `package` generator. It prompts for a name (kebab-case), a layer and a description, then writes package.json, tsconfig.json, turbo.json (tag), AGENTS.md, `src/index.ts` and a passing test. Exclude the templates from Prettier.

---

## 8. Local infrastructure

`docker-compose.yml`, project name `minda`. Image registries come from env (`DOCKER_HUB_MIRROR`, `DOCKER_HARDENED_MIRROR`), and every host port can be overridden from env.

| Service | Image (kind) | Config |
|---|---|---|
| `postgres` | Postgres 17 (hardened image; a PostGIS image if the registry allows one) | user/password/db `minda`. Health check `pg_isready` (exec form). The volume is at the image's data directory. |
| `pgadmin` | pgAdmin 4 | Desktop mode (`SERVER_MODE False`, `MASTER_PASSWORD_REQUIRED False`), a non-reserved default email, and `PGADMIN_SERVER_JSON_FILE` pointing at a mounted `servers.json` (server `postgres`, `PassFile /var/lib/pgadmin/pgpass`). An entrypoint wrapper writes `pgpass` with mode 0600, then `exec /entrypoint.sh`. The result: no login, and the database is already connected. |
| `s3` | An S3-compatible server (MinIO if available, otherwise RustFS) | Credentials `minda` / `minda-local-secret`, API on :9000, console on :9001, a health check |
| `s3-init` | Same image (its CLI) | Creates bucket `minda-local` idempotently, then exits |
| `fdp-mock` | Node 24 Alpine | Runs the mounted `tooling/fdp-mock/server.ts` directly. Health check uses `fetch`. |
| `caddy` | Caddy 2 | Mounts the Caddyfile, `extra_hosts host.docker.internal:host-gateway`. Depends on `s3-init` with `service_completed_successfully`, so that `up --wait` exits 0. |

The Caddyfile has global `auto_https off` and `admin off`, and plain HTTP sites:

| Host | Target |
|---|---|
| `app.localhost` | `host.docker.internal:8081` |
| `api.localhost` | `host.docker.internal:3000` |
| `pgadmin.localhost` | `pgadmin:80` |
| `s3.localhost` | `s3:9000` |
| `s3-console.localhost` | `s3:9001`, with a `redir` to the console path if it isn't `/` |
| `fdp.localhost` | `fdp-mock:4010` |

`PROXY_PORT` defaults to 80; set it to 8080 for rootless Docker. Nothing needs sudo: browsers, curl and systemd-resolved resolve `*.localhost`.

**`.env.example` (root):** the API variables with local values (`DATABASE_URL` pointing at localhost:5432, `FDP_BASE_URL` at localhost:4010, S3 at localhost:9000 with path style, Auth0 blank, static flags), plus the compose variables.

**`apps/app/.env.example`:** `EXPO_PUBLIC_API_URL=http://api.localhost` and blank Auth0 values.

---

## 9. Root files

**Root scripts:**

- Turbo tasks: `dev`, `build`, `typecheck`, `lint`, `test`, `e2e`.
- `check` = lint, typecheck and test, then boundaries, sherif and format check.
- `format` and `format:check`; `boundaries` (`turbo boundaries`), `knip`, `sherif`, `gen`.
- `infra:up` (`docker compose up -d --wait`), `infra:down`, `infra:reset` (`--volumes`).
- `db:generate`, `db:migrate`, `contract:openapi`.

**Root devDependencies:** the ESLint config package, `@turbo/gen`, `@types/node`, eslint, knip, lefthook, prettier, sherif, turbo, typescript.

| File | Content |
|---|---|
| `.gitignore` | node_modules, dist, coverage, .turbo, .expo, `expo-env.d.ts`, Playwright output, `.env*` except `.env.example`, `tooling/clients/out/`, `.vscode/*` except settings and extensions |
| `.gitattributes` | `* text=auto eol=lf` |
| `.editorconfig` | 2 spaces, LF, final newline |
| `.prettierignore` | lockfile, build output, drizzle meta, openapi, generator templates |
| `lefthook.yml` | pre-commit runs Prettier and `eslint --fix` on staged files (`stage_fixed`). Pre-push runs `turbo run lint typecheck test --affected && pnpm boundaries`. |
| `renovate.json` | `config:recommended`, `helpers:pinGitHubActionDigests`, `minimumReleaseAge "10 days"`, `internalChecksFilter strict`, `rangeStrategy bump`. Groups: oRPC, the toolchain. Expo SDK majors and minors are disabled (they follow the SDK). |
| `knip.json` | Workspaces with their entries (API entries, app routes, fdp-mock) |
| `.vscode/` | Format on save with Prettier, ESLint fix on save. Recommended extensions: Prettier, ESLint, TypeScript native preview, Expo, Bruno. |
| `.github/workflows/ci.yml` | On push to main and on PRs; `contents: read`; concurrency cancel. Steps: checkout, pnpm setup, node setup (from `.nvmrc`, pnpm cache), write the registry config from a secret, `pnpm install --frozen-lockfile`, `turbo run lint typecheck test build`, `boundaries`, `format:check`. Actions pinned by SHA. |
| `.github/CODEOWNERS` | Default owner. Supply-chain files, turbo.json, .github and the contract owned by platform. Commented examples of per-domain ownership across layers. |
| `tsconfig.json` (root) | Extends base and includes `turbo/generators/**/*.ts` |

---

## 10. Docs to include

| File | Covers |
|---|---|
| `README.md` | Prerequisites, start commands, local URLs, command table, layout with tags, doc index |
| `AGENTS.md` | Feedback loop, the 10 working rules (layers, contract first, protected by default, versioning, env modules, injected deps, dates, `.ts` imports, dependency policy, tests), a "where things go" table |
| `docs/architecture/modules-and-dependencies.md` | Layers and tags, domains and CODEOWNERS, explicit injection, one composition root, public surface only, per-request context |
| `docs/architecture/api-versioning.md` | Version folders, the two transports, `x-contract-version`, change rules (in place vs `v2/`), drift check with `oasdiff` (Docker image), internal vs partner, access pinning |
| `docs/architecture/background-jobs.md` | The `JobQueue` seam, **Pattern A** (outbox → relay → SQS per job type, SNS fan-out per domain event, DLQs, idempotency, Zod on both ends, workers reuse services), **Pattern B** (Temporal: workflow ID = idempotency key, workflows vs activities, Fargate workers, schedules, start after commit), and a choosing table |
| `docs/architecture/observability.md` | Logger fields, redaction, structured logging, enabling Datadog on ECS and Lambda without code changes, what to measure first |
| `docs/architecture/supply-chain.md` | The settings table, the "when an install is blocked" table, the current-exceptions table (environment-specific) |
| `docs/architecture/environments.md` | The environment enum, Zod config per process, secrets via SSM / Secrets Manager |
| `docs/local-development.md` | Services, `.localhost`, rootless Docker, the registry, running the code, embedded mode, database, e2e without sudo (Docker Playwright image or `E2E_BASE_URL`), Bruno, troubleshooting |
| `docs/playbooks/` | `add-a-route`, `add-a-domain`, `add-a-package`, `add-a-dependency` |
| `docs/adr/README.md` | The ADR format |
| Package `AGENTS.md` | contract, schemas, domain, services, db, apps/api, apps/app: each a few bullets of rules |

---

## 11. Platform notes worth knowing

- **Expo with pnpm** works with pnpm's default isolated `node_modules` and the `.ts`-extension imports from workspace packages. No hoisting is needed.
- **Expo pulls in React Native's native debugger tooling.** If the registry can't serve one of its pieces, it's safe to remove with an override for a web-only build.
- **Playwright's browser needs system libraries.** On machines without sudo, run e2e in the Playwright Docker image, or against a running app. CI uses `install --with-deps`.
- **pnpm 12 validates workspace settings** when `packageManager` pins it, so a misspelt control fails loudly. Check that it does (§13).
- **oRPC packages must share one version.** `@orpc/openapi` and `@orpc/zod` depend on `@orpc/server`.
- **Registry Curation evaluates container images by platform digest.** A tag can resolve while the actual pull is refused; test images by pulling them.

---

## 12. Regeneration order

1. Root files (§9), the `tooling/tsconfig` and `tooling/eslint-config` packages, and `pnpm-workspace.yaml` with the policy settings (§3) and an empty catalog.
2. Add catalog entries with versions chosen by the policy in §2. Take Expo versions from the SDK's `bundledNativeModules.json`.
3. Package manifests, tsconfigs and turbo tags for every package (§4), then `pnpm install`. Resolve any block with §3 and record each decision with a reason.
4. Packages in layer order: schemas → contract → domain, access → logger, flags, jobs, db, fdp, storage → services → api-client, ui → apps/api → apps/app → tooling.
5. `pnpm db:generate --custom --name=init`, then fill in the baseline SQL.
6. Local infrastructure (§8), docs (§10), CI, hooks, Renovate, CODEOWNERS.
7. Run `pnpm format`, then the checklist in §13.

---

## 13. Acceptance checklist

- [ ] `pnpm install` succeeds with every §3 setting active, and a misspelt setting makes it fail.
- [ ] `pnpm check` passes: lint, typecheck (TS 7), tests, boundaries, sherif and format.
- [ ] Importing an infra package from `apps/app`, or `process.env` outside an env module, fails `boundaries` or lint.
- [ ] `pnpm gen package` creates a package that passes typecheck, lint and test.
- [ ] `pnpm infra:up` exits 0 with every service healthy and the bucket created. pgAdmin opens connected, with no login.
- [ ] `curl http://fdp.localhost/health` and `http://s3.localhost/health` answer through Caddy.
- [ ] `pnpm db:migrate` applies the baseline, and a second run is a no-op.
- [ ] `pnpm dev`: http://app.localhost shows "Hello, MINDA", with the API health card reading `API ok · local · …`.
- [ ] `GET http://api.localhost/api/v1/system/health` returns `HealthStatus`. `GET /api/v1/session/me` without a token returns 401. `/api/v1/openapi.json` is served locally.
- [ ] `pnpm contract:openapi` writes `openapi/v1.json` and `v1.partner.json`, and `--check` passes afterwards.
- [ ] `pnpm e2e` passes all 3 tests.
- [ ] `pnpm --filter @minda/api build` produces `dist/lambda.mjs` and `dist/node.mjs`, and `node dist/node.mjs` serves `/health`.
- [ ] `pnpm --filter @minda/app build` produces a static export, which works when served with SPA fallback.
- [ ] With `APP_ENV=dev` and no Auth0 settings, the API refuses to start and lists the missing variables.
