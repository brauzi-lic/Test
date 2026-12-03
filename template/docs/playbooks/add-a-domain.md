# Add a domain

Example: `land-and-feed`. A domain is a folder in each layer it touches, never a new top-level app.

| Layer    | Create                                                                                                                              |
| -------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| schemas  | `packages/schemas/src/land-and-feed/*.ts`, exported from `src/index.ts`                                                             |
| domain   | `packages/domain/src/land-and-feed/index.ts`, plus `"./land-and-feed"` in `package.json` exports                                    |
| db       | `packages/db/src/schema/land-and-feed/*.ts`, re-exported from `schema/index.ts`, then `pnpm db:generate`                            |
| services | `packages/services/src/land-and-feed/index.ts` (`createLandAndFeedService(deps)`), added to `createServices`, plus a subpath export |
| contract | `packages/contract/src/v1/land-and-feed.ts`, added to `v1/index.ts`                                                                 |
| api      | `apps/api/src/orpc/routes/v1/land-and-feed.ts`, added to `router.ts`                                                                |
| app      | `apps/app/app/(land-and-feed)/...` screens, with domain components in `apps/app/src/land-and-feed/`                                 |

Then add the domain's CODEOWNERS lines (examples in `.github/CODEOWNERS`) and a short `AGENTS.md` in the services folder, covering the domain's vocabulary and rules.

Data held in an FDP is reached only through `@minda/fdp`, never by the app directly.
