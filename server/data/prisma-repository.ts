import {
  PrismaClient,
  Prisma,
  type CmsSettings as CmsRow,
  type Lead as LeadRow,
  type Model3D as ModelRow,
  type Project as ProjectRow,
  type Quotation as QuotationRow,
  type User as UserRow,
} from '@prisma/client';
import type {
  AnalyticsSummary,
  CaseStudyItem,
  CmsSettings,
  FAQItem,
  IndustryItem,
  LeadRecord,
  Model3DAsset,
  ProjectRecord,
  QuotationRecord,
  SolutionItem,
} from '../../src/types/platform.ts';
import type {
  AuditLogRecord,
  LoginAttemptRecord,
  PasswordResetRecord,
  SessionRecord,
  UserRecord,
  UserRoleKey,
} from '../store.ts';
import type {
  AnalyticsEventInput,
  AuditInput,
  BootstrapPayload,
  CmsPatch,
  LeadPatch,
  ProjectPatch,
  Repository,
} from './repository.ts';

const dateOnly = (value: Date | null | undefined): string =>
  value ? value.toISOString().slice(0, 10) : '';

const parseDate = (value: string | undefined): Date | null => {
  if (!value) return null;
  const parsed = new Date(value.length === 10 ? `${value}T00:00:00.000Z` : value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const FORMAT_TO_ENUM = { GLB: 'GLB', glTF: 'GLTF', USDZ: 'USDZ' } as const;
const FORMAT_FROM_ENUM = { GLB: 'GLB', GLTF: 'glTF', USDZ: 'USDZ' } as const;

function toLeadRecord(row: LeadRow & { notes: { body: string }[] }): LeadRecord {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    company: row.company,
    country: row.country,
    industry: row.industry,
    inquiryType: row.inquiryType,
    serviceOfInterest: row.serviceOfInterest,
    ...(row.budgetRange ? { budgetRange: row.budgetRange } : {}),
    timeline: row.timeline,
    projectDescription: row.projectDescription,
    ...(row.attachmentName ? { attachmentName: row.attachmentName } : {}),
    source: row.source,
    status: row.status as LeadRecord['status'],
    score: row.score,
    assignedTo: row.assignedTo,
    followUpDate: dateOnly(row.followUpDate),
    notes: row.notes.map((note) => note.body),
    createdAt: row.createdAt.toISOString(),
  };
}

function toProjectRecord(
  row: ProjectRow & { milestones: { id: string; title: string; dueDate: Date | null; completed: boolean }[] }
): ProjectRecord {
  return {
    id: row.id,
    title: row.title,
    client: row.client,
    type: row.type,
    scope: row.scope,
    status: row.status as ProjectRecord['status'],
    assignee: row.assignee,
    deadline: dateOnly(row.deadline),
    milestones: row.milestones.map((milestone) => ({
      id: milestone.id,
      title: milestone.title,
      dueDate: dateOnly(milestone.dueDate),
      completed: milestone.completed,
    })),
  };
}

function toQuotationRecord(
  row: QuotationRow & { items: { description: string; quantity: number; unitPrice: Prisma.Decimal }[] }
): QuotationRecord {
  return {
    id: row.id,
    code: row.code,
    clientName: row.clientName,
    company: row.company,
    currency: row.currency as QuotationRecord['currency'],
    status: row.status as QuotationRecord['status'],
    validUntil: dateOnly(row.validUntil),
    items: row.items.map((item) => ({
      description: item.description,
      quantity: item.quantity,
      unitPrice: Number(item.unitPrice),
    })),
    createdAt: row.createdAt.toISOString(),
  };
}

function toModelRecord(row: ModelRow): Model3DAsset {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    category: row.category,
    modelType: row.modelType as Model3DAsset['modelType'],
    format: FORMAT_FROM_ENUM[row.format],
    fileSizeKb: row.fileSizeKb,
    polyCount: row.polyCount,
    compressionStatus: row.compressionStatus as Model3DAsset['compressionStatus'],
    version: row.version,
    status: row.status as Model3DAsset['status'],
    updatedAt: row.updatedAt.toISOString(),
    ...(row.objectKey ? { objectKey: row.objectKey } : {}),
    ...(row.thumbnailUrl ? { thumbnailUrl: row.thumbnailUrl } : {}),
  };
}

