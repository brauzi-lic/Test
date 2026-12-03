import { GetObjectCommand, HeadBucketCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'

export interface ObjectStorageOptions {
  bucket: string
  region: string
  /** Set locally (RustFS). In AWS leave unset to use the regional S3 endpoint. */
  endpoint?: string
  /** Local S3-compatible servers need path-style URLs. */
  forcePathStyle?: boolean
  /** Local only. In AWS the task/function role supplies credentials. */
  credentials?: { accessKeyId: string; secretAccessKey: string }
}

export function createObjectStorage(options: ObjectStorageOptions) {
  const client = new S3Client({
    region: options.region,
    endpoint: options.endpoint,
    forcePathStyle: options.forcePathStyle,
    credentials: options.credentials,
    // S3-compatible servers don't all accept the SDK's default checksums.
    ...(options.endpoint
      ? ({
          requestChecksumCalculation: 'WHEN_REQUIRED',
          responseChecksumValidation: 'WHEN_REQUIRED',
        } as const)
      : {}),
  })
  const Bucket = options.bucket

  return {
    bucket: Bucket,
    client,
    /** Health check: the bucket exists and we can reach it. */
    async ping(): Promise<void> {
      await client.send(new HeadBucketCommand({ Bucket }))
    },
    async put(key: string, body: Uint8Array | string, contentType?: string): Promise<void> {
      await client.send(
        new PutObjectCommand({ Bucket, Key: key, Body: body, ContentType: contentType }),
      )
    },
    async getText(key: string): Promise<string> {
      const result = await client.send(new GetObjectCommand({ Bucket, Key: key }))
      return (await result.Body?.transformToString()) ?? ''
    },
  }
}

export type ObjectStorage = ReturnType<typeof createObjectStorage>
