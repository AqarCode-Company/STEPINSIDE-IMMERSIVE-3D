import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { z } from 'zod';
import { readStore, writeStore } from './server/store.ts';
import type { LeadStatus, ProjectStatus } from './src/types/platform.ts';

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

const LeadUpdateSchema = z.object({
  status: z.enum(['NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION', 'WON', 'LOST']).optional(),
  note: z.string().min(1).max(1000).optional(),
  assignedTo: z.string().min(1).max(100).optional(),
  followUpDate: z.string().max(30).optional(),
});

const ProjectCreateSchema = z.object({
  title: z.string().min(3).max(180),
  client: z.string().min(2).max(140),
  type: z.string().min(2).max(100),
  scope: z.string().min(5).max(1000),
  assignee: z.string().min(2).max(100),
  deadline: z.string().min(4).max(30),
});

const ProjectUpdateSchema = z.object({
  status: z.enum(['DISCOVERY', 'MODELING', 'REVIEW', 'STAGING', 'LIVE']).optional(),
  toggleMilestoneId: z.string().optional(),
});

const QuotationCreateSchema = z.object({
  clientName: z.string().min(2).max(120),
  company: z.string().min(2).max(140),
  currency: z.enum(['EGP', 'USD', 'SAR']),
  validUntil: z.string().min(4).max(30),
  items: z
    .array(
      z.object({
        description: z.string().min(2).max(240),
        quantity: z.number().int().min(1).max(10000),
        unitPrice: z.number().min(0).max(10000000),
      })
    )
    .min(1),
});

const ModelCreateSchema = z.object({
  name: z.string().min(2).max(160),
  category: z.string().min(2).max(100),
  modelType: z.enum(['armchair', 'villa', 'floorplan', 'kiosk']),
  format: z.enum(['GLB', 'glTF', 'USDZ']),
  fileSizeKb: z.number().int().min(1).max(250000),
  polyCount: z.number().int().min(100).max(5000000),
  compressionStatus: z.enum(['DRACO_OPTIMIZED', 'KTX2_READY', 'SOURCE_RAW']),
});

