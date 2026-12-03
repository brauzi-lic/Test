import { Body, Heading } from '@minda/ui'
import { Link } from 'expo-router'

export default function NotFound() {
  return (
    <>
      <Heading>Page not found</Heading>
      <Body>
        <Link href="/">Back to the home page</Link>
      </Body>
    </>
  )
}