function toCmsSettings(row: CmsRow): CmsSettings {
  return {
    announcementVisible: row.announcementVisible,
    announcementText: { en: row.announcementTextEn, ar: row.announcementTextAr },
    heroHeadline: { en: row.heroHeadlineEn, ar: row.heroHeadlineAr },
    heroSubheadline: { en: row.heroSubheadlineEn, ar: row.heroSubheadlineAr },
    contactEmail: row.contactEmail,
    supportEmail: row.supportEmail,
    headquarters: { en: row.headquartersEn, ar: row.headquartersAr },
    linkedinUrl: row.linkedinUrl,
  };
}

function toUserRecord(row: UserRow): UserRecord {
  return {
    id: row.id,
    email: row.email,
    fullName: row.fullName,
    passwordHash: row.passwordHash,
    role: row.role as UserRoleKey,
    isActive: row.isActive,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    ...(row.lastLoginAt ? { lastLoginAt: row.lastLoginAt.toISOString() } : {}),
    ...(row.passwordChangedAt ? { passwordChangedAt: row.passwordChangedAt.toISOString() } : {}),
  };
}

/**
 * Postgres persistence through Prisma. Public content lives in CmsSettings and
 * ContentBlock; business data lives in its own tables, so the public bootstrap
 * endpoint cannot reach a lead, project or quotation row.
 */
export class PrismaRepository implements Repository {
  readonly kind = 'postgres' as const;
  private client: PrismaClient;

  constructor() {
    this.client = new PrismaClient();
  }

  async init(): Promise<void> {
    await this.client.$connect();
  }

  async getBootstrap(): Promise<BootstrapPayload> {
    const [cms, blocks, models] = await Promise.all([
      this.client.cmsSettings.findUnique({ where: { id: 'singleton' } }),
      this.client.contentBlock.findMany({ where: { isPublic: true } }),
      this.client.model3D.findMany({ where: { status: 'PUBLISHED' }, orderBy: { createdAt: 'desc' } }),
    ]);
    const block = (key: string) => blocks.find((item) => item.key === key)?.data as unknown;
    if (!cms) throw new Error('CMS settings row is missing; run `bun run db:seed`');
    return {
      solutions: (block('solutions') as SolutionItem[]) ?? [],
      industries: (block('industries') as IndustryItem[]) ?? [],
      caseStudies: ((block('caseStudies') as CaseStudyItem[]) ?? []).filter(
        (item) => item.status === 'PUBLISHED'
      ),
      faqs: (block('faqs') as FAQItem[]) ?? [],
      models: models.map(toModelRecord),
      cms: toCmsSettings(cms),
    };
  }

  async getCms(): Promise<CmsSettings> {
    const row = await this.client.cmsSettings.findUnique({ where: { id: 'singleton' } });
    if (!row) throw new Error('CMS settings row is missing; run `bun run db:seed`');
    return toCmsSettings(row);
  }

  async updateCms(patch: CmsPatch): Promise<CmsSettings> {
    const data: Prisma.CmsSettingsUpdateInput = {};
    if (typeof patch.announcementVisible === 'boolean') {
      data.announcementVisible = patch.announcementVisible;
    }
    if (patch.announcementText) {
      data.announcementTextEn = patch.announcementText.en;
      data.announcementTextAr = patch.announcementText.ar;
    }
    if (patch.heroHeadline) {
      data.heroHeadlineEn = patch.heroHeadline.en;
      data.heroHeadlineAr = patch.heroHeadline.ar;
    }
    if (patch.heroSubheadline) {
      data.heroSubheadlineEn = patch.heroSubheadline.en;
      data.heroSubheadlineAr = patch.heroSubheadline.ar;
    }
    const row = await this.client.cmsSettings.update({ where: { id: 'singleton' }, data });
    return toCmsSettings(row);
  }

