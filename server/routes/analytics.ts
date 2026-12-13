import { Router } from 'express';
import { readStore } from '../store.ts';
import { requirePermission } from '../auth/middleware.ts';

export const analyticsRouter = Router();

analyticsRouter.get('/analytics/summary', requirePermission('analytics:read'), (_req, res) => {
  const db = readStore();
  const countsByEvent: Record<string, number> = {};
  const deviceBreakdown: Record<string, number> = { desktop: 0, mobile: 0 };
  for (const evt of db.analyticsEvents) {
    countsByEvent[evt.eventName] = (countsByEvent[evt.eventName] || 0) + 1;
    deviceBreakdown[evt.deviceType] = (deviceBreakdown[evt.deviceType] || 0) + 1;
  }
  res.json({
    totalEvents: db.analyticsEvents.length,
    countsByEvent,
    deviceBreakdown,
    recentEvents: db.analyticsEvents.slice(0, 20),
  });
});
