# @minda/services

Use cases: domain rules plus infrastructure (DB, FDP, storage, jobs, flags). Routers and job handlers stay thin and call these.

- One folder per domain: `createXService(deps: Pick<ServiceDeps, ...>)`, registered in `createServices`.
- Take only the dependencies you use, and never import a concrete client or read configuration. The API's `container.ts` builds them.
- Methods take `RequestContext` first (`requestId`, `logger`, `principal`).
- Test with fakes for the picked dependencies (see `system/system.test.ts`).
