import { Router } from 'express';
import { getRepository } from '../data/index.ts';
import { requirePermission } from '../auth/middleware.ts';

export const analyticsRouter = Router();

analyticsRouter.get('/analytics/summary', requirePermission('analytics:read'), async (_req, res, next) => {
  try {
    res.json(await getRepository().analyticsSummary());
  } catch (error) {
    next(error);
  }
});
