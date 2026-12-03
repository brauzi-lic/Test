// AWS Lambda behind API Gateway (HTTP API). The container is built once per cold start
// and reused by every invocation that instance serves.
import { handle } from 'hono/aws-lambda'
import { createContainer } from '../container.ts'
import { loadEnv } from '../env.ts'
import { createApp } from '../http/app.ts'

export const handler = handle(createApp(createContainer(loadEnv())))
