import { Router, type Request } from 'express';
import { z } from 'zod';
import { readStore, writeStore, type StoreSchema } from '../store.ts';
import { requirePermission } from '../auth/middleware.ts';
import { recordAudit } from '../auth/service.ts';
import type { ProjectStatus } from '../../src/types/platform.ts';

const LeadUpdateSchema = z.object({
  status: z
    .enum(['NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION', 'WON', 'LOST'])
    .optional(),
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

function audit(db: StoreSchema, req: Request, action: string, entity: string, entityId?: string) {
  recordAudit(db, {
    ...(req.auth ? { actorId: req.auth.user.id, actorEmail: req.auth.user.email } : {}),
    action,
    entity,
    ...(entityId ? { entityId } : {}),
  });
}

export const crmRouter = Router();

crmRouter.get('/leads', requirePermission('leads:read'), (_req, res) => {
  const db = readStore();
  res.json({ leads: db.leads });
});

crmRouter.patch('/leads/:id', requirePermission('leads:write'), (req, res) => {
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
  audit(db, req, 'lead.updated', 'lead', lead.id);
  writeStore(db);
  res.json({ lead });
});

crmRouter.get('/projects', requirePermission('projects:read'), (_req, res) => {
  const db = readStore();
  res.json({ projects: db.projects });
});

crmRouter.post('/projects', requirePermission('projects:write'), (req, res) => {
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
      {
        id: `ms-${Date.now()}-1`,
        title: 'Scope & Asset Audit',
        dueDate: parsed.data.deadline,
        completed: false,
      },
      {
        id: `ms-${Date.now()}-2`,
        title: '3D Modeling & Optimization',
        dueDate: parsed.data.deadline,
        completed: false,
      },
    ],
  };
  db.projects.unshift(project);
  audit(db, req, 'project.created', 'project', project.id);
  writeStore(db);
  res.status(201).json({ project });
});

crmRouter.patch('/projects/:id', requirePermission('projects:write'), (req, res) => {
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
    const milestone = project.milestones.find((ms) => ms.id === parsed.data.toggleMilestoneId);
    if (milestone) milestone.completed = !milestone.completed;
  }
  audit(db, req, 'project.updated', 'project', project.id);
  writeStore(db);
  res.json({ project });
});

crmRouter.get('/quotations', requirePermission('quotations:read'), (_req, res) => {
  const db = readStore();
  res.json({ quotations: db.quotations });
});

crmRouter.post('/quotations', requirePermission('quotations:write'), (req, res) => {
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
  audit(db, req, 'quotation.created', 'quotation', quote.id);
  writeStore(db);
  res.status(201).json({ quotation: quote });
});

crmRouter.patch('/quotations/:id', requirePermission('quotations:write'), (req, res) => {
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
  audit(db, req, 'quotation.updated', 'quotation', quotation.id);
  writeStore(db);
  res.json({ quotation });
});
