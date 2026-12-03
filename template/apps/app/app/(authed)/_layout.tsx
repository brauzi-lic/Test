import { Body, Button, Card, Heading } from '@minda/ui'
import { Slot } from 'expo-router'
import { useAuth } from '../../src/auth/auth-context.ts'

/** Every route in this group requires a signed-in user. */
export default function AuthedLayout() {
  const auth = useAuth()

  switch (auth.status) {
    case 'unconfigured':
      return (
        <Card>
          <Heading>Sign-in isn't configured</Heading>
          <Body muted>
            Set EXPO_PUBLIC_AUTH0_DOMAIN, EXPO_PUBLIC_AUTH0_CLIENT_ID and EXPO_PUBLIC_AUTH0_AUDIENCE
            in apps/app/.env to enable Auth0.
          </Body>
        </Card>
      )
    case 'loading':
      return <Body muted>Checking your session…</Body>
    case 'signed-out':
      return (
        <Card>
          <Heading>Sign in to continue</Heading>
          <Button label="Sign in" onPress={() => void auth.signIn()} />
        </Card>
      )
    case 'signed-in':
      return <Slot />
  }
}