const EventSchema = z.object({
  eventName: z.string().min(2).max(80),
  route: z.string().max(200),
  locale: z.enum(['en', 'ar']).default('en'),
  deviceType: z.enum(['desktop', 'mobile']).default('desktop'),
  metadata: z.record(z.string(), z.unknown()).optional().default({}),
});

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Basic security headers
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Public bootstrap (CMS, solutions, industries, models, FAQs)
  app.get('/api/bootstrap', (_req, res) => {
    const db = readStore();
    res.json({
      solutions: db.solutions,
      industries: db.industries,
      caseStudies: db.caseStudies.filter((c) => c.status === 'PUBLISHED'),
      models: db.models,
      faqs: db.faqs,
      cms: db.cms,
    });
  });

  // Leads CRM endpoints
  app.get('/api/leads', (_req, res) => {
    const db = readStore();
    res.json({ leads: db.leads });
  });

  app.post('/api/leads', (req, res) => {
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
    res.status(201).json({ lead: newLead });
  });

  app.patch('/api/leads/:id', (req, res) => {
    const parsed = LeadUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid lead update payload' });
      return;
    }
    const db = readStore();
    const lead = db.leads.find((l) => l.id === req.params.id);
    if (!lead) {
      res.status(404).json({ error: 'Lead not found' });
      return;
    }
    if (parsed.data.status) lead.status = parsed.data.status;
    if (parsed.data.assignedTo) lead.assignedTo = parsed.data.assignedTo;
    if (parsed.data.followUpDate) lead.followUpDate = parsed.data.followUpDate;
    if (parsed.data.note) lead.notes.unshift(parsed.data.note);
    writeStore(db);
    res.json({ lead });
  });

  // Projects endpoints
  app.get('/api/projects', (_req, res) => {
    const db = readStore();
    res.json({ projects: db.projects });
  });

  app.post('/api/projects', (req, res) => {
    const parsed = ProjectCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid project payload' });
      return;
    }
    const db = readStore();
    const project = {
      id: `proj-${Date.now()}`,
      title: parsed.data.title,
      client: parsed.data.client,
      type: parsed.data.type,
      scope: parsed.data.scope,
      status: 'DISCOVERY' as ProjectStatus,
      assignee: parsed.data.assignee,
      deadline: parsed.data.deadline,
      milestones: [
        { id: `ms-${Date.now()}-1`, title: 'Scope & Asset Audit', dueDate: parsed.data.deadline, completed: false },
        { id: `ms-${Date.now()}-2`, title: '3D Modeling & Optimization', dueDate: parsed.data.deadline, completed: false },
      ],
    };
    db.projects.unshift(project);
    writeStore(db);
    res.status(201).json({ project });
  });

  app.patch('/api/projects/:id', (req, res) => {
    const parsed = ProjectUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid project update' });
      return;
    }
    const db = readStore();
    const project = db.projects.find((p) => p.id === req.params.id);
    if (!project) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }
    if (parsed.data.status) project.status = parsed.data.status;
    if (parsed.data.toggleMilestoneId) {
      const m = project.milestones.find((ms) => ms.id === parsed.data.toggleMilestoneId);
      if (m) m.completed = !m.completed;
    }
    writeStore(db);
    res.json({ project });
  });

  // Quotations endpoints
  app.get('/api/quotations', (_req, res) => {
    const db = readStore();
    res.json({ quotations: db.quotations });
  });

  app.post('/api/quotations', (req, res) => {
    const parsed = QuotationCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid quotation payload' });
      return;
    }
    const db = readStore();
    const quote = {
      id: `quote-${Date.now()}`,
      code: `SI-${new Date().getFullYear()}-${String(db.quotations.length + 105)}`,
      clientName: parsed.data.clientName,
      company: parsed.data.company,
      currency: parsed.data.currency,
      status: 'DRAFT' as const,
      validUntil: parsed.data.validUntil,
      items: parsed.data.items,
      createdAt: new Date().toISOString(),
    };
    db.quotations.unshift(quote);
    writeStore(db);
    res.status(201).json({ quotation: quote });
  });

  app.patch('/api/quotations/:id', (req, res) => {
    const status = z.enum(['DRAFT', 'SENT', 'APPROVED']).safeParse(req.body?.status);
    if (!status.success) {
      res.status(400).json({ error: 'Invalid quotation status' });
      return;
    }
    const db = readStore();
    const quotation = db.quotations.find((q) => q.id === req.params.id);
    if (!quotation) {
      res.status(404).json({ error: 'Quotation not found' });
      return;
    }
    quotation.status = status.data;
    writeStore(db);
    res.json({ quotation });
  });

  // 3D Models Asset Management endpoints
  app.get('/api/models', (_req, res) => {
    const db = readStore();
    res.json({ models: db.models });
  });

  app.post('/api/models', (req, res) => {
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
    writeStore(db);
    res.status(201).json({ model });
  });

  app.patch('/api/models/:id', (req, res) => {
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
    writeStore(db);
    res.json({ model });
  });

  // CMS Settings update
  app.patch('/api/cms', (req, res) => {
    const db = readStore();
    const body = req.body as Partial<typeof db.cms>;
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
    writeStore(db);
    res.json({ cms: db.cms });
  });

  // Newsletter subscription
  app.post('/api/newsletter', (req, res) => {
    const parsed = z.object({ email: z.string().email(), locale: z.enum(['en', 'ar']).default('en') }).safeParse(req.body);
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

  // First-Party Analytics Events
  app.post('/api/analytics/events', (req, res) => {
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

  app.get('/api/analytics/summary', (_req, res) => {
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

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const PORT = Number(process.env.PORT || 3000);
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`StepInside platform listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
