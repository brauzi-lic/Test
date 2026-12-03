# @minda/schemas

Zod schemas and branded types shared by every layer and by the app. Lowest layer: imports nothing internal.

- `shared/`: ids (UUIDv7), dates (`PlainDate` vs `Instant`), environments, env parsing.
- One folder per domain for its schemas. Export from `src/index.ts`.
- A schema is both the runtime validator and the type (`export const X = z.object(...)`, `export type X = z.infer<typeof X>`).
- Changing a schema here is how a change reaches the API and the app at once. Run `pnpm typecheck` to see the impact.