  async listLeads(): Promise<LeadRecord[]> {
    const rows = await this.client.lead.findMany({
      orderBy: { createdAt: 'desc' },
      include: { notes: { orderBy: { createdAt: 'desc' } } },
    });
    return rows.map(toLeadRecord);
  }

  async createLead(lead: LeadRecord): Promise<LeadRecord> {
    const row = await this.client.lead.create({
      data: {
        id: lead.id,
        name: lead.name,
        email: lead.email,
        phone: lead.phone,
        company: lead.company,
        country: lead.country,
        industry: lead.industry,
        inquiryType: lead.inquiryType,
        serviceOfInterest: lead.serviceOfInterest,
        budgetRange: lead.budgetRange || null,
        timeline: lead.timeline,
        projectDescription: lead.projectDescription,
        attachmentName: lead.attachmentName || null,
        source: lead.source,
        status: lead.status,
        score: lead.score,
        assignedTo: lead.assignedTo,
        followUpDate: parseDate(lead.followUpDate),
        createdAt: new Date(lead.createdAt),
      },
      include: { notes: true },
    });
    return toLeadRecord(row);
  }

  async updateLead(id: string, patch: LeadPatch): Promise<LeadRecord | null> {
    const existing = await this.client.lead.findUnique({ where: { id } });
    if (!existing) return null;

    const data: Prisma.LeadUpdateInput = {};
    if (patch.status) data.status = patch.status;
    if (patch.assignedTo) data.assignedTo = patch.assignedTo;
    if (patch.followUpDate) data.followUpDate = parseDate(patch.followUpDate);
    if (patch.note) {
      data.notes = {
        create: [{ body: patch.note, ...(patch.noteAuthor ? { authorEmail: patch.noteAuthor } : {}) }],
      };
    }
    const row = await this.client.lead.update({
      where: { id },
      data,
      include: { notes: { orderBy: { createdAt: 'desc' } } },
    });
    return toLeadRecord(row);
  }

  async listProjects(): Promise<ProjectRecord[]> {
    const rows = await this.client.project.findMany({
      orderBy: { createdAt: 'desc' },
      include: { milestones: { orderBy: { sortOrder: 'asc' } } },
    });
    return rows.map(toProjectRecord);
  }

  async createProject(project: ProjectRecord): Promise<ProjectRecord> {
    const row = await this.client.project.create({
      data: {
        id: project.id,
        title: project.title,
        client: project.client,
        type: project.type,
        scope: project.scope,
        status: project.status,
        assignee: project.assignee,
        deadline: parseDate(project.deadline),
        milestones: {
          create: project.milestones.map((milestone, index) => ({
            id: milestone.id,
            title: milestone.title,
            dueDate: parseDate(milestone.dueDate),
            completed: milestone.completed,
            sortOrder: index,
          })),
        },
      },
      include: { milestones: { orderBy: { sortOrder: 'asc' } } },
    });
    return toProjectRecord(row);
  }

  async updateProject(id: string, patch: ProjectPatch): Promise<ProjectRecord | null> {
    const existing = await this.client.project.findUnique({ where: { id } });
    if (!existing) return null;

    if (patch.toggleMilestoneId) {
      const milestone = await this.client.milestone.findUnique({ where: { id: patch.toggleMilestoneId } });
      if (milestone && milestone.projectId === id) {
        await this.client.milestone.update({
          where: { id: milestone.id },
          data: { completed: !milestone.completed },
        });
      }
    }
    const row = await this.client.project.update({
      where: { id },
      data: patch.status ? { status: patch.status } : {},
      include: { milestones: { orderBy: { sortOrder: 'asc' } } },
    });
    return toProjectRecord(row);
  }

