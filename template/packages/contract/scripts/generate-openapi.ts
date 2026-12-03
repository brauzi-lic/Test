// Writes one OpenAPI document per API version into openapi/:
//   <version>.json          every route (MINDA's own apps, Bruno, drift checks)
//   <version>.partner.json  routes marked visibility: 'partner' (other teams' clients)
// With --check, fails instead if the committed files are out of date.
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { OpenAPIGenerator } from '@orpc/openapi'
import { ZodToJsonSchemaConverter } from '@orpc/zod/zod4'
import { contract, CONTRACT_VERSION } from '../src/index.ts'
import type { RouteMeta } from '../src/index.ts'

const check = process.argv.includes('--check')
const outDir = new URL('../openapi/', import.meta.url)
const generator = new OpenAPIGenerator({ schemaConverters: [new ZodToJsonSchemaConverter()] })

let stale = false
await mkdir(outDir, { recursive: true })

for (const [version, router] of Object.entries(contract)) {
  for (const audience of ['all', 'partner'] as const) {
    const spec = await generator.generate(router, {
      info: { title: `MINDA API ${version}`, version: CONTRACT_VERSION },
      servers: [{ url: '/api' }],
      filter: ({ contract: procedure }) =>
        audience === 'all' || (procedure['~orpc'].meta as RouteMeta).visibility === 'partner',
    })
    const file = new URL(audience === 'all' ? `${version}.json` : `${version}.partner.json`, outDir)
    const next = JSON.stringify(spec, null, 2) + '\n'
    if (check) {
      const current = await readFile(file, 'utf8').catch(() => '')
      if (current !== next) {
        console.error(`${file.pathname} is out of date. Run: pnpm contract:openapi`)
        stale = true
      }
    } else {
      await writeFile(file, next)
      console.log(`wrote ${file.pathname}`)
    }
  }
}

if (stale) process.exit(1)
