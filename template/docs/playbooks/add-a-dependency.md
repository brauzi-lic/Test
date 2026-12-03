# Add a dependency

1. **Check the catalog** in `pnpm-workspace.yaml`. If the package is already there, use `"name": "catalog:"`.
2. **Otherwise**, `pnpm add <name> --filter @minda/<package>` writes the catalog entry and the reference (`catalogMode: strict`). Prefer packages that are maintained, typed and published with provenance.
3. **If the install stops on a policy**, follow [supply chain](../architecture/supply-chain.md#when-an-install-is-blocked). For an install script, read it and record `allowBuilds` with a comment saying why.
4. **In the PR description, say what you added and why.** `pnpm-workspace.yaml` and `pnpm-lock.yaml` have CODEOWNERS, so a person approves every dependency change, including ones proposed by an AI agent.
