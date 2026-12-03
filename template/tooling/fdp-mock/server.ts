// Local stand-in for the FDP API. Zero dependencies (Node 24 runs this file directly),
// so docker compose runs it in a plain Node image. Add a handler per FDP route as the
// FDP contract lands; anything unmocked answers 501 so it is obvious in logs.
import { createServer } from 'node:http'
import type { IncomingMessage, ServerResponse } from 'node:http'

type Handler = (req: IncomingMessage, res: ServerResponse) => void

const port = Number(process.env.PORT ?? 4010)

function json(res: ServerResponse, status: number, body: unknown) {
  res.writeHead(status, { 'content-type': 'application/json' })
  res.end(JSON.stringify(body))
}

const routes: Record<string, Handler> = {
  'GET /health': (_req, res) => json(res, 200, { status: 'ok', service: 'fdp-mock' }),
}

createServer((req, res) => {
  const { pathname } = new URL(req.url ?? '/', 'http://localhost')
  const key = `${req.method} ${pathname}`
  const handler = routes[key]
  if (handler) return handler(req, res)
  console.log(`unmocked FDP call: ${key}`)
  json(res, 501, { code: 'NOT_MOCKED', message: `fdp-mock has no handler for ${key}` })
}).listen(port, () => console.log(`fdp-mock listening on :${port}`))
