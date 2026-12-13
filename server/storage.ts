import { S3Client, PutObjectCommand, GetObjectCommand, HeadObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

/**
 * Object storage for 3D assets. Uses Neon Object Storage, which speaks S3 and
 * injects AWS-standard credentials into the environment, so the same client
 * works against any S3-compatible bucket by changing the env vars.
 */
const BUCKET = process.env.S3_BUCKET || 'uploads';

const endpoint = process.env.AWS_ENDPOINT_URL_S3;
const region = process.env.AWS_REGION || 'us-east-2';

let client: S3Client | null = null;

export function storageConfigured(): boolean {
  return Boolean(endpoint && process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY);
}

function getClient(): S3Client {
  if (!storageConfigured()) {
    throw new Error(
      'Object storage is not configured: set AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_ENDPOINT_URL_S3 and AWS_REGION.'
    );
  }
  if (!client) {
    client = new S3Client({
      region,
      endpoint,
      // Neon Object Storage (like most S3-compatible services) uses path-style
      // addressing and SigV4.
      forcePathStyle: true,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID as string,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY as string,
      },
    });
  }
  return client;
}

export function bucketName(): string {
  return BUCKET;
}

export async function presignUpload(input: {
  key: string;
  contentType: string;
  maxBytes: number;
  expiresIn?: number;
}): Promise<string> {
  const command = new PutObjectCommand({
    Bucket: BUCKET,
    Key: input.key,
    ContentType: input.contentType,
    ContentLength: input.maxBytes,
  });
  return getSignedUrl(getClient(), command, { expiresIn: input.expiresIn ?? 600 });
}

export async function presignDownload(key: string, expiresIn = 900): Promise<string> {
  const command = new GetObjectCommand({ Bucket: BUCKET, Key: key });
  return getSignedUrl(getClient(), command, { expiresIn });
}

export async function objectExists(key: string): Promise<{ exists: boolean; size?: number; contentType?: string }> {
  try {
    const head = await getClient().send(new HeadObjectCommand({ Bucket: BUCKET, Key: key }));
    return {
      exists: true,
      ...(head.ContentLength !== undefined ? { size: head.ContentLength } : {}),
      ...(head.ContentType ? { contentType: head.ContentType } : {}),
    };
  } catch {
    return { exists: false };
  }
}

export async function deleteObject(key: string): Promise<void> {
  await getClient().send(new DeleteObjectCommand({ Bucket: BUCKET, Key: key }));
}
