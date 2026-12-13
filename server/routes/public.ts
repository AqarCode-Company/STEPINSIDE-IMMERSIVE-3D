import { Router } from 'express';
import { z } from 'zod';
import { getRepository } from '../data/index.ts';
import { config } from '../config.ts';
import { sendMail } from '../mailer.ts';
import { rateLimit } from '../rate-limit.ts';
import type { LeadStatus } from '../../src/types/platform.ts';

const LeadSchema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email().max(180),
  phone: z.string().min(6).max(40),
  company: z.string().min(1).max(140),
  country: z.string().min(2).max(80),
  industry: z.string().min(2).max(80),
  inquiryType: z.string().min(2).max(80),
  serviceOfInterest: z.string().min(2).max(100),
  budgetRange: z.string().max(80).optional().default(''),
  timeline: z.string().min(2).max(80),
  projectDescription: z.string().min(10).max(3000),
  attachmentName: z.string().max(200).optional(),
  consent: z.literal(true),
});

const NewsletterSchema = z.object({
  email: z.string().email().max(180),
  locale: z.enum(['en', 'ar']).default('en'),
});

const EventSchema = z.object({
  eventName: z.string().min(2).max(80),
  route: z.string().max(200),
  locale: z.enum(['en', 'ar']).default('en'),
  deviceType: z.enum(['desktop', 'mobile']).default('desktop'),
  metadata: z.record(z.string(), z.unknown()).optional().default({}),
});

export const publicRouter = Router();

const leadLimiter = rateLimit({ windowMs: 60_000, max: 10 });
const newsletterLimiter = rateLimit({ windowMs: 60_000, max: 5 });
const analyticsLimiter = rateLimit({ windowMs: 60_000, max: 120 });

// Public bootstrap payload: published content only. No CRM or internal records.
publicRouter.get('/bootstrap', async (_req, res, next) => {
  try {
    res.json(await getRepository().getBootstrap());
  } catch (error) {
    next(error);
  }
});

publicRouter.post('/leads', leadLimiter, async (req, res, next) => {
  const parsed = LeadSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
    return;
  }
  const repo = getRepository();
  const d = parsed.data;
  const score =
    (d.budgetRange ? 20 : 10) +
    (d.projectDescription.length > 60 ? 25 : 15) +
    (d.attachmentName ? 15 : 0) +
    40;

  const newLead = {
    id: `lead-${Date.now()}`,
    name: d.name,
    email: d.email,
    phone: d.phone,
    company: d.company,
    country: d.country,
    industry: d.industry,
    inquiryType: d.inquiryType,
    serviceOfInterest: d.serviceOfInterest,
    budgetRange: d.budgetRange,
    timeline: d.timeline,
    projectDescription: d.projectDescription,
    attachmentName: d.attachmentName,
    source: 'Public Website Form',
    status: 'NEW' as LeadStatus,
    score: Math.min(score, 100),
    assignedTo: 'Unassigned',
    followUpDate: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
    notes: [],
    createdAt: new Date().toISOString(),
  };
  try {
    await repo.createLead(newLead);
    // Notify the team. A mail failure must never fail the visitor's submission.
    if (config.leadNotificationEmail) {
      void sendMail({
        to: config.leadNotificationEmail,
        subject: `New inquiry: ${newLead.company} (${newLead.serviceOfInterest})`,
        text: [
          `${newLead.name} <${newLead.email}> - ${newLead.phone}`,
          `${newLead.company}, ${newLead.country} - ${newLead.industry}`,
          `Interested in: ${newLead.serviceOfInterest}`,
          `Budget: ${newLead.budgetRange || 'not stated'} - Timeline: ${newLead.timeline}`,
          '',
          newLead.projectDescription,
          '',
          `Lead id ${newLead.id} - open the console at ${config.appUrl || ''}/admin`,
        ].join('\n'),
      }).catch((error) => console.error('[mailer] lead notification failed', error));
    }
    await repo.recordEvent({
      eventName: 'lead_submitted',
      route: '/contact',
      locale: 'en',
      deviceType: 'desktop',
      metadata: { service: d.serviceOfInterest, country: d.country },
    });
    res.status(201).json({ lead: { id: newLead.id, status: newLead.status } });
  } catch (error) {
    next(error);
  }
});

publicRouter.post('/newsletter', newsletterLimiter, async (req, res, next) => {
  const parsed = NewsletterSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Valid email is required' });
    return;
  }
  try {
    await getRepository().addNewsletter(parsed.data.email, parsed.data.locale);
    res.status(201).json({ ok: true });
  } catch (error) {
    next(error);
  }
});

publicRouter.post('/analytics/events', analyticsLimiter, async (req, res, next) => {
  const parsed = EventSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid event payload' });
    return;
  }
  try {
    await getRepository().recordEvent(parsed.data);
    res.status(201).json({ ok: true });
  } catch (error) {
    next(error);
  }
});
