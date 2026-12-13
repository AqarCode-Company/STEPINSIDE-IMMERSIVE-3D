import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { getRepository } from '../data/index.ts';
import { requirePermission } from '../auth/middleware.ts';
import { bucketName, presignDownload, storageConfigured } from '../storage.ts';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';

/**
 * Operational endpoints: a health probe that actually touches its dependencies,
 * and a backup that writes a full JSON snapshot of the business tables into
 * object storage. Both are cheap enough to run on a schedule.
 */
export const opsRouter = Router();

let s3: S3Client | null = null;
function storageClient(): S3Client {
  if (!s3) {
    s3 = new S3Client({
      region: process.env.AWS_REGION || 'us-east-2',
      endpoint: process.env.AWS_ENDPOINT_URL_S3,
      forcePathStyle: true,
      credentials: {
        accessKeyId: process.env.AWS_ACCESS_KEY_ID as string,
        secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY as string,
      },
    });
  }
  return s3;
}

opsRouter.get('/health', async (_req, res) => {
  const checks: Record<string, 'ok' | 'error' | 'unconfigured'> = {
    database: 'unconfigured',
    storage: storageConfigured() ? 'ok' : 'unconfigured',
  };
  let healthy = true;
  try {
    await getRepository().countUsers();
    checks.database = 'ok';
  } catch {
    checks.database = 'error';
    healthy = false;
  }
  res.status(healthy ? 200 : 503).json({
    status: healthy ? 'ok' : 'degraded',
    checks,
    persistence: getRepository().kind,
    time: new Date().toISOString(),
  });
});

interface BackupPayload {
  createdAt: string;
  persistence: string;
  tables: Record<string, unknown[]>;
}

async function buildBackup(): Promise<BackupPayload> {
  const repo = getRepository();
  const tables: Record<string, unknown[]> = {
    users: (await repo.listUsers()).map((user) => ({ ...user, passwordHash: '[redacted]' })),
    leads: await repo.listLeads(),
    projects: await repo.listProjects(),
    quotations: await repo.listQuotations(),
    models: await repo.listModels(),
    audit: await repo.listAudit(1000),
  };
  return { createdAt: new Date().toISOString(), persistence: repo.kind, tables };
}

async function runBackup(): Promise<{ key: string; bytes: number; counts: Record<string, number>; url?: string }> {
  const payload = await buildBackup();
  const body = JSON.stringify(payload, null, 2);
  const key = `backups/${payload.createdAt.slice(0, 10)}/stepinside-${randomUUID()}.json`;
  if (!storageConfigured()) throw new Error('Object storage is not configured, so the backup has nowhere to go.');

  await storageClient().send(
    new PutObjectCommand({
      Bucket: bucketName(),
      Key: key,
      Body: body,
      ContentType: 'application/json',
    })
  );
  const counts = Object.fromEntries(
    Object.entries(payload.tables).map(([name, rows]) => [name, rows.length])
  );
  return { key, bytes: Buffer.byteLength(body), counts, url: await presignDownload(key, 3600) };
}

/** Manual backup from the console (owner only). */
opsRouter.post('/admin/backup', requirePermission('audit:read'), async (_req, res, next) => {
  try {
    res.status(201).json(await runBackup());
  } catch (error) {
    next(error);
  }
});

/**
 * Scheduled backup. Vercel Cron sends `Authorization: Bearer $CRON_SECRET`;
 * without CRON_SECRET configured the route refuses, so it can never be an open
 * endpoint.
 */
opsRouter.get('/cron/backup', async (req, res, next) => {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    res.status(503).json({ error: 'Backups are not configured on this deployment.' });
    return;
  }
  if (req.headers.authorization !== `Bearer ${secret}`) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  try {
    res.status(201).json(await runBackup());
  } catch (error) {
    next(error);
  }
});
