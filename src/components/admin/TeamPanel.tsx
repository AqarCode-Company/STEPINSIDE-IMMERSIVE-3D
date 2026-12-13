import React, { useCallback, useEffect, useState } from 'react';
import { Loader2, UserPlus } from 'lucide-react';
import { useApp } from '../../contexts/AppContext';
import { ApiError, apiFetch } from '../../services/api';
import { Card, FormField, PrimaryButton, Select, SkeletonBlock, StatusLabel, TextInput } from '../ui';
import type { AuthUser, Role } from '../../types/platform';

const ROLE_OPTIONS: Array<{ value: Role; label: string; description: string }> = [
  { value: 'OWNER', label: 'Owner', description: 'Full access, including accounts and audit log' },
  { value: 'ADMIN', label: 'Administrator', description: 'Everything except account management' },
  { value: 'SALES', label: 'Sales', description: 'Leads, quotations and analytics' },
  { value: 'PROJECT', label: 'Project manager', description: 'Projects, 3D assets and read-only quotations' },
  { value: 'CONTENT', label: 'Content editor', description: 'CMS content only' },
  { value: 'MEDIA', label: 'Media manager', description: '3D asset library only' },
  { value: 'ANALYST', label: 'Analyst', description: 'Read-only analytics, leads and projects' },
];

export const TeamPanel: React.FC = () => {
  const { auth, pushToast } = useApp();
  const [users, setUsers] = useState<AuthUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ fullName: '', email: '', role: 'SALES' as Role, password: '' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiFetch<{ users: AuthUser[] }>('/api/auth/users');
      setUsers(data.users);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not load accounts.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const createUser = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await apiFetch('/api/auth/users', { method: 'POST', body: form });
      pushToast('success', `Account created for ${form.email}`);
      setForm({ fullName: '', email: '', role: 'SALES', password: '' });
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not create the account.');
    } finally {
      setBusy(false);
    }
  };

  const patchUser = async (id: string, patch: { role?: Role; isActive?: boolean }) => {
    setError(null);
    try {
      await apiFetch(`/api/auth/users/${id}`, { method: 'PATCH', body: patch });
      await load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not update the account.');
    }
  };

  return (
    <div className="space-y-6">
      <Card className="space-y-4">
        <div className="flex items-center gap-2">
          <UserPlus className="w-4 h-4 text-blue-600" />
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">Add a team member</h2>
        </div>
        <form className="grid grid-cols-1 sm:grid-cols-2 gap-4" onSubmit={createUser}>
          <FormField label="Full name" htmlFor="team-name" required>
            <TextInput
              id="team-name"
              required
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            />
          </FormField>
          <FormField label="Work email" htmlFor="team-email" required>
            <TextInput
              id="team-email"
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </FormField>
          <FormField label="Role" htmlFor="team-role" required>
            <Select
              id="team-role"
              value={form.role}
              onChange={(role) => setForm({ ...form, role })}
              options={ROLE_OPTIONS.map((option) => ({
                value: option.value,
                label: option.label,
                description: option.description,
              }))}
              ariaLabel="Role"
            />
          </FormField>
          <FormField
            label="Temporary password"
            htmlFor="team-password"
            required
            hint="At least 12 characters with letters and numbers. They can change it after signing in."
          >
            <TextInput
              id="team-password"
              type="password"
              autoComplete="new-password"
              required
              minLength={12}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
          </FormField>
          <div className="sm:col-span-2">
            <PrimaryButton type="submit" disabled={busy}>
              {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              {busy ? 'Creating...' : 'Create account'}
            </PrimaryButton>
          </div>
        </form>
        {error && (
          <p role="alert" className="rounded-lg bg-red-50 dark:bg-red-950/40 px-3 py-2 text-xs text-red-700 dark:text-red-300">
            {error}
          </p>
        )}
      </Card>

      <Card className="space-y-4">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white">Accounts</h2>
        {loading ? (
          <SkeletonBlock className="h-40" />
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {users.map((user) => (
              <div key={user.id} className="flex flex-col sm:flex-row sm:items-center gap-3 py-3">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                    {user.fullName}
                    {user.id === auth?.id ? ' (you)' : ''}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{user.email}</p>
                  <p className="text-[11px] text-slate-400 dark:text-slate-500">
                    {user.lastLoginAt ? `Last sign-in ${new Date(user.lastLoginAt).toLocaleString()}` : 'Never signed in'}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusLabel label={user.isActive ? 'Active' : 'Disabled'} tone={user.isActive ? 'success' : 'neutral'} />
                  <div className="w-40">
                    <Select
                      value={user.role}
                      onChange={(role) => void patchUser(user.id, { role })}
                      options={ROLE_OPTIONS.map((option) => ({ value: option.value, label: option.label }))}
                      size="sm"
                      ariaLabel={`Role for ${user.email}`}
                    />
                  </div>
                  <button
                    type="button"
                    className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline disabled:opacity-40"
                    disabled={user.id === auth?.id}
                    onClick={() => void patchUser(user.id, { isActive: !user.isActive })}
                  >
                    {user.isActive ? 'Disable' : 'Enable'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
};
