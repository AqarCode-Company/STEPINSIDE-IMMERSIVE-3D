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
} from '../store.ts';

export interface BootstrapPayload {
  solutions: SolutionItem[];
  industries: IndustryItem[];
  caseStudies: CaseStudyItem[];
  models: Model3DAsset[];
  faqs: FAQItem[];
  cms: CmsSettings;
}

export interface CmsPatch {
  announcementVisible?: boolean;
  announcementText?: CmsSettings['announcementText'];
  heroHeadline?: CmsSettings['heroHeadline'];
  heroSubheadline?: CmsSettings['heroSubheadline'];
}

export interface LeadPatch {
  status?: LeadRecord['status'];
  assignedTo?: string;
  followUpDate?: string;
  note?: string;
  noteAuthor?: string;
}

export interface ProjectPatch {
  status?: ProjectRecord['status'];
  toggleMilestoneId?: string;
}

export interface AuditInput {
  actorId?: string;
  actorEmail?: string;
  action: string;
  entity: string;
  entityId?: string;
  ip?: string;
}

export interface AnalyticsEventInput {
  eventName: string;
  route: string;
  locale: string;
  deviceType: string;
  metadata?: Record<string, unknown>;
}

/**
 * Every persistence operation the application performs. The JSON implementation
 * backs local development; the Prisma implementation is used whenever
 * DATABASE_URL is configured. Routes never touch storage directly.
 */
export interface Repository {
  readonly kind: 'json' | 'postgres';

  /** Creates schema-level prerequisites that are not part of migrations. */
  init(): Promise<void>;

  // Public content
  getBootstrap(): Promise<BootstrapPayload>;
  getCms(): Promise<CmsSettings>;
  updateCms(patch: CmsPatch): Promise<CmsSettings>;

  // Leads
  listLeads(): Promise<LeadRecord[]>;
  createLead(lead: LeadRecord): Promise<LeadRecord>;
  updateLead(id: string, patch: LeadPatch): Promise<LeadRecord | null>;

  // Projects
  listProjects(): Promise<ProjectRecord[]>;
  createProject(project: ProjectRecord): Promise<ProjectRecord>;
  updateProject(id: string, patch: ProjectPatch): Promise<ProjectRecord | null>;

  // Quotations
  listQuotations(): Promise<QuotationRecord[]>;
  createQuotation(quotation: QuotationRecord): Promise<QuotationRecord>;
  updateQuotationStatus(
    id: string,
    status: QuotationRecord['status']
  ): Promise<QuotationRecord | null>;

  // 3D assets
  listModels(): Promise<Model3DAsset[]>;
  createModel(model: Model3DAsset): Promise<Model3DAsset>;
  updateModelStatus(id: string, status: Model3DAsset['status']): Promise<Model3DAsset | null>;

  // Analytics and newsletter
  recordEvent(event: AnalyticsEventInput): Promise<void>;
  analyticsSummary(): Promise<AnalyticsSummary>;
  addNewsletter(email: string, locale: string): Promise<void>;

  // Accounts
  countUsers(): Promise<number>;
  findUserByEmail(email: string): Promise<UserRecord | null>;
  findUserById(id: string): Promise<UserRecord | null>;
  listUsers(): Promise<UserRecord[]>;
  createUser(user: UserRecord): Promise<UserRecord>;
  updateUser(id: string, patch: Partial<UserRecord>): Promise<UserRecord>;

  // Sessions
  createSession(session: SessionRecord): Promise<void>;
  findSessionByTokenHash(tokenHash: string): Promise<SessionRecord | null>;
  deleteSession(id: string): Promise<void>;
  deleteSessionsForUser(userId: string, keepSessionId?: string): Promise<void>;
  touchSession(id: string, lastSeenAt: string): Promise<void>;
  pruneSessions(): Promise<void>;

  // Password recovery
  createPasswordReset(record: PasswordResetRecord): Promise<void>;
  findPasswordResetByTokenHash(tokenHash: string): Promise<PasswordResetRecord | null>;
  markPasswordResetUsed(id: string, usedAt: string): Promise<void>;
  deletePasswordResetsForUser(userId: string): Promise<void>;

  // Sign-in throttling
  getLoginAttempt(key: string): Promise<LoginAttemptRecord | null>;
  saveLoginAttempt(record: LoginAttemptRecord): Promise<void>;
  deleteLoginAttempts(keys: string[]): Promise<void>;
  pruneLoginAttempts(cutoffIso: string): Promise<void>;

  // Audit
  addAudit(entry: AuditInput): Promise<void>;
  listAudit(limit: number): Promise<AuditLogRecord[]>;

  // Operational settings (first-run setup token)
  getSetting<T>(key: string): Promise<T | null>;
  setSetting(key: string, value: unknown | null): Promise<void>;
}
