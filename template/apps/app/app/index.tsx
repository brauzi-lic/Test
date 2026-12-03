import { Body, Card, Heading } from '@minda/ui'
import { useQuery } from '@tanstack/react-query'
import { useApi } from '../src/api/ApiProvider.tsx'

export default function Home() {
  const api = useApi()
  const health = useQuery(api.v1.system.health.queryOptions())
  const flags = useQuery(api.v1.system.flags.queryOptions())

  return (
    <>
      <Heading>Hello, MINDA</Heading>
      <Body muted>This is the starting point for the rebuilt MINDA app.</Body>

      {flags.data?.['example-banner'] === true && (
        <Card>
          <Body>The example-banner flag is on.</Body>
        </Card>
      )}

      <Card>
        <Body>
          {health.isPending
            ? 'Checking the API…'
            : health.isError
              ? 'The API is unreachable. Is `pnpm dev` running?'
              : `API ${health.data.status} · ${health.data.environment} · ${health.data.version}`}
        </Body>
      </Card>
    </>
  )
}
