# @minda/contract

The API contract: every route's path, input, output, errors and access level. The API implements it, the app's client is typed from it, and OpenAPI (and other teams' clients) is generated from it.

- Build every route from `base` (`src/base.ts`) so it inherits `access: 'user'` and the shared errors.
- Every route declares `.output()`; `contract.test.ts` fails otherwise.
- Changing a route's access means updating the pinned map in `contract.test.ts`.
- Breaking changes go in a new version folder (`src/v2/`); see `docs/architecture/api-versioning.md`.
- After a change: `pnpm contract:openapi` and commit `openapi/`.
- Depends only on `@minda/schemas` and `@orpc/contract`, never on server code.
