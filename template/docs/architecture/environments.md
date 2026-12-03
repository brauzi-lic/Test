# Environments

`AppEnvironment` in `@minda/schemas` is the single list:

| Value   | Where              | Notes                                           |
| ------- | ------------------ | ----------------------------------------------- |
| `local` | developer machines | docker compose for dependencies; Auth0 optional |
| `dev`   | shared development | first deployed environment                      |
| `test`  | testing            |                                                 |
| `accp`  | acceptance         | production-like data handling                   |
| `prod`  | production         | `EXPOSE_OPENAPI` off; Auth0 required            |

Rename or add a value there and the compiler shows every place that switches on it.

Configuration for each process is one Zod schema (`apps/api/src/env.ts`, `apps/app/src/config.ts`), parsed at startup. A missing or malformed value fails the start with every problem listed. Outside `local`, the API refuses to start without Auth0.

Deployed values come from SSM Parameter Store / Secrets Manager through the infrastructure (still to be written). Nothing secret is committed. The `.env.example` files are for `local` only.
