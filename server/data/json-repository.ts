import { randomUUID } from 'node:crypto';
import { readStore, writeStore } from '../store.ts';
import type {
  AuditLogRecord,
  LoginAttemptRecord,
  PasswordResetRecord,
  SessionRecord,
  StoreSchema,
  UserRecord,
} from '../store.ts';
import type {
  AnalyticsSummary,
  CmsSettings,
  LeadRecord,
  Model3DAsset,
  ProjectRecord,
  QuotationRecord,
} from '../../src/types/platform.ts';
import type {
  AnalyticsEventInput,
  AuditInput,
  BootstrapPayload,
  CmsPatch,
  LeadPatch,
  ProjectPatch,
  Repository,
} from './repository.ts';

/**
 * Local development persistence: the tracked JSON document in data/.
 * Behaviour matches the Postgres implementation closely enough that the same
 * tests pass, but it is single-process only and not safe for production.
 */
export class JsonRepository implements Repository {
  readonly kind = 'json' as const;

  async init(): Promise<void> {
    readStore();
  }

  private mutate<T>(fn: (db: StoreSchema) => T): T {
    const db = readStore();
    const result = fn(db);
    writeStore(db);
    return result;
  }

  async getBootstrap(): Promise<BootstrapPayload> {
    const db = readStore();
    return {
      solutions: db.solutions,
      industries: db.industries,
      caseStudies: db.caseStudies.filter((c) => c.status === 'PUBLISHED'),
      models: db.models.filter((m) => m.status === 'PUBLISHED'),
      faqs: db.faqs,
      cms: db.cms,
    };
  }

  async getCms(): Promise<CmsSettings> {
    return readStore().cms;
  }

  async updateCms(patch: CmsPatch): Promise<CmsSettings> {
    return this.mutate((db) => {
      if (typeof patch.announcementVisible === 'boolean') {
        db.cms.announcementVisible = patch.announcementVisible;
      }
      if (patch.announcementText?.en && patch.announcementText?.ar) {
        db.cms.announcementText = patch.announcementText;
      }
      if (patch.heroHeadline?.en && patch.heroHeadline?.ar) {
        db.cms.heroHeadline = patch.heroHeadline;
      }
      if (patch.heroSubheadline?.en && patch.heroSubheadline?.ar) {
        db.cms.heroSubheadline = patch.heroSubheadline;
      }
      return db.cms;
    });
  }

  async listLeads(): Promise<LeadRecord[]> {
    return readStore().leads;
  }

  async createLead(lead: LeadRecord): Promise<LeadRecord> {
    return this.mutate((db) => {
      db.leads.unshift(lead);
      return lead;
    });
  }

  async updateLead(id: string, patch: LeadPatch): Promise<LeadRecord | null> {
    return this.mutate((db) => {
      const lead = db.leads.find((item) => item.id === id);
      if (!lead) return null;
      if (patch.status) lead.status = patch.status;
      if (patch.assignedTo) lead.assignedTo = patch.assignedTo;
      if (patch.followUpDate) lead.followUpDate = patch.followUpDate;
      if (patch.note) lead.notes.unshift(patch.note);
      return lead;
    });
  }

  async listProjects(): Promise<ProjectRecord[]> {
    return readStore().projects;
  }

  async createProject(project: ProjectRecord): Promise<ProjectRecord> {
    return this.mutate((db) => {
      db.projects.unshift(project);
      return project;
    });
  }

  async updateProject(id: string, patch: ProjectPatch): Promise<ProjectRecord | null> {
    return this.mutate((db) => {
      const project = db.projects.find((item) => item.id === id);
      if (!project) return null;
      if (patch.status) project.status = patch.status;
      if (patch.toggleMilestoneId) {
        const milestone = project.milestones.find((item) => item.id === patch.toggleMilestoneId);
        if (milestone) milestone.completed = !milestone.completed;
      }
      return project;
    });
  }