  async listQuotations(): Promise<QuotationRecord[]> {
    const rows = await this.client.quotation.findMany({
      orderBy: { createdAt: 'desc' },
      include: { items: { orderBy: { position: 'asc' } } },
    });
    return rows.map(toQuotationRecord);
  }

  async createQuotation(quotation: QuotationRecord): Promise<QuotationRecord> {
    const row = await this.client.quotation.create({
      data: {
        id: quotation.id,
        code: quotation.code,
        clientName: quotation.clientName,
        company: quotation.company,
        currency: quotation.currency,
        status: quotation.status,
        validUntil: parseDate(quotation.validUntil),
        createdAt: new Date(quotation.createdAt),
        items: {
          create: quotation.items.map((item, index) => ({
            description: item.description,
            quantity: item.quantity,
            unitPrice: new Prisma.Decimal(item.unitPrice),
            position: index,
          })),
        },
      },
      include: { items: { orderBy: { position: 'asc' } } },
    });
    return toQuotationRecord(row);
  }

  async updateQuotationStatus(
    id: string,
    status: QuotationRecord['status']
  ): Promise<QuotationRecord | null> {
    const existing = await this.client.quotation.findUnique({ where: { id } });
    if (!existing) return null;
    const row = await this.client.quotation.update({
      where: { id },
      data: { status },
      include: { items: { orderBy: { position: 'asc' } } },
    });
    return toQuotationRecord(row);
  }

  async listModels(): Promise<Model3DAsset[]> {
    const rows = await this.client.model3D.findMany({ orderBy: { createdAt: 'desc' } });
    return rows.map(toModelRecord);
  }

  async createModel(model: Model3DAsset): Promise<Model3DAsset> {
    const row = await this.client.model3D.create({
      data: {
        id: model.id,
        name: model.name,
        slug: model.slug,
        category: model.category,
        modelType: model.modelType,
        format: FORMAT_TO_ENUM[model.format],
        fileSizeKb: model.fileSizeKb,
        polyCount: model.polyCount,
        compressionStatus: model.compressionStatus,
        version: model.version,
        status: model.status,
        objectKey: model.objectKey ?? null,
        thumbnailUrl: model.thumbnailUrl ?? null,
      },
    });
    return toModelRecord(row);
  }

  async updateModelStatus(id: string, status: Model3DAsset['status']): Promise<Model3DAsset | null> {
    const existing = await this.client.model3D.findUnique({ where: { id } });
    if (!existing) return null;
    const row = await this.client.model3D.update({ where: { id }, data: { status } });
    return toModelRecord(row);
  }

  async recordEvent(event: AnalyticsEventInput): Promise<void> {
    await this.client.analyticsEvent.create({
      data: {
        eventName: event.eventName,
        route: event.route,
        locale: event.locale,
        deviceType: event.deviceType,
        metadata: (event.metadata ?? {}) as Prisma.InputJsonValue,
      },
    });
  }

  async analyticsSummary(): Promise<AnalyticsSummary> {
    const [totalEvents, byEvent, byDevice, recent] = await Promise.all([
      this.client.analyticsEvent.count(),
      this.client.analyticsEvent.groupBy({ by: ['eventName'], _count: { _all: true } }),
      this.client.analyticsEvent.groupBy({ by: ['deviceType'], _count: { _all: true } }),
      this.client.analyticsEvent.findMany({ orderBy: { createdAt: 'desc' }, take: 20 }),
    ]);
    const countsByEvent: Record<string, number> = {};
    for (const entry of byEvent) countsByEvent[entry.eventName] = entry._count._all;
    const deviceBreakdown: Record<string, number> = { desktop: 0, mobile: 0 };
    for (const entry of byDevice) deviceBreakdown[entry.deviceType] = entry._count._all;
    return {
      totalEvents,
      countsByEvent,
      deviceBreakdown,
      recentEvents: recent.map((event) => ({
        id: event.id,
        eventName: event.eventName,
        route: event.route,
        locale: event.locale,
        deviceType: event.deviceType,
        createdAt: event.createdAt.toISOString(),
      })),
    };
  }

