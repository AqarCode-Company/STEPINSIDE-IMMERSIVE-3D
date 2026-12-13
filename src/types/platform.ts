export type Locale = 'en' | 'ar';
export type ThemeMode = 'light' | 'dark' | 'system';

export type RouteView =
  | 'home'
  | 'solutions'
  | 'studio'
  | 'catalog'
  | 'pricing'
  | 'integrations'
  | 'industries'
  | 'case-studies'
  | 'about'
  | 'contact'
  | 'legal'
  | 'admin'
  | 'not-found';

export type LeadStatus =
  | 'NEW'
  | 'CONTACTED'
  | 'QUALIFIED'
  | 'PROPOSAL'
  | 'NEGOTIATION'
  | 'WON'
  | 'LOST';

export type ProjectStatus =
  | 'DISCOVERY'
  | 'MODELING'
  | 'REVIEW'
  | 'STAGING'
  | 'LIVE';

/** Roles enforced by the server. The browser only displays them. */
export type Role = 'OWNER' | 'ADMIN' | 'SALES' | 'PROJECT' | 'CONTENT' | 'MEDIA' | 'ANALYST';

export type Permission =
  | 'leads:read'
  | 'leads:write'
  | 'projects:read'
  | 'projects:write'
  | 'quotations:read'
  | 'quotations:write'
  | 'models:read'
  | 'models:write'
  | 'cms:write'
  | 'analytics:read'
  | 'users:manage'
  | 'audit:read';

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  isActive: boolean;
  createdAt: string;
  lastLoginAt?: string;
  permissions: Permission[];
}

export interface AuditEntry {
  id: string;
  actorEmail?: string;
  action: string;
  entity: string;
  entityId?: string;
  ip?: string;
  createdAt: string;
}

export interface BilingualText {
  en: string;
  ar: string;
}

export interface SolutionItem {
  slug: string;
  index: string;
  title: BilingualText;
  summary: BilingualText;
  problem: BilingualText;
  solution: BilingualText;
  howItWorks: BilingualText[];
  platforms: string[];
  integrations: string[];
  useCases: BilingualText[];
  imageUrl: string;
  demoModelId: 'armchair' | 'villa' | 'floorplan' | 'kiosk';
  verificationNote: BilingualText;
}

export interface IndustryItem {
  slug: string;
  name: BilingualText;
  focus: BilingualText;
  deliverables: BilingualText[];
  recommendedModel: 'armchair' | 'villa' | 'floorplan' | 'kiosk';
}

export interface CaseStudyItem {
  id: string;
  slug: string;
  title: BilingualText;
  industry: BilingualText;
  isSampleDemo: boolean;
  status: 'PUBLISHED' | 'REVIEW' | 'DRAFT';
  challenge: BilingualText;
  solution: BilingualText;
  technologies: string[];
  outcomeNote: BilingualText;
  imageUrl: string;
  modelId: 'armchair' | 'villa' | 'floorplan' | 'kiosk';
}

export interface Model3DAsset {
  id: string;
  name: string;
  slug: string;
  category: string;
  modelType: 'armchair' | 'villa' | 'floorplan' | 'kiosk';
  format: 'GLB' | 'glTF' | 'USDZ';
  fileSizeKb: number;
  polyCount: number;
  compressionStatus: 'DRACO_OPTIMIZED' | 'KTX2_READY' | 'SOURCE_RAW';
  version: string;
  status: 'PUBLISHED' | 'REVIEW' | 'DRAFT';
  updatedAt: string;
  /** Object-storage key for the binary (GLB/glTF/USDZ), when one was uploaded. */
  objectKey?: string;
  thumbnailUrl?: string;
}

export interface LeadRecord {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  country: string;
  industry: string;
  inquiryType: string;
  serviceOfInterest: string;
  budgetRange?: string;
  timeline: string;
  projectDescription: string;
  attachmentName?: string;
  source: string;
  status: LeadStatus;
  score: number;
  assignedTo: string;
  followUpDate: string;
  notes: string[];
  createdAt: string;
}

export interface ProjectMilestone {
  id: string;
  title: string;
  dueDate: string;
  completed: boolean;
}

export interface ProjectRecord {
  id: string;
  title: string;
  client: string;
  type: string;
  scope: string;
  status: ProjectStatus;
  assignee: string;
  deadline: string;
  milestones: ProjectMilestone[];
}

export interface QuotationItem {
  description: string;
  quantity: number;
  unitPrice: number;
}

export interface QuotationRecord {
  id: string;
  code: string;
  clientName: string;
  company: string;
  currency: 'EGP' | 'USD' | 'SAR';
  status: 'DRAFT' | 'SENT' | 'APPROVED';
  validUntil: string;
  items: QuotationItem[];
  createdAt: string;
}

export interface FAQItem {
  id: string;
  question: BilingualText;
  answer: BilingualText;
}

export interface CmsSettings {
  announcementVisible: boolean;
  announcementText: BilingualText;
  heroHeadline: BilingualText;
  heroSubheadline: BilingualText;
  contactEmail: string;
  supportEmail: string;
  headquarters: BilingualText;
  linkedinUrl: string;
}

export interface AnalyticsSummary {
  totalEvents: number;
  countsByEvent: Record<string, number>;
  deviceBreakdown: Record<string, number>;
  recentEvents: Array<{
    id: string;
    eventName: string;
    route: string;
    locale: string;
    deviceType: string;
    createdAt: string;
  }>;
}