  async listQuotations(): Promise<QuotationRecord[]> {
    return readStore().quotations;
  }

  async createQuotation(quotation: QuotationRecord): Promise<QuotationRecord> {
    return this.mutate((db) => {
      db.quotations.unshift(quotation);
      return quotation;
    });
  }

  async updateQuotationStatus(
    id: string,
    status: QuotationRecord['status']
  ): Promise<QuotationRecord | null> {
    return this.mutate((db) => {
      const quotation = db.quotations.find((item) => item.id === id);
      if (!quotation) return null;
      quotation.status = status;
      return quotation;
    });
  }

  async listModels(): Promise<Model3DAsset[]> {
    return readStore().models;
  }

  async createModel(model: Model3DAsset): Promise<Model3DAsset> {
    return this.mutate((db) => {
      db.models.unshift(model);
      return model;
    });
  }

  async updateModelStatus(
    id: string,
    status: Model3DAsset['status']
  ): Promise<Model3DAsset | null> {
    return this.mutate((db) => {
      const model = db.models.find((item) => item.id === id);
      if (!model) return null;
      model.status = status;
      model.updatedAt = new Date().toISOString();
      return model;
    });
  }

  async recordEvent(event: AnalyticsEventInput): Promise<void> {
    this.mutate((db) => {
      db.analyticsEvents.unshift({
        id: `evt-${randomUUID()}`,
        eventName: event.eventName,
        route: event.route,
        locale: event.locale,
        deviceType: event.deviceType,
        metadata: event.metadata ?? {},
        createdAt: new Date().toISOString(),
      });
      if (db.analyticsEvents.length > 500) db.analyticsEvents.length = 500;
    });
  }

  async analyticsSummary(): Promise<AnalyticsSummary> {
    const db = readStore();
    const countsByEvent: Record<string, number> = {};
    const deviceBreakdown: Record<string, number> = { desktop: 0, mobile: 0 };
    for (const event of db.analyticsEvents) {
      countsByEvent[event.eventName] = (countsByEvent[event.eventName] || 0) + 1;
      deviceBreakdown[event.deviceType] = (deviceBreakdown[event.deviceType] || 0) + 1;
    }
    return {
      totalEvents: db.analyticsEvents.length,
      countsByEvent,
      deviceBreakdown,
      recentEvents: db.analyticsEvents.slice(0, 20).map((event) => ({
        id: event.id,
        eventName: event.eventName,
        route: event.route,
        locale: event.locale,
        deviceType: event.deviceType,
        createdAt: event.createdAt,
      })),
    };
  }

  async addNewsletter(email: string, locale: string): Promise<void> {
    this.mutate((db) => {
      if (db.newsletter.some((item) => item.email.toLowerCase() === email.toLowerCase())) return;
      db.newsletter.push({
        id: `news-${randomUUID()}`,
        email,
        locale,
        createdAt: new Date().toISOString(),
      });
    });
  }

  async countUsers(): Promise<number> {
    return readStore().users.length;
  }

  async findUserByEmail(email: string): Promise<UserRecord | null> {
    return readStore().users.find((user) => user.email === email) ?? null;
  }

  async findUserById(id: string): Promise<UserRecord | null> {
    return readStore().users.find((user) => user.id === id) ?? null;
  }

