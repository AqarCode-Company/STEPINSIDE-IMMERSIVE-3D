import type { UserRoleKey } from '../store.ts';

export type Role = UserRoleKey;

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

export const ROLES: Role[] = ['OWNER', 'ADMIN', 'SALES', 'PROJECT', 'CONTENT', 'MEDIA', 'ANALYST'];

export const ROLE_LABELS: Record<Role, { en: string; ar: string }> = {
  OWNER: { en: 'Owner', ar: 'المالك' },
  ADMIN: { en: 'Administrator', ar: 'مدير النظام' },
  SALES: { en: 'Sales Manager', ar: 'مدير المبيعات' },
  PROJECT: { en: 'Project Manager', ar: 'مدير المشاريع' },
  CONTENT: { en: 'Content Editor', ar: 'محرر المحتوى' },
  MEDIA: { en: 'Media Manager', ar: 'مدير الأصول' },
  ANALYST: { en: 'Analyst', ar: 'محلل' },
};

const ALL_PERMISSIONS: Permission[] = [
  'leads:read',
  'leads:write',
  'projects:read',
  'projects:write',
  'quotations:read',
  'quotations:write',
  'models:read',
  'models:write',
  'cms:write',
  'analytics:read',
  'users:manage',
  'audit:read',
];

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  OWNER: ALL_PERMISSIONS,
  ADMIN: ALL_PERMISSIONS.filter((p) => p !== 'users:manage'),
  SALES: ['leads:read', 'leads:write', 'quotations:read', 'quotations:write', 'analytics:read'],
  PROJECT: ['projects:read', 'projects:write', 'models:read', 'models:write', 'quotations:read'],
  CONTENT: ['cms:write'],
  MEDIA: ['models:read', 'models:write'],
  ANALYST: ['analytics:read', 'leads:read', 'projects:read'],
};

export function isRole(value: unknown): value is Role {
  return typeof value === 'string' && (ROLES as string[]).includes(value);
}

export function permissionsFor(role: Role): Permission[] {
  return ROLE_PERMISSIONS[role] ?? [];
}

export function hasPermission(role: Role, permission: Permission): boolean {
  return permissionsFor(role).includes(permission);
}
