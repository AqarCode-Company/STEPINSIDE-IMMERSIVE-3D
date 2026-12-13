import { Router, type Request } from 'express';
import { z } from 'zod';
import { getRepository } from '../data/index.ts';
import { requirePermission } from '../auth/middleware.ts';

const ModelCreateSchema = z.object({
  name: z.string().min(2).max(160),
  category: z.string().min(2).max(100),
  modelType: z.enum(['armchair', 'villa', 'floorplan', 'kiosk']),
  format: z.enum(['GLB', 'glTF', 'USDZ']),
  fileSizeKb: z.number().int().min(1).max(250000),
  polyCount: z.number().int().min(100).max(5000000),
  compressionStatus: z.enum(['DRACO_OPTIMIZED', 'KTX2_READY', 'SOURCE_RAW']),
});

function audit(req: Request, action: string, entityId?: string) {
  void getRepository().addAudit({
    ...(req.auth ? { actorId: req.auth.user.id, actorEmail: req.auth.user.email } : {}),
    action,
    entity: 'model',
    ...(entityId ? { entityId } : {}),
  });
}

export const assetsRouter = Router();

assetsRouter.get('/models', requirePermission('models:read'), async (_req, res, next) => {
  try {
    res.json({ models: await getRepository().listModels() });
  } catch (error) {
    next(error);
  }
});

assetsRouter.post('/models', requirePermission('models:write'), async (req, res, next) => {
  const parsed = ModelCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid 3D asset payload' });
    return;
  }
  try {
    const slug = parsed.data.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const model = await getRepository().createModel({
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
      status: 'REVIEW',
      updatedAt: new Date().toISOString(),
    });
    audit(req, 'model.created', model.id);
    res.status(201).json({ model });
  } catch (error) {
    next(error);
  }
});

assetsRouter.patch('/models/:id', requirePermission('models:write'), async (req, res, next) => {
  const status = z.enum(['PUBLISHED', 'REVIEW', 'DRAFT']).safeParse(req.body?.status);
  if (!status.success) {
    res.status(400).json({ error: 'Invalid model status' });
    return;
  }
  try {
    const model = await getRepository().updateModelStatus(req.params.id, status.data);
    if (!model) {
      res.status(404).json({ error: 'Model not found' });
      return;
    }
    audit(req, 'model.updated', model.id);
    res.json({ model });
  } catch (error) {
    next(error);
  }
});
