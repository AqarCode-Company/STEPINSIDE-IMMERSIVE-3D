import { Router, type Request } from 'express';
import { readStore, writeStore, type StoreSchema } from '../store.ts';
import { requirePermission } from '../auth/middleware.ts';
import { recordAudit } from '../auth/service.ts';

function audit(db: StoreSchema, req: Request, action: string) {
  recordAudit(db, {
    ...(req.auth ? { actorId: req.auth.user.id, actorEmail: req.auth.user.email } : {}),
    action,
    entity: 'cms',
    entityId: 'cms',
  });
}

export const contentRouter = Router();

contentRouter.patch('/cms', requirePermission('cms:write'), (req, res) => {
  const db = readStore();
  const body = req.body as Partial<StoreSchema['cms']>;
  if (typeof body.announcementVisible === 'boolean') {
    db.cms.announcementVisible = body.announcementVisible;
  }
  if (body.announcementText?.en && body.announcementText?.ar) {
    db.cms.announcementText = body.announcementText;
  }
  if (body.heroHeadline?.en && body.heroHeadline?.ar) {
    db.cms.heroHeadline = body.heroHeadline;
  }
  if (body.heroSubheadline?.en && body.heroSubheadline?.ar) {
    db.cms.heroSubheadline = body.heroSubheadline;
  }
  audit(db, req, 'cms.updated');
  writeStore(db);
  res.json({ cms: db.cms });
});
