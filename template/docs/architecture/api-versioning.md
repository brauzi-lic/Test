# API versioning

## Shape

```text
packages/contract/src/
  base.ts          shared meta defaults + error types
  v1/              one folder per major version
    index.ts       base.prefix('/v1').router({ system, session, ... })
    system.ts      one file per domain
```

- Every route path starts with its version (`/v1/system/health`). A contract test enforces it.
- The API serves each route twice from one implementation: `POST /rpc/v1/system/health` (oRPC, for our own clients) and `GET /api/v1/system/health` (REST/OpenAPI, for everyone else).
- `CONTRACT_VERSION` (semver) goes out in the `x-contract-version` header on every response. The app compares it with the version it was built against.

## Changing the API

| Change                                                          | How                                                                                                                                           |
| --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| Add a route, or an optional field to an output                  | Edit `v1` in place. Non-breaking.                                                                                                             |
| Add a required input, remove or rename anything, tighten a type | Breaking. Create `v2/` beside `v1/`. Copy only the changed routes and point the rest at the same handlers. Bump the `CONTRACT_VERSION` major. |
| Retire `v1`                                                     | Mark its routes `deprecated: true` in `.route()`, give consumers a date, then delete the folder.                                              |

The drift check is what tells these apart. `pnpm contract:openapi` writes `packages/contract/openapi/<version>.json`, which is committed. CI runs `oasdiff breaking` against the last released copy and fails on a breaking change that wasn't made as a new version. `oasdiff` runs from its Docker image; the npm package with that name is a security placeholder, not the tool.

## Internal and partner routes

All routes are **internal** by default (`meta.visibility: 'internal'`): MINDA's own apps, Bruno, tests. To offer a route to another team or organisation, set `visibility: 'partner'`. It then appears in `<version>.partner.json`, which `tooling/clients/generate.sh` turns into C#, Python or Java clients. That keeps the published surface deliberate and small, while internal routes stay free to change at the pace of the app.

## Access

`meta.access` is `user` unless a route says `public` or `service`. The API enforces it in one middleware (`apps/api/src/orpc/base.ts`). The pinned access list in `contract.test.ts` makes any loosening show up in review.
