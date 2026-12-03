# Add a package

```sh
pnpm gen package
```

This asks for a name, a layer and a one-line description, then writes `packages/<name>/` with `package.json`, `tsconfig.json`, `turbo.json` (boundary tag), `AGENTS.md`, and a source file with a passing test. Run `pnpm install` afterwards to link it.

Before creating one, check whether a domain folder in an existing package would do. New packages are for a new layer concern (a new external system adapter, say) or a domain big enough to stand alone.
