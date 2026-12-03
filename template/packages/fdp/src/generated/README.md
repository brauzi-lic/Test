# Generated FDP client

Empty until the FDPs publish their OpenAPI contract. Then:

1. Commit the FDP spec version MINDA builds against as `../../openapi/fdp-<version>.json`.
2. Generate the client and Zod schemas here from that file (one script in `package.json`).
3. On each new FDP spec, CI regenerates and runs `oasdiff breaking` against the pinned one.

Generated files are not edited by hand.
