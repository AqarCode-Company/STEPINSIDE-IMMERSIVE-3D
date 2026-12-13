import { Router, type Request } from 'express';
import { z } from 'zod';
import { getRepository } from '../data/index.ts';
import { requirePermission } from '../auth/middleware.ts';
import type { LeadRecord, ProjectStatus } from '../../src/types/platform.ts';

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

function audit(req: Request, action: string, entity: string, entityId?: string) {
  void getRepository().addAudit({
    ...(req.auth ? { actorId: req.auth.user.id, actorEmail: req.auth.user.email } : {}),
    action,
    entity,
    ...(entityId ? { entityId } : {}),
  });
}

export const crmRouter = Router();

crmRouter.get('/leads', requirePermission('leads:read'), async (_req, res, next) => {
  try {
    res.json({ leads: await getRepository().listLeads() });
  } catch (error) {
    next(error);
  }
});

crmRouter.patch('/leads/:id', requirePermission('leads:write'), async (req, res, next) => {
  const parsed = LeadUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid lead update payload' });
    return;
  }
  try {
    const lead = await getRepository().updateLead(req.params.id, {
      ...parsed.data,
      ...(parsed.data.note && req.auth ? { noteAuthor: req.auth.user.email } : {}),
    });
    if (!lead) {
      res.status(404).json({ error: 'Lead not found' });
      return;
    }
    audit(req, 'lead.updated', 'lead', lead.id);
    res.json({ lead });
  } catch (error) {
    next(error);
  }
});

crmRouter.get('/projects', requirePermission('projects:read'), async (_req, res, next) => {
  try {
    res.json({ projects: await getRepository().listProjects() });
  } catch (error) {
    next(error);
  }
});

crmRouter.post('/projects', requirePermission('projects:write'), async (req, res, next) => {
  const parsed = ProjectCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid project payload' });
    return;
  }
  try {
    const stamp = Date.now();
    const project = await getRepository().createProject({
      id: `proj-${stamp}`,
      title: parsed.data.title,
      client: parsed.data.client,
      type: parsed.data.type,
      scope: parsed.data.scope,
      status: 'DISCOVERY' as ProjectStatus,
      assignee: parsed.data.assignee,
      deadline: parsed.data.deadline,
      milestones: [
        { id: `ms-${stamp}-1`, title: 'Scope & Asset Audit', dueDate: parsed.data.deadline, completed: false },
        { id: `ms-${stamp}-2`, title: '3D Modeling & Optimization', dueDate: parsed.data.deadline, completed: false },
      ],
    });
    audit(req, 'project.created', 'project', project.id);
    res.status(201).json({ project });
  } catch (error) {
    next(error);
  }
});

crmRouter.patch('/projects/:id', requirePermission('projects:write'), async (req, res, next) => {
  const parsed = ProjectUpdateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid project update' });
    return;
  }
  try {
    const project = await getRepository().updateProject(req.params.id, parsed.data);
    if (!project) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }
    audit(req, 'project.updated', 'project', project.id);
    res.json({ project });
  } catch (error) {
    next(error);
  }
});

crmRouter.get('/quotations', requirePermission('quotations:read'), async (_req, res, next) => {
  try {
    res.json({ quotations: await getRepository().listQuotations() });
  } catch (error) {
    next(error);
  }
});

crmRouter.post('/quotations', requirePermission('quotations:write'), async (req, res, next) => {
  const parsed = QuotationCreateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid quotation payload' });
    return;
  }
  try {
    const repo = getRepository();
    const existing = await repo.listQuotations();
    const quotation = await repo.createQuotation({
      id: `quote-${Date.now()}`,
      code: `SI-${new Date().getFullYear()}-${String(existing.length + 105)}`,
      clientName: parsed.data.clientName,
      company: parsed.data.company,
      currency: parsed.data.currency,
      status: 'DRAFT',
      validUntil: parsed.data.validUntil,
      items: parsed.data.items,
      createdAt: new Date().toISOString(),
    });
    audit(req, 'quotation.created', 'quotation', quotation.id);
    res.status(201).json({ quotation });
  } catch (error) {
    next(error);
  }
});

crmRouter.patch('/quotations/:id', requirePermission('quotations:write'), async (req, res, next) => {
  const status = z.enum(['DRAFT', 'SENT', 'APPROVED']).safeParse(req.body?.status);
  if (!status.success) {
    res.status(400).json({ error: 'Invalid quotation status' });
    return;
  }
  try {
    const quotation = await getRepository().updateQuotationStatus(req.params.id, status.data);
    if (!quotation) {
      res.status(404).json({ error: 'Quotation not found' });
      return;
    }
    audit(req, 'quotation.updated', 'quotation', quotation.id);
    res.json({ quotation });
  } catch (error) {
    next(error);
  }
});

export type { LeadRecord };
