import { Router, type Request } from 'express';
import { getRepository } from '../data/index.ts';
import { requirePermission } from '../auth/middleware.ts';

function audit(req: Request, action: string) {
  void getRepository().addAudit({
    ...(req.auth ? { actorId: req.auth.user.id, actorEmail: req.auth.user.email } : {}),
    action,
    entity: 'cms',
    entityId: 'cms',
  });
}

export const contentRouter = Router();

contentRouter.patch('/cms', requirePermission('cms:write'), async (req, res, next) => {
  try {
    const cms = await getRepository().updateCms(req.body ?? {});
    audit(req, 'cms.updated');
    res.json({ cms });
  } catch (error) {
    next(error);
  }
});
