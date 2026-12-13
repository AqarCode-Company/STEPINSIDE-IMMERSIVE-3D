import { Router } from 'express';
import { z } from 'zod';
import { readStore, writeStore } from '../store.ts';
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

publicRouter.get('/health', (_req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// Public bootstrap payload: published content only. No CRM or internal records.
publicRouter.get('/bootstrap', (_req, res) => {
  const db = readStore();
  res.json({
    solutions: db.solutions,
    industries: db.industries,
    caseStudies: db.caseStudies.filter((c) => c.status === 'PUBLISHED'),
    models: db.models.filter((m) => m.status === 'PUBLISHED'),
    faqs: db.faqs,
    cms: db.cms,
  });
});

publicRouter.post('/leads', leadLimiter, (req, res) => {
  const parsed = LeadSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Validation failed', details: parsed.error.flatten() });
    return;
  }
  const db = readStore();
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
  db.leads.unshift(newLead);
  db.analyticsEvents.unshift({
    id: `evt-${Date.now()}`,
    eventName: 'lead_submitted',
    route: '/contact',
    locale: 'en',
    deviceType: 'desktop',
    metadata: { service: d.serviceOfInterest, country: d.country },
    createdAt: new Date().toISOString(),
  });
  writeStore(db);
  res.status(201).json({ lead: { id: newLead.id, status: newLead.status } });
});

publicRouter.post('/newsletter', newsletterLimiter, (req, res) => {
  const parsed = NewsletterSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Valid email is required' });
    return;
  }
  const db = readStore();
  if (!db.newsletter.some((n) => n.email.toLowerCase() === parsed.data.email.toLowerCase())) {
    db.newsletter.push({
      id: `news-${Date.now()}`,
      email: parsed.data.email,
      locale: parsed.data.locale,
      createdAt: new Date().toISOString(),
    });
    writeStore(db);
  }
  res.status(201).json({ ok: true });
});

publicRouter.post('/analytics/events', analyticsLimiter, (req, res) => {
  const parsed = EventSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid event payload' });
    return;
  }
  const db = readStore();
  db.analyticsEvents.unshift({
    id: `evt-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    eventName: parsed.data.eventName,
    route: parsed.data.route,
    locale: parsed.data.locale,
    deviceType: parsed.data.deviceType,
    metadata: parsed.data.metadata,
    createdAt: new Date().toISOString(),
  });
  if (db.analyticsEvents.length > 500) {
    db.analyticsEvents = db.analyticsEvents.slice(0, 500);
  }
  writeStore(db);
  res.status(201).json({ ok: true });
});
