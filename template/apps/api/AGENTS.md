# @minda/api

oRPC API on Hono. One app, two runtimes: `src/entry/lambda.ts` (Lambda) and `src/entry/node.ts` (ECS, local).

- `src/env.ts`: all configuration, Zod-validated at start.
- `src/container.ts`: the composition root, where concrete clients are chosen and services built.
- `src/orpc/base.ts`: the middleware chain (call logging, default-deny access guard). Build handlers from `os`.
- `src/orpc/routes/<version>/<domain>.ts`: thin handlers that call services.
- `src/http/app.ts`: Hono, with `/rpc/*` (oRPC), `/api/*` (REST/OpenAPI), `/health` and `/ready`.
- `pnpm dev` runs the TypeScript directly with Node 24. `pnpm build` bundles `dist/lambda.mjs` and `dist/node.mjs` (tsdown), and `Dockerfile` wraps the ECS bundle.
