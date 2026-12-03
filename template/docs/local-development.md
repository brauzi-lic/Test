# Local development

Developer machines are assumed to be Ubuntu without sudo. Nothing below needs root.

## Services

`pnpm infra:up` starts these (docker compose) and waits until they're healthy:

| Service     | URL                                                                             | Notes                                                                                                                              |
| ----------- | ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Postgres 17 | `localhost:5432`                                                                | `minda` / `minda`, database `minda`. Hardened image; PostGIS waits for an image Curation allows.                                   |
| pgAdmin     | http://pgadmin.localhost                                                        | Opens already connected. The server is pre-registered (`docker/pgadmin/servers.json`) and the password file is written at startup. |
| S3 (RustFS) | API `localhost:9000` / http://s3.localhost, console http://s3-console.localhost | `minda` / `minda-local-secret`. `s3-init` creates the `minda-local` bucket.                                                        |
| FDP mock    | `localhost:4010` / http://fdp.localhost                                         | `tooling/fdp-mock/server.ts`. Add a handler per FDP route as the contract lands.                                                   |
| Caddy       | port 80                                                                         | Routes `*.localhost` to the services above, and to `pnpm dev` on the host (app `:8081`, API `:3000`)                               |

`pnpm infra:down` stops them; `pnpm infra:reset` also deletes their data.

### Why `.localhost`

Browsers, curl and systemd-resolved resolve any `*.localhost` name to 127.0.0.1, so there's no hosts file to edit and no sudo. It's plain HTTP, so there's no local CA to trust either.

### Rootless Docker

Rootless Docker can't bind port 80. Set `PROXY_PORT=8080` in `.env`. URLs then become `http://app.localhost:8080` and so on, and you need to update `EXPO_PUBLIC_API_URL` and `CORS_ORIGINS` to match.

### Images and JFrog

Images are pulled through JFrog (`DOCKER_HUB_MIRROR`). Curation may refuse an image tag with a known CVE; the `docker pull` error is a 403. Move to a tag it allows, or ask for one to be approved. The S3 stand-in is RustFS, because MinIO's community images are no longer on Docker Hub. Any S3-compatible server can replace it, because the app only needs an endpoint.

## Running the code

`pnpm dev` runs, through Turborepo:

- **API:** `node --watch src/entry/node.ts`. Node 24 runs the TypeScript directly; there's no build or transpile step in development. It reads the root `.env`.
- **App:** `expo start --web` on :8081. It reads `apps/app/.env`.

Open http://app.localhost. The home page shows the API's health. `/profile` is the example protected route, and without Auth0 settings it explains that sign-in isn't configured.

**Embedded mode:** open http://app.localhost/?mode=embedded, or load the app in an iframe or a React Native WebView, and the header and navigation are hidden. The mode is kept for the rest of the browser tab's session.

## Database

- `pnpm db:migrate` applies `packages/db/drizzle/*.sql`.
- `pnpm db:generate` writes a new migration from changes to `packages/db/src/schema/`. Review the SQL before committing it.
- `pnpm --filter @minda/db db:studio` opens Drizzle Studio. pgAdmin works too.

## End-to-end tests

`pnpm e2e` builds the web app and runs Playwright against it. The browser needs system libraries that a machine without sudo may lack (`libnspr4` and similar). Two options:

- **In Docker** (no sudo):
  ```sh
  docker run --rm --network host -v "$PWD:/work" -w /work/tooling/e2e \
    jfrog.lic.co.nz/docker-remote-microsoft/playwright:v1.65.1-noble \
    npx playwright test
  ```
  Build the app first (`pnpm --filter @minda/app build`), and serve it with `node tooling/e2e/serve-spa.ts apps/app/dist 8082`, or set `E2E_BASE_URL`.
- **Against a running app:** `E2E_BASE_URL=http://app.localhost pnpm e2e`.

CI runners have sudo, so CI uses `playwright install --with-deps chromium`.

## API requests

`tooling/bruno/minda-api` is a [Bruno](https://www.usebruno.com/) collection (plain text, versioned with the code). Open it in Bruno, or run `bru run --env local` from that folder. Put an Auth0 access token in the `accessToken` secret to call protected routes.

## Troubleshooting

- **`pnpm install` fails with a JFrog 403 or 400, a trust downgrade, or ignored builds:** see [supply chain](architecture/supply-chain.md#when-an-install-is-blocked).
- **The API exits at start with "Invalid configuration":** the message lists each missing or malformed variable. Compare `.env` with `.env.example`.
- **The app shows "The API is unreachable":** check `pnpm dev` is running, and that `EXPO_PUBLIC_API_URL` and `CORS_ORIGINS` agree on hosts and ports.
