# Add a route

Example: `GET /v1/system/version`, signed-in users only.

1. **Schema.** If the shape is new, add it to `packages/schemas/src/<domain>/` and export it from `src/index.ts`.
2. **Contract** (`packages/contract/src/v1/<domain>.ts`):
   ```ts
   version: base
     .route({ method: 'GET', path: '/system/version', tags: ['system'], summary: 'Build info' })
     .output(VersionInfo),
   ```
   Access defaults to `user`. Add `.meta({ access: 'public' })` only if the route really is public, and `visibility: 'partner'` only if other teams should get it in their clients.
3. **Pinned access list.** Add the route to the expected map in `packages/contract/src/contract.test.ts`.
4. **Service** (`packages/services/src/<domain>/`): the use case. It takes `RequestContext` first and only the dependencies it needs.
5. **Handler** (`apps/api/src/orpc/routes/v1/<domain>.ts`):
   ```ts
   version: os.v1.system.version.handler(({ context }) =>
     context.services.system.version(requestContext(context)),
   ),
   ```
   Until this exists, `os.router` in `router.ts` fails to typecheck.
6. **Tests:** service logic in `packages/services`, and access and wiring in `apps/api/src/orpc/router.test.ts` using `createRouterClient`.
7. **Client:** nothing to do. `api.v1.system.version.queryOptions()` is already typed in the app.
8. **Spec:** `pnpm contract:openapi`, then commit the updated `openapi/v1.json`. Add a Bruno request under `tooling/bruno/minda-api/<domain>/`.

Breaking an existing route instead? See [API versioning](../architecture/api-versioning.md).
