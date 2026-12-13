import { Router } from 'express';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { requirePermission } from '../auth/middleware.ts';
import { getRepository } from '../data/index.ts';
import { bucketName, objectExists, presignDownload, presignUpload, storageConfigured } from '../storage.ts';

const ALLOWED_TYPES = new Set([
  'model/gltf-binary',
  'model/gltf+json',
  'application/octet-stream',
  'model/vnd.usdz+zip',
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/ktx2',
  'application/zip',
]);

const MAX_BYTES = 200 * 1024 * 1024;

const PresignSchema = z.object({
  filename: z.string().min(1).max(200),
  contentType: z.string().min(3).max(120),
  sizeBytes: z.number().int().min(1).max(MAX_BYTES),
});

const CompleteSchema = z.object({
  key: z.string().min(3).max(400),
  name: z.string().min(2).max(160),
  category: z.string().min(2).max(100),
  modelType: z.enum(['armchair', 'villa', 'floorplan', 'kiosk']),
  format: z.enum(['GLB', 'glTF', 'USDZ']),
  polyCount: z.number().int().min(100).max(5000000),
  compressionStatus: z.enum(['DRACO_OPTIMIZED', 'KTX2_READY', 'SOURCE_RAW']).default('DRACO_OPTIMIZED'),
});

function safeExtension(filename: string): string {
  const match = /\.([a-zA-Z0-9]{1,8})$/.exec(filename);
  return match ? match[1].toLowerCase() : 'bin';
}

export const uploadsRouter = Router();

uploadsRouter.get('/uploads/status', requirePermission('models:read'), (_req, res) => {
  res.json({ configured: storageConfigured(), bucket: storageConfigured() ? bucketName() : null, maxBytes: MAX_BYTES });
});

/**
 * Step 1: the console asks for a presigned PUT URL. The browser uploads the
 * binary straight to object storage; it never passes through the API.
 */
uploadsRouter.post('/uploads/presign', requirePermission('models:write'), async (req, res, next) => {
  const parsed = PresignSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Provide a filename, a content type and a size under 200 MB.' });
    return;
  }
  if (!ALLOWED_TYPES.has(parsed.data.contentType)) {
    res.status(415).json({ error: `Unsupported file type: ${parsed.data.contentType}` });
    return;
  }
  if (!storageConfigured()) {
    res.status(503).json({ error: 'Object storage is not configured on this deployment.' });
    return;
  }
  try {
    const extension = safeExtension(parsed.data.filename);
    const key = `assets/${new Date().toISOString().slice(0, 10)}/${randomUUID()}.${extension}`;
    const uploadUrl = await presignUpload({
      key,
      contentType: parsed.data.contentType,
      maxBytes: parsed.data.sizeBytes,
    });
    res.status(201).json({ uploadUrl, key, expiresInSeconds: 600, bucket: bucketName() });
  } catch (error) {
    next(error);
  }
});

/**
 * Step 2: after the browser finishes the PUT, the console registers the asset.
 * The object is verified to exist before any row is written.
 */
uploadsRouter.post('/uploads/complete', requirePermission('models:write'), async (req, res, next) => {
  const parsed = CompleteSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid asset details.' });
    return;
  }
  try {
    const head = await objectExists(parsed.data.key);
    if (!head.exists) {
      res.status(404).json({ error: 'No uploaded object was found for that key.' });
      return;
    }
    const slugBase = parsed.data.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const model = await getRepository().createModel({
      id: `mdl-${Date.now()}`,
      name: parsed.data.name,
      slug: `${slugBase}-${Date.now().toString().slice(-4)}`,
      category: parsed.data.category,
      modelType: parsed.data.modelType,
      format: parsed.data.format,
      fileSizeKb: Math.max(1, Math.round((head.size ?? 0) / 1024)),
      polyCount: parsed.data.polyCount,
      compressionStatus: parsed.data.compressionStatus,
      version: '1.0.0',
      status: 'REVIEW',
      updatedAt: new Date().toISOString(),
      objectKey: parsed.data.key,
    });
    await getRepository().addAudit({
      ...(req.auth ? { actorId: req.auth.user.id, actorEmail: req.auth.user.email } : {}),
      action: 'asset.uploaded',
      entity: 'model',
      entityId: model.id,
    });
    res.status(201).json({ model });
  } catch (error) {
    next(error);
  }
});

/** Short-lived download link for a stored binary. */
uploadsRouter.get('/uploads/link', requirePermission('models:read'), async (req, res, next) => {
  const key = typeof req.query.key === 'string' ? req.query.key : '';
  if (!key.startsWith('assets/')) {
    res.status(400).json({ error: 'Provide an asset key.' });
    return;
  }
  try {
    res.json({ url: await presignDownload(key), expiresInSeconds: 900 });
  } catch (error) {
    next(error);
  }
});