  async addNewsletter(email: string, locale: string): Promise<void> {
    await this.client.newsletterSubscriber.upsert({
      where: { email: email.toLowerCase() },
      update: {},
      create: { email: email.toLowerCase(), locale },
    });
  }

  async countUsers(): Promise<number> {
    return this.client.user.count();
  }

  async findUserByEmail(email: string): Promise<UserRecord | null> {
    const row = await this.client.user.findUnique({ where: { email } });
    return row ? toUserRecord(row) : null;
  }

  async findUserById(id: string): Promise<UserRecord | null> {
    const row = await this.client.user.findUnique({ where: { id } });
    return row ? toUserRecord(row) : null;
  }

  async listUsers(): Promise<UserRecord[]> {
    const rows = await this.client.user.findMany({ orderBy: { createdAt: 'asc' } });
    return rows.map(toUserRecord);
  }

  async createUser(user: UserRecord): Promise<UserRecord> {
    const row = await this.client.user.create({
      data: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        passwordHash: user.passwordHash,
        role: user.role,
        isActive: user.isActive,
        createdAt: new Date(user.createdAt),
        passwordChangedAt: user.passwordChangedAt ? new Date(user.passwordChangedAt) : null,
      },
    });
    return toUserRecord(row);
  }

  async updateUser(id: string, patch: Partial<UserRecord>): Promise<UserRecord> {
    const data: Prisma.UserUpdateInput = {};
    if (patch.fullName !== undefined) data.fullName = patch.fullName;
    if (patch.role !== undefined) data.role = patch.role;
    if (patch.isActive !== undefined) data.isActive = patch.isActive;
    if (patch.passwordHash !== undefined) data.passwordHash = patch.passwordHash;
    if (patch.lastLoginAt !== undefined) data.lastLoginAt = new Date(patch.lastLoginAt);
    if (patch.passwordChangedAt !== undefined) {
      data.passwordChangedAt = new Date(patch.passwordChangedAt);
    }
    const row = await this.client.user.update({ where: { id }, data });
    return toUserRecord(row);
  }

  async createSession(session: SessionRecord): Promise<void> {
    await this.client.session.create({
      data: {
        id: session.id,
        userId: session.userId,
        tokenHash: session.tokenHash,
        expiresAt: new Date(session.expiresAt),
        lastSeenAt: new Date(session.lastSeenAt),
        ip: session.ip ?? null,
        userAgent: session.userAgent ?? null,
        createdAt: new Date(session.createdAt),
      },
    });
  }

  async findSessionByTokenHash(tokenHash: string): Promise<SessionRecord | null> {
    const row = await this.client.session.findUnique({ where: { tokenHash } });
    if (!row) return null;
    return {
      id: row.id,
      userId: row.userId,
      tokenHash: row.tokenHash,
      createdAt: row.createdAt.toISOString(),
      expiresAt: row.expiresAt.toISOString(),
      lastSeenAt: row.lastSeenAt.toISOString(),
      ...(row.ip ? { ip: row.ip } : {}),
      ...(row.userAgent ? { userAgent: row.userAgent } : {}),
    };
  }

  async deleteSession(id: string): Promise<void> {
    await this.client.session.deleteMany({ where: { id } });
  }

  async deleteSessionsForUser(userId: string, keepSessionId?: string): Promise<void> {
    await this.client.session.deleteMany({
      where: { userId, ...(keepSessionId ? { NOT: { id: keepSessionId } } : {}) },
    });
  }

  async touchSession(id: string, lastSeenAt: string): Promise<void> {
    await this.client.session.update({ where: { id }, data: { lastSeenAt: new Date(lastSeenAt) } });
  }

  async pruneSessions(): Promise<void> {
    await this.client.session.deleteMany({ where: { expiresAt: { lte: new Date() } } });
  }

  async createPasswordReset(record: PasswordResetRecord): Promise<void> {
    await this.client.$transaction([
      this.client.passwordReset.deleteMany({ where: { userId: record.userId } }),
      this.client.passwordReset.create({
        data: {
          id: record.id,
          userId: record.userId,
          tokenHash: record.tokenHash,
          expiresAt: new Date(record.expiresAt),
          createdAt: new Date(record.createdAt),
        },
      }),
    ]);
  }

  async findPasswordResetByTokenHash(tokenHash: string): Promise<PasswordResetRecord | null> {
    const row = await this.client.passwordReset.findUnique({ where: { tokenHash } });
    if (!row) return null;
    return {
      id: row.id,
      userId: row.userId,
      tokenHash: row.tokenHash,
      createdAt: row.createdAt.toISOString(),
      expiresAt: row.expiresAt.toISOString(),
      ...(row.usedAt ? { usedAt: row.usedAt.toISOString() } : {}),
    };
  }

  async markPasswordResetUsed(id: string, usedAt: string): Promise<void> {
    await this.client.passwordReset.update({ where: { id }, data: { usedAt: new Date(usedAt) } });
  }

  async deletePasswordResetsForUser(userId: string): Promise<void> {
    await this.client.passwordReset.deleteMany({ where: { userId } });
  }

  async getLoginAttempt(key: string): Promise<LoginAttemptRecord | null> {
    const row = await this.client.loginAttempt.findUnique({ where: { key } });
    if (!row) return null;
    return {
      key: row.key,
      count: row.count,
      firstAt: row.firstAt.toISOString(),
      lastAt: row.lastAt.toISOString(),
    };
  }

  async saveLoginAttempt(record: LoginAttemptRecord): Promise<void> {
    await this.client.loginAttempt.upsert({
      where: { key: record.key },
      update: { count: record.count, firstAt: new Date(record.firstAt), lastAt: new Date(record.lastAt) },
      create: {
        key: record.key,
        count: record.count,
        firstAt: new Date(record.firstAt),
        lastAt: new Date(record.lastAt),
      },
    });
  }

  async deleteLoginAttempts(keys: string[]): Promise<void> {
    if (keys.length === 0) return;
    await this.client.loginAttempt.deleteMany({ where: { key: { in: keys } } });
  }

  async pruneLoginAttempts(cutoffIso: string): Promise<void> {
    await this.client.loginAttempt.deleteMany({ where: { lastAt: { lt: new Date(cutoffIso) } } });
  }

  async addAudit(entry: AuditInput): Promise<void> {
    await this.client.auditLog.create({
      data: {
        action: entry.action,
        entity: entry.entity,
        entityId: entry.entityId ?? null,
        actorEmail: entry.actorEmail ?? null,
        ip: entry.ip ?? null,
        ...(entry.actorId ? { actor: { connect: { id: entry.actorId } } } : {}),
      },
    });
  }

  async listAudit(limit: number): Promise<AuditLogRecord[]> {
    const rows = await this.client.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: limit });
    return rows.map((row) => ({
      id: row.id,
      action: row.action,
      entity: row.entity,
      createdAt: row.createdAt.toISOString(),
      ...(row.entityId ? { entityId: row.entityId } : {}),
      ...(row.actorEmail ? { actorEmail: row.actorEmail } : {}),
      ...(row.actorId ? { actorId: row.actorId } : {}),
      ...(row.ip ? { ip: row.ip } : {}),
    }));
  }

  async getSetting<T>(key: string): Promise<T | null> {
    const row = await this.client.siteSetting.findUnique({ where: { key } });
    return row ? (row.value as T) : null;
  }

  async setSetting(key: string, value: unknown | null): Promise<void> {
    if (value === null) {
      await this.client.siteSetting.deleteMany({ where: { key } });
      return;
    }
    await this.client.siteSetting.upsert({
      where: { key },
      update: { value: value as Prisma.InputJsonValue },
      create: { key, value: value as Prisma.InputJsonValue },
    });
  }
}
