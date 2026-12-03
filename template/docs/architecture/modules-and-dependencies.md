# Modules and dependencies

The repo splits code **by layer first, then by domain**. The layer decides what code may depend on, and the domain decides who owns it.

## Layers

| Tag              | Packages                              | May depend on                               |
| ---------------- | ------------------------------------- | ------------------------------------------- |
| `layer:schemas`  | schemas                               | nothing internal                            |
| `layer:contract` | contract                              | schemas                                     |
| `layer:domain`   | domain, access                        | schemas                                     |
| `layer:infra`    | db, fdp, storage, flags, jobs, logger | schemas, other infra                        |
| `layer:services` | services                              | schemas, domain, infra                      |
| `layer:client`   | api-client, ui                        | schemas, contract, client                   |
| `app:server`     | apps/api                              | anything except client code                 |
| `app:client`     | apps/app                              | anything except services, infra and the API |

Each package's `turbo.json` declares its tag, and the root `turbo.json` holds the rules. `pnpm boundaries` (in CI and pre-push) fails when:

- a package imports something its layer may not, or
- a package imports something it doesn't declare in `package.json`.

The app therefore can't import server code, and domain rules can't open a database connection.

## Domains

Within each layer, a domain is a folder: `packages/schemas/src/<domain>/`, `packages/contract/src/v1/<domain>.ts`, `packages/services/src/<domain>/`, `apps/api/src/orpc/routes/v1/<domain>.ts`, and so on. One team can own a domain across all layers with a handful of CODEOWNERS patterns (`.github/CODEOWNERS`).

The drift check adds a second ownership signal, based on contract impact rather than files. When a PR changes the OpenAPI spec of a domain another team consumes, that team reviews it.

When a domain outgrows its folders, promote it to its own packages (`packages/land-and-feed-services`, ...) with the same tags. The imports stay the same shape.

## Wiring code together

The repo will hold a lot of application code that depends on other application code. Three rules keep that manageable:

1. **Explicit dependencies, injected.** A service is a factory taking only what it uses:
   ```ts
   export function createSystemService(deps: Pick<ServiceDeps, 'db' | 'fdp' | 'storage'>) { ... }
   ```
   Services never import a concrete client or read configuration. Tests pass fakes, and a worker reuses the same services with its own wiring.
2. **One composition root per process.** `apps/api/src/container.ts` is the only place that decides which implementation backs each dependency (inline or SQS jobs, static or AppConfig flags). It runs once per Lambda cold start or ECS task start.
3. **Public surface only.** Packages are imported through their `exports`. Subpath exports name domains (`@minda/services/system`), and lint rejects deep imports into `src/`.

There's no DI container library. Plain factories and TypeScript give the same guarantees, they're easy to follow, and a missing dependency is a compile error.

## Per-request context

The HTTP layer builds a `RequestContext` (`requestId`, a child `logger`, the verified `principal`) for each call. Services take it as their first argument, so logs, audit and authorisation decisions all see the same caller.
