import { Router, type Request } from 'express';
import { z } from 'zod';
import { readStore, writeStore, type StoreSchema } from '../store.ts';
import { requirePermission } from '../auth/middleware.ts';
import { recordAudit } from '../auth/service.ts';

const ModelCreateSchema = z.object({
  name: z.string().min(2).max(160),
  category: z.string().min(2).max(100),
  modelType: z.enum(['armchair', 'villa', 'floorplan', 'kiosk']),
  format: z.enum(['GLB', 'glTF', 'USDZ']),
  fileSizeKb: z.number().int().min(1).max(250000),
  polyCount: z.number().int().min(100).max(5000000),
  compressionStatus: z.enum(['DRACO_OPTIMIZED', 'KTX2_READY', 'SOURCE_RAW']),
});

function audit(db: StoreSchema, req: Request, action: string, entityId?: string) {
  recordAudit(db, {
    ...(req.auth ? { actorId: req.auth.user.id, actorEmail: req.auth.user.email } : {}),
    action,
    entity: 'model',
    ...(entityId ? { entityId } : {}),
  });
}

export const assetsRouter = Router();

assetsRouter.get('/models', requirePermission('models:read'), (_req, res) => {
  const db = readStore();
  res.json({ models: db.models });
});

assetsRouter.post('/models', requirePermission('models:write'), (req, res) => {
  const parsed = ModelCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid 3D asset payload' });
    return;
  }
  const db = readStore();
  const slug = parsed.data.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  const model = {
    id: `mdl-${Date.now()}`,
    name: parsed.data.name,
    slug: `${slug}-${Date.now().toString().slice(-4)}`,
    category: parsed.data.category,
    modelType: parsed.data.modelType,
    format: parsed.data.format,
    fileSizeKb: parsed.data.fileSizeKb,
    polyCount: parsed.data.polyCount,
    compressionStatus: parsed.data.compressionStatus,
    version: '1.0.0',
    status: 'REVIEW' as const,
    updatedAt: new Date().toISOString(),
  };
  db.models.unshift(model);
  audit(db, req, 'model.created', model.id);
  writeStore(db);
  res.status(201).json({ model });
});

assetsRouter.patch('/models/:id', requirePermission('models:write'), (req, res) => {
  const status = z.enum(['PUBLISHED', 'REVIEW', 'DRAFT']).safeParse(req.body?.status);
  if (!status.success) {
    res.status(400).json({ error: 'Invalid model status' });
    return;
  }
  const db = readStore();
  const model = db.models.find((m) => m.id === req.params.id);
  if (!model) {
    res.status(404).json({ error: 'Model not found' });
    return;
  }
  model.status = status.data;
  model.updatedAt = new Date().toISOString();
  audit(db, req, 'model.updated', model.id);
  writeStore(db);
  res.json({ model });
});
