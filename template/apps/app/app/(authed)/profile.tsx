import { Body, Button, Card, Heading } from '@minda/ui'
import { useQuery } from '@tanstack/react-query'
import { useApi } from '../../src/api/ApiProvider.tsx'
import { useAuth } from '../../src/auth/auth-context.ts'

export default function Profile() {
  const api = useApi()
  const auth = useAuth()
  const me = useQuery(api.v1.session.me.queryOptions())

  return (
    <>
      <Heading>Profile</Heading>
      <Card>
        <Body>
          {me.isPending
            ? 'Loading…'
            : me.isError
              ? `Couldn't load your session: ${me.error.message}`
              : `Signed in as ${me.data.subject}`}
        </Body>
      </Card>
      {auth.status === 'signed-in' && <Button label="Sign out" onPress={auth.signOut} />}
    </>
  )
}
