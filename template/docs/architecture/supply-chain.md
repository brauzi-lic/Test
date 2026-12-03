# Supply chain

All dependency policy lives in `pnpm-workspace.yaml`. Because `packageManager` pins pnpm, a misspelt setting fails the install instead of silently switching a control off.

| Setting                                 | Effect                                                                                   |
| --------------------------------------- | ---------------------------------------------------------------------------------------- |
| `minimumReleaseAge: 14400`              | No version younger than 10 days, transitive dependencies included                        |
| `minimumReleaseAgeExclude`              | Exact `name@version` exceptions, each with a reason and a removal date                   |
| `minimumReleaseAgeExcludePrune: true`   | Exceptions the lockfile no longer uses are dropped automatically                         |
| `strictDepBuilds: true` + `allowBuilds` | No dependency install scripts run, and an unreviewed one fails the install               |
| `trustPolicy: no-downgrade`             | Refuses a release that lost the provenance earlier releases had (stolen-token publishes) |
| `blockExoticSubdeps: true`              | Transitive dependencies can't come from git repos or tarball URLs, only the registry     |
| `catalogMode: strict`                   | Dependency versions live in the catalog, one per package                                 |

JFrog Curation is a second, independent gate. It refuses known-vulnerable versions with a 403 and states the CVE and the fixed version in the response.

## When an install is blocked

| Error                                                        | Meaning                                           | Do                                                                                                                      |
| ------------------------------------------------------------ | ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `ERR_PNPM_MINIMUM_RELEASE_AGE_VIOLATION` / no mature version | The version is younger than 10 days               | Wait, or pin an older version. A security fix may get a time-boxed `minimumReleaseAgeExclude` entry.                    |
| `High-risk trust downgrade`                                  | The release lacks provenance its predecessors had | Pin the last version with provenance (as for lefthook 2.2.2). Never add an exclusion without finding out why.           |
| `ERR_PNPM_IGNORED_BUILDS`                                    | A new dependency has an install script            | Read the script. Add `name: false` (most are banners or optional binary copies) or `true` with the reason as a comment. |
| HTTP 403 from JFrog                                          | Curation blocked a vulnerable version             | Read the message (CVE plus fixed version) and move to the fixed version, with an override if it's transitive.           |
| HTTP 400 from JFrog                                          | A JFrog storage fault on that tarball             | Not fixable here. Tell the JFrog admins; remove the package with an override only if it's unused.                       |

## Current exceptions

| Entry                                      | Why                                                             | Remove after                                |
| ------------------------------------------ | --------------------------------------------------------------- | ------------------------------------------- |
| `node-forge@1.4.4`                         | Curation blocks 1.4.1–1.4.3; 1.4.4 is the fix (via @expo/cli)   | 2026-12-03                                  |
| `@orpc/*@1.16.6`                           | Curation blocks `@orpc/server` ≤ 1.16.2; 1.16.6 is the fix      | 2026-12-05                                  |
| override `fb-dotslash: -`                  | JFrog 400 on every version; only the native RN debugger uses it | when JFrog serves it, or before native work |
| override `@esbuild-kit/core-utils>esbuild` | drizzle-kit pins esbuild 0.18 (GHSA-67mh-4wv8-2f99)             | drizzle-kit 1.0                             |
| `lefthook ~2.2.1`                          | 2.2.2 was published without provenance                          | a later release with provenance             |

## Also in place

- Third-party GitHub Actions are pinned to commit SHAs, and Renovate updates them.
- Renovate waits the same 10 days (`minimumReleaseAge`, `internalChecksFilter: strict`).
- CI installs with `--frozen-lockfile`, so pnpm re-verifies the lockfile against these policies.
- CODEOWNERS on `pnpm-workspace.yaml` and `pnpm-lock.yaml`.