  async listUsers(): Promise<UserRecord[]> {
    return readStore().users.slice().sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  async createUser(user: UserRecord): Promise<UserRecord> {
    return this.mutate((db) => {
      db.users.push(user);
      return user;
    });
  }

  async updateUser(id: string, patch: Partial<UserRecord>): Promise<UserRecord> {
    return this.mutate((db) => {
      const user = db.users.find((item) => item.id === id);
      if (!user) throw new Error(`User ${id} not found`);
      Object.assign(user, patch, { updatedAt: new Date().toISOString() });
      return user;
    });
  }

  async createSession(session: SessionRecord): Promise<void> {
    this.mutate((db) => {
      db.sessions.push(session);
    });
  }

  async findSessionByTokenHash(tokenHash: string): Promise<SessionRecord | null> {
    return readStore().sessions.find((session) => session.tokenHash === tokenHash) ?? null;
  }

  async deleteSession(id: string): Promise<void> {
    this.mutate((db) => {
      db.sessions = db.sessions.filter((session) => session.id !== id);
    });
  }

  async deleteSessionsForUser(userId: string, keepSessionId?: string): Promise<void> {
    this.mutate((db) => {
      db.sessions = db.sessions.filter(
        (session) =>
          session.userId !== userId || (keepSessionId ? session.id === keepSessionId : false)
      );
    });
  }

  async touchSession(id: string, lastSeenAt: string): Promise<void> {
    this.mutate((db) => {
      const session = db.sessions.find((item) => item.id === id);
      if (session) session.lastSeenAt = lastSeenAt;
    });
  }

  async pruneSessions(): Promise<void> {
    this.mutate((db) => {
      const now = Date.now();
      db.sessions = db.sessions.filter((session) => Date.parse(session.expiresAt) > now);
    });
  }

  async createPasswordReset(record: PasswordResetRecord): Promise<void> {
    this.mutate((db) => {
      db.passwordResetTokens = db.passwordResetTokens.filter((item) => item.userId !== record.userId);
      db.passwordResetTokens.push(record);
    });
  }

  async findPasswordResetByTokenHash(tokenHash: string): Promise<PasswordResetRecord | null> {
    return readStore().passwordResetTokens.find((item) => item.tokenHash === tokenHash) ?? null;
  }

  async markPasswordResetUsed(id: string, usedAt: string): Promise<void> {
    this.mutate((db) => {
      const record = db.passwordResetTokens.find((item) => item.id === id);
      if (record) record.usedAt = usedAt;
    });
  }

  async deletePasswordResetsForUser(userId: string): Promise<void> {
    this.mutate((db) => {
      db.passwordResetTokens = db.passwordResetTokens.filter((item) => item.userId !== userId);
    });
  }

  async getLoginAttempt(key: string): Promise<LoginAttemptRecord | null> {
    return readStore().loginAttempts.find((item) => item.key === key) ?? null;
  }

  async saveLoginAttempt(record: LoginAttemptRecord): Promise<void> {
    this.mutate((db) => {
      const existing = db.loginAttempts.find((item) => item.key === record.key);
      if (existing) {
        existing.count = record.count;
        existing.firstAt = record.firstAt;
        existing.lastAt = record.lastAt;
      } else {
        db.loginAttempts.push(record);
      }
    });
  }

  async deleteLoginAttempts(keys: string[]): Promise<void> {
    this.mutate((db) => {
      db.loginAttempts = db.loginAttempts.filter((item) => !keys.includes(item.key));
    });
  }

  async pruneLoginAttempts(cutoffIso: string): Promise<void> {
    this.mutate((db) => {
      db.loginAttempts = db.loginAttempts.filter(
        (item) => Date.parse(item.lastAt) > Date.parse(cutoffIso)
      );
    });
  }

  async addAudit(entry: AuditInput): Promise<void> {
    this.mutate((db) => {
      db.auditLogs.unshift({ id: `audit-${randomUUID()}`, createdAt: new Date().toISOString(), ...entry });
      if (db.auditLogs.length > 500) db.auditLogs.length = 500;
    });
  }

  async listAudit(limit: number): Promise<AuditLogRecord[]> {
    return readStore().auditLogs.slice(0, limit);
  }

  async getSetting<T>(key: string): Promise<T | null> {
    const value = readStore().settings[key];
    return (value as T) ?? null;
  }

  async setSetting(key: string, value: unknown | null): Promise<void> {
    this.mutate((db) => {
      if (value === null) delete db.settings[key];
      else db.settings[key] = value;
    });
  }
}
