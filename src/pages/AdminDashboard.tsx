import React, { Suspense, lazy, useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Box,
  Briefcase,
  CheckSquare,
  Download,
  Eye,
  FileText,
  LayoutDashboard,
  MoreHorizontal,
  Plus,
  RefreshCw,
  LogOut,
  Settings,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import {
  Breadcrumb,
  Card,
  DataTable,
  Drawer,
  DropdownMenu,
  FormField,
  Modal,
  PrimaryButton,
  ProgressBar,
  SearchInput,
  SecondaryButton,
  SegmentedControl,
  Select,
  SkeletonBlock,
  StatCard,
  StatusLabel,
  Switch,
  Textarea,
  TextInput,
} from '../components/ui';
import { AdminAuthGate } from '../components/admin/AdminAuthGate';
import { TeamPanel } from '../components/admin/TeamPanel';
import { AssetUpload } from '../components/admin/AssetUpload';
import type {
  AnalyticsSummary,
  LeadRecord,
  LeadStatus,
  Model3DAsset,
  Permission,
  Role,
  ProjectRecord,
  ProjectStatus,
  QuotationRecord,
} from '../types/platform';

const ModelViewer = lazy(() => import('../three/ModelViewer').then((m) => ({ default: m.ModelViewer })));

type AdminTab = 'overview' | 'crm' | 'projects' | 'quotations' | 'assets' | 'cms' | 'analytics' | 'team';

/**
 * Each console tab maps to the server permission that guards its API calls.
 * Hiding a tab is a convenience only: the API refuses the request either way.
 */
const TAB_PERMISSIONS: Record<Exclude<AdminTab, 'overview'>, Permission> = {
  crm: 'leads:read',
  projects: 'projects:read',
  quotations: 'quotations:read',
  assets: 'models:read',
  cms: 'cms:write',
  analytics: 'analytics:read',
  team: 'users:manage',
};

const ROLE_LABELS: Record<Role, string> = {
  OWNER: 'Owner',
  ADMIN: 'Administrator',
  SALES: 'Sales',
  PROJECT: 'Project manager',
  CONTENT: 'Content editor',
  MEDIA: 'Media manager',
  ANALYST: 'Analyst',
};

const LEAD_STATUSES: LeadStatus[] = ['NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL', 'NEGOTIATION', 'WON', 'LOST'];
const PROJECT_STATUSES: ProjectStatus[] = ['DISCOVERY', 'MODELING', 'REVIEW', 'STAGING', 'LIVE'];

export const AdminDashboard: React.FC = () => {
  const { authReady, auth } = useApp();

  if (!authReady) {
    return (
      <div className="max-w-7xl mx-auto p-8">
        <SkeletonBlock className="h-[520px]" />
      </div>
    );
  }
  if (!auth) return <AdminAuthGate />;
  return <AdminConsole />;
};

const AdminConsole: React.FC = () => {
  const {
    locale,
    auth,
    logout,
    hasPermission,
    navigate,
    bootstrap,
    refreshBootstrap,
    pushToast,
    t,
  } = useApp();

  const allowedTabs = useMemo<AdminTab[]>(() => {
    const tabs: AdminTab[] = [];
    const canSeeOverview =
      hasPermission('leads:read') ||
      hasPermission('projects:read') ||
      hasPermission('models:read') ||
      hasPermission('analytics:read');
    if (canSeeOverview) tabs.push('overview');
    (Object.keys(TAB_PERMISSIONS) as Array<Exclude<AdminTab, 'overview'>>).forEach((tab) => {
      if (hasPermission(TAB_PERMISSIONS[tab])) tabs.push(tab);
    });
    return tabs;
  }, [hasPermission]);

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');

  const [loading, setLoading] = useState(true);
  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [quotations, setQuotations] = useState<QuotationRecord[]>([]);
  const [models, setModels] = useState<Model3DAsset[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);

  // Filters & interactive overlays
  const [leadFilter, setLeadFilter] = useState<string>('ALL');
  const [leadSearch, setLeadSearch] = useState('');
  const [selectedLead, setSelectedLead] = useState<LeadRecord | null>(null);
  const [noteInput, setNoteInput] = useState('');
  const [previewModel, setPreviewModel] = useState<Model3DAsset | null>(null);

  // Create forms
  const [newProjectOpen, setNewProjectOpen] = useState(false);
  const [projForm, setProjForm] = useState({
    title: '',
    client: '',
    type: 'AR for E-Commerce',
    scope: '',
    assignee: '3D Production Lead',
    deadline: '2027-02-01',
  });

  const [newQuoteOpen, setNewQuoteOpen] = useState(false);
  const [quoteForm, setQuoteForm] = useState({
    clientName: '',
    company: '',
    currency: 'EGP' as 'EGP' | 'USD' | 'SAR',
    validUntil: '2027-02-15',
    itemDescription: '3D Product Modeling & WebAR Integration',
    quantity: 10,
    unitPrice: 2500,
  });

  const [newAssetOpen, setNewAssetOpen] = useState(false);
  const [assetForm, setAssetForm] = useState({
    name: '',
    category: 'AR E-Commerce',
    modelType: 'armchair' as 'armchair' | 'villa' | 'floorplan' | 'kiosk',
    format: 'GLB' as 'GLB' | 'glTF' | 'USDZ',
    fileSizeKb: 1650,
    polyCount: 22400,
    compressionStatus: 'DRACO_OPTIMIZED' as 'DRACO_OPTIMIZED' | 'KTX2_READY' | 'SOURCE_RAW',
  });

  // CMS Draft state
  const [cmsDraft, setCmsDraft] = useState({
    announcementVisible: bootstrap?.cms.announcementVisible ?? true,
    announcementEn: bootstrap?.cms.announcementText.en ?? '',
    announcementAr: bootstrap?.cms.announcementText.ar ?? '',
    heroHeadlineEn: bootstrap?.cms.heroHeadline.en ?? '',
    heroHeadlineAr: bootstrap?.cms.heroHeadline.ar ?? '',
    heroSubEn: bootstrap?.cms.heroSubheadline.en ?? '',
    heroSubAr: bootstrap?.cms.heroSubheadline.ar ?? '',
  });

  useEffect(() => {
    if (bootstrap?.cms) {
      setCmsDraft({
        announcementVisible: bootstrap.cms.announcementVisible,
        announcementEn: bootstrap.cms.announcementText.en,
        announcementAr: bootstrap.cms.announcementText.ar,
        heroHeadlineEn: bootstrap.cms.heroHeadline.en,
        heroHeadlineAr: bootstrap.cms.heroHeadline.ar,
        heroSubEn: bootstrap.cms.heroSubheadline.en,
        heroSubAr: bootstrap.cms.heroSubheadline.ar,
      });
    }
  }, [bootstrap]);

  useEffect(() => {
    if (!allowedTabs.includes(activeTab)) {
      setActiveTab(allowedTabs[0] ?? 'overview');
    }
  }, [activeTab, allowedTabs]);

  const loadAllData = useCallback(async () => {
    setLoading(true);
    try {
      const [lRes, pRes, qRes, mRes, aRes] = await Promise.all([
        fetch('/api/leads'),
        fetch('/api/projects'),
        fetch('/api/quotations'),
        fetch('/api/models'),
        fetch('/api/analytics/summary'),
      ]);
      if (lRes.ok) setLeads(((await lRes.json()) as { leads: LeadRecord[] }).leads);
      if (pRes.ok) setProjects(((await pRes.json()) as { projects: ProjectRecord[] }).projects);
      if (qRes.ok) setQuotations(((await qRes.json()) as { quotations: QuotationRecord[] }).quotations);
      if (mRes.ok) setModels(((await mRes.json()) as { models: Model3DAsset[] }).models);
      if (aRes.ok) setAnalytics((await aRes.json()) as AnalyticsSummary);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAllData();
  }, [loadAllData]);

  const filteredLeads = useMemo(() => {
    return leads.filter((l) => {
      if (leadFilter !== 'ALL' && l.status !== leadFilter) return false;
      if (leadSearch.trim()) {
        const q = leadSearch.toLowerCase();
        return (
          l.name.toLowerCase().includes(q) ||
          l.company.toLowerCase().includes(q) ||
          l.serviceOfInterest.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [leads, leadFilter, leadSearch]);

  const handleUpdateLeadStatus = async (leadId: string, status: LeadStatus) => {
    const res = await fetch(`/api/leads/${leadId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const { lead } = (await res.json()) as { lead: LeadRecord };
      setLeads((prev) => prev.map((item) => (item.id === leadId ? lead : item)));
      if (selectedLead?.id === leadId) setSelectedLead(lead);
      pushToast('success', `Lead moved to ${status}`);
    }
  };

  const handleAddLeadNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead || !noteInput.trim()) return;
    const res = await fetch(`/api/leads/${selectedLead.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ note: noteInput.trim() }),
    });
    if (res.ok) {
      const { lead } = (await res.json()) as { lead: LeadRecord };
      setLeads((prev) => prev.map((item) => (item.id === lead.id ? lead : item)));
      setSelectedLead(lead);
      setNoteInput('');
      pushToast('success', 'Note added to lead activity log');
    }
  };

  const handleExportLeadsCsv = () => {
    const header = ['Name', 'Company', 'Email', 'Country', 'Service', 'Score', 'Status'].join(',');
    const rows = filteredLeads.map((l) =>
      [l.name, l.company, l.email, l.country, l.serviceOfInterest, l.score, l.status]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(',')
    );
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `stepinside-leads-${leadFilter.toLowerCase()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('info', `Exported ${filteredLeads.length} leads as CSV`);
  };

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/projects', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(projForm),
    });
    if (res.ok) {
      const { project } = (await res.json()) as { project: ProjectRecord };
      setProjects((prev) => [project, ...prev]);
      setNewProjectOpen(false);
      setProjForm({
        title: '',
        client: '',
        type: 'AR for E-Commerce',
        scope: '',
        assignee: '3D Production Lead',
        deadline: '2027-02-01',
      });
      pushToast('success', 'Project created');
    } else {
      pushToast('error', 'Please fill out all project fields');
    }
  };

  const handleToggleMilestone = async (projectId: string, milestoneId: string) => {
    const res = await fetch(`/api/projects/${projectId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ toggleMilestoneId: milestoneId }),
    });
    if (res.ok) {
      const { project } = (await res.json()) as { project: ProjectRecord };
      setProjects((prev) => prev.map((p) => (p.id === projectId ? project : p)));
    }
  };

  const handleProjectStatusChange = async (projectId: string, status: ProjectStatus) => {
    const res = await fetch(`/api/projects/${projectId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const { project } = (await res.json()) as { project: ProjectRecord };
      setProjects((prev) => prev.map((p) => (p.id === projectId ? project : p)));
      pushToast('success', `Project updated to ${status}`);
    }
  };

  const handleCreateQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/quotations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        clientName: quoteForm.clientName,
        company: quoteForm.company,
        currency: quoteForm.currency,
        validUntil: quoteForm.validUntil,
        items: [
          {
            description: quoteForm.itemDescription,
            quantity: Number(quoteForm.quantity),
            unitPrice: Number(quoteForm.unitPrice),
          },
        ],
      }),
    });
    if (res.ok) {
      const { quotation } = (await res.json()) as { quotation: QuotationRecord };
      setQuotations((prev) => [quotation, ...prev]);
      setNewQuoteOpen(false);
      pushToast('success', `Quotation ${quotation.code} generated`);
    } else {
      pushToast('error', 'Please verify quotation fields');
    }
  };

  const handleUpdateQuotationStatus = async (id: string, status: QuotationRecord['status']) => {
    const res = await fetch(`/api/quotations/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const { quotation } = (await res.json()) as { quotation: QuotationRecord };
      setQuotations((prev) => prev.map((q) => (q.id === id ? quotation : q)));
      pushToast('success', `Quotation ${quotation.code} set to ${status}`);
    }
  };

  const handleExportQuotations = (format: 'csv' | 'json') => {
    if (format === 'json') {
      const blob = new Blob([JSON.stringify(quotations, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'stepinside-quotations.json';
      a.click();
      URL.revokeObjectURL(url);
    } else {
      const header = ['Code', 'Company', 'Client', 'Currency', 'Total', 'Status', 'ValidUntil'].join(',');
      const rows = quotations.map((q) => {
        const total = q.items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0);
        return [q.code, q.company, q.clientName, q.currency, total, q.status, q.validUntil]
          .map((v) => `"${String(v).replace(/"/g, '""')}"`)
          .join(',');
      });
      const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'stepinside-quotations.csv';
      a.click();
      URL.revokeObjectURL(url);
    }
    pushToast('info', `Exported ${quotations.length} quotations as ${format.toUpperCase()}`);
  };

  const handleRegisterAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/models', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(assetForm),
    });
    if (res.ok) {
      const { model } = (await res.json()) as { model: Model3DAsset };
      setModels((prev) => [model, ...prev]);
      setNewAssetOpen(false);
      setAssetForm({ ...assetForm, name: '' });
      pushToast('success', `Registered 3D asset ${model.name}`);
    } else {
      pushToast('error', 'Please enter a valid asset name');
    }
  };

  const handleToggleModelStatus = async (model: Model3DAsset, status: Model3DAsset['status']) => {
    const res = await fetch(`/api/models/${model.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      const updated = ((await res.json()) as { model: Model3DAsset }).model;
      setModels((prev) => prev.map((m) => (m.id === model.id ? updated : m)));
      pushToast('success', `Asset status set to ${status}`);
    }
  };

  const handleSaveCms = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/cms', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        announcementVisible: cmsDraft.announcementVisible,
        announcementText: { en: cmsDraft.announcementEn, ar: cmsDraft.announcementAr },
        heroHeadline: { en: cmsDraft.heroHeadlineEn, ar: cmsDraft.heroHeadlineAr },
        heroSubheadline: { en: cmsDraft.heroSubEn, ar: cmsDraft.heroSubAr },
      }),
    });
    if (res.ok) {
      await refreshBootstrap();
      pushToast('success', 'CMS changes published to live storefront');
    }
  };

  const storageMb = useMemo(
    () => (models.reduce((acc, m) => acc + m.fileSizeKb, 0) / 1024).toFixed(2),
    [models]
  );

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: locale === 'ar' ? 'نظرة عامة' : 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'crm', label: locale === 'ar' ? 'إدارة العملاء CRM' : 'CRM & Leads', icon: <Users className="w-4 h-4" /> },
    { id: 'projects', label: locale === 'ar' ? 'المشاريع' : 'Projects', icon: <Briefcase className="w-4 h-4" /> },
    { id: 'quotations', label: locale === 'ar' ? 'عروض الأسعار' : 'Quotations', icon: <FileText className="w-4 h-4" /> },
    { id: 'assets', label: locale === 'ar' ? 'أصول 3D' : '3D Assets', icon: <Box className="w-4 h-4" /> },
    { id: 'cms', label: locale === 'ar' ? 'إدارة المحتوى' : 'CMS', icon: <Settings className="w-4 h-4" /> },
    { id: 'analytics', label: locale === 'ar' ? 'التحليلات' : 'Analytics', icon: <BarChart3 className="w-4 h-4" /> },
    { id: 'team', label: locale === 'ar' ? 'الفريق والصلاحيات' : 'Team & Access', icon: <ShieldCheck className="w-4 h-4" /> },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
        <div>
          <Breadcrumb items={[{ label: t.nav.home, onClick: () => navigate('home') }, { label: t.nav.admin }]} />
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            {locale === 'ar' ? 'لوحة عمليات StepInside' : 'StepInside Operations Console'}
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-end">
            <p className="text-sm font-semibold text-slate-900 dark:text-white">{auth?.fullName}</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {auth ? ROLE_LABELS[auth.role] : ''} · {auth?.email}
            </p>
          </div>
          <SecondaryButton
            size="sm"
            onClick={() => {
              void logout();
            }}
          >
            <LogOut className="w-4 h-4" />
            {locale === 'ar' ? 'خروج' : 'Sign out'}
          </SecondaryButton>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Sidebar Navigation */}
        <aside className="lg:col-span-3 space-y-1">
          {navItems.map((item) => {
            const permitted = allowedTabs.includes(item.id);
            if (!permitted) return null;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                  activeTab === item.id
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-900'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Main Workspace */}
        <div className="lg:col-span-9 space-y-6">
          {loading ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <SkeletonBlock className="h-24" />
                <SkeletonBlock className="h-24" />
                <SkeletonBlock className="h-24" />
                <SkeletonBlock className="h-24" />
              </div>
              <SkeletonBlock className="h-72" />
            </div>
          ) : (
            <>
              {/* OVERVIEW TAB */}
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                    {hasPermission('leads:read') && <StatCard label="Total Leads" value={leads.length} />}
                    {hasPermission('projects:read') && <StatCard label="Active Projects" value={projects.length} />}
                    {hasPermission('models:read') && (
                      <StatCard label={`3D Assets (${storageMb} MB)`} value={models.length} />
                    )}
                    {hasPermission('analytics:read') && (
                      <StatCard label="Tracked Events" value={analytics?.totalEvents ?? 0} />
                    )}
                  </div>

                  {/* Service Interest Breakdown (Computed from real leads) */}
                  {hasPermission('leads:read') && (
                  <Card className="space-y-4">
                    <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                      Service Interest Distribution (Live CRM)
                    </h2>
                    <div className="space-y-3">
                      {Object.entries(
                        leads.reduce<Record<string, number>>((acc, l) => {
                          acc[l.serviceOfInterest] = (acc[l.serviceOfInterest] || 0) + 1;
                          return acc;
                        }, {})
                      ).map(([service, count]) => (
                        <ProgressBar
                          key={service}
                          label={service}
                          value={count}
                          max={leads.length || 1}
                          valueLabel={`${count} (${leads.length ? Math.round((count / leads.length) * 100) : 0}%)`}
                        />
                      ))}
                    </div>
                  </Card>
                  )}
                </div>
              )}

              {/* CRM PIPELINE TAB */}
              {activeTab === 'crm' && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <SearchInput
                      value={leadSearch}
                      onChange={setLeadSearch}
                      placeholder="Search leads by name, company, or service..."
                      className="flex-1 min-w-[220px]"
                    />

                    <div className="flex items-center gap-2 max-w-full">
                      <SegmentedControl
                        size="xs"
                        value={leadFilter}
                        onChange={setLeadFilter}
                        ariaLabel="Lead status filter"
                        options={(['ALL', ...LEAD_STATUSES] as string[]).map((st) => ({
                          value: st,
                          label: st,
                        }))}
                      />

                      <DropdownMenu
                        size="sm"
                        triggerLabel="Actions"
                        triggerIcon={<MoreHorizontal className="w-3.5 h-3.5" />}
                        items={[
                          {
                            id: 'export-csv',
                            label: 'Export Filtered CSV',
                            icon: <Download className="w-3.5 h-3.5" />,
                            onSelect: handleExportLeadsCsv,
                          },
                          {
                            id: 'refresh-crm',
                            label: 'Refresh CRM Data',
                            icon: <RefreshCw className="w-3.5 h-3.5" />,
                            onSelect: () => void loadAllData(),
                          },
                          {
                            id: 'reset-filters',
                            label: 'Reset Filters',
                            dividerBefore: true,
                            onSelect: () => {
                              setLeadFilter('ALL');
                              setLeadSearch('');
                            },
                          },
                        ]}
                      />
                    </div>
                  </div>

                  <DataTable
                    data={filteredLeads}
                    keyExtractor={(lead) => lead.id}
                    onRowClick={(lead) => setSelectedLead(lead)}
                    emptyTitle="No matching leads"
                    emptyDescription="Adjust your pipeline filter or submit a new inquiry from the Contact form."
                    columns={[
                      {
                        key: 'lead',
                        header: 'Lead & Company',
                        sortValue: (l) => l.name,
                        render: (lead) => (
                          <div>
                            <div className="font-semibold text-slate-900 dark:text-white">{lead.name}</div>
                            <div className="text-slate-500">{lead.company}</div>
                          </div>
                        ),
                      },
                      {
                        key: 'service',
                        header: 'Service',
                        sortValue: (l) => l.serviceOfInterest,
                        render: (lead) => (
                          <span className="text-slate-700 dark:text-slate-300">{lead.serviceOfInterest}</span>
                        ),
                      },
                      {
                        key: 'country',
                        header: 'Country',
                        sortValue: (l) => l.country,
                        render: (lead) => <span className="text-slate-500">{lead.country}</span>,
                      },
                      {
                        key: 'score',
                        header: 'Score',
                        align: 'end',
                        sortValue: (l) => l.score,
                        cellClassName: 'font-mono tabular-nums font-semibold',
                        render: (lead) => lead.score,
                      },
                      {
                        key: 'status',
                        header: 'Status',
                        render: (lead) => (
                          <div onClick={(e) => e.stopPropagation()} className="w-36">
                            <Select
                              size="sm"
                              align="end"
                              ariaLabel={`Status for ${lead.name}`}
                              value={lead.status}
                              onChange={(st) => handleUpdateLeadStatus(lead.id, st as LeadStatus)}
                              options={LEAD_STATUSES.map((s) => ({ value: s, label: s }))}
                            />
                          </div>
                        ),
                      },
                    ]}
                  />
                </div>
              )}

              {/* PROJECTS TAB */}
              {activeTab === 'projects' && (
                <div className="space-y-5">
                  <div className="flex justify-between items-center">
                    <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                      Active Client Projects & Milestones
                    </h2>
                    <PrimaryButton type="button" size="sm" onClick={() => setNewProjectOpen((o) => !o)}>
                      <Plus className="w-4 h-4" />
                      <span>New Project</span>
                    </PrimaryButton>
                  </div>

                  {newProjectOpen && (
                    <Card padding="sm">
                      <form onSubmit={handleCreateProject} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <TextInput
                          required
                          size="sm"
                          placeholder="Project title"
                          value={projForm.title}
                          onChange={(e) => setProjForm({ ...projForm, title: e.target.value })}
                        />
                        <TextInput
                          required
                          size="sm"
                          placeholder="Client name"
                          value={projForm.client}
                          onChange={(e) => setProjForm({ ...projForm, client: e.target.value })}
                        />
                        <Select
                          size="sm"
                          value={projForm.type}
                          ariaLabel="Project type"
                          onChange={(val) => setProjForm({ ...projForm, type: val })}
                          options={[
                            { value: 'AR for E-Commerce', label: 'AR for E-Commerce' },
                            { value: '3D Product Viewer', label: '3D Product Viewer' },
                            { value: '2D to 3D Converter', label: '2D to 3D Converter' },
                            { value: 'Interactive Real Estate', label: 'Interactive Real Estate' },
                          ]}
                        />
                        <TextInput
                          size="sm"
                          type="date"
                          value={projForm.deadline}
                          onChange={(e) => setProjForm({ ...projForm, deadline: e.target.value })}
                        />
                        <TextInput
                          required
                          size="sm"
                          placeholder="Scope summary"
                          value={projForm.scope}
                          onChange={(e) => setProjForm({ ...projForm, scope: e.target.value })}
                          containerClassName="sm:col-span-2"
                        />
                        <div className="sm:col-span-2 flex justify-end gap-2">
                          <SecondaryButton type="button" size="sm" onClick={() => setNewProjectOpen(false)}>
                            Cancel
                          </SecondaryButton>
                          <PrimaryButton type="submit" size="sm">
                            Create Project
                          </PrimaryButton>
                        </div>
                      </form>
                    </Card>
                  )}

                  <div className="space-y-4">
                    {projects.map((proj) => {
                      const doneCount = proj.milestones.filter((m) => m.completed).length;
                      return (
                        <Card key={proj.id} className="space-y-4">
                          <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                              <h3 className="text-base font-bold text-slate-900 dark:text-white">{proj.title}</h3>
                              <p className="text-xs text-slate-500">
                                {proj.client} · {proj.type} · Due {proj.deadline}
                              </p>
                            </div>
                            <div className="w-36">
                              <Select
                                size="sm"
                                align="end"
                                ariaLabel={`Status for ${proj.title}`}
                                value={proj.status}
                                onChange={(st) => handleProjectStatusChange(proj.id, st as ProjectStatus)}
                                options={PROJECT_STATUSES.map((s) => ({ value: s, label: s }))}
                              />
                            </div>
                          </div>

                          <p className="text-sm text-slate-600 dark:text-slate-400">{proj.scope}</p>

                          <ProgressBar
                            label="Milestone Completion"
                            value={doneCount}
                            max={proj.milestones.length || 1}
                            valueLabel={`${doneCount}/${proj.milestones.length}`}
                          />

                          <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                            {proj.milestones.map((ms) => (
                              <button
                                key={ms.id}
                                type="button"
                                onClick={() => handleToggleMilestone(proj.id, ms.id)}
                                className="w-full flex items-center justify-between text-xs py-1 text-start hover:text-blue-600 cursor-pointer"
                              >
                                <span className="flex items-center gap-2">
                                  <CheckSquare
                                    className={`w-4 h-4 ${ms.completed ? 'text-emerald-600' : 'text-slate-400'}`}
                                  />
                                  <span className={ms.completed ? 'line-through text-slate-400' : ''}>{ms.title}</span>
                                </span>
                                <span className="font-mono text-slate-400 tabular-nums">{ms.dueDate}</span>
                              </button>
                            ))}
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* QUOTATIONS TAB */}
              {activeTab === 'quotations' && (
                <div className="space-y-5">
                  <div className="flex flex-wrap justify-between items-center gap-3">
                    <h2 className="text-base font-semibold text-slate-900 dark:text-white">Quotations</h2>
                    <div className="flex items-center gap-2">
                      <DropdownMenu
                        size="sm"
                        triggerLabel="Export"
                        triggerIcon={<Download className="w-3.5 h-3.5" />}
                        items={[
                          {
                            id: 'export-quotes-csv',
                            label: 'Export Quotations CSV',
                            icon: <Download className="w-3.5 h-3.5" />,
                            onSelect: () => handleExportQuotations('csv'),
                          },
                          {
                            id: 'export-quotes-json',
                            label: 'Export Quotations JSON',
                            icon: <FileText className="w-3.5 h-3.5" />,
                            onSelect: () => handleExportQuotations('json'),
                          },
                        ]}
                      />
                      <PrimaryButton type="button" size="sm" onClick={() => setNewQuoteOpen((o) => !o)}>
                        <Plus className="w-4 h-4" />
                        <span>Create Quotation</span>
                      </PrimaryButton>
                    </div>
                  </div>

                  {newQuoteOpen && (
                    <Card padding="sm">
                      <form onSubmit={handleCreateQuote} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <TextInput
                          required
                          size="sm"
                          placeholder="Client contact name"
                          value={quoteForm.clientName}
                          onChange={(e) => setQuoteForm({ ...quoteForm, clientName: e.target.value })}
                        />
                        <TextInput
                          required
                          size="sm"
                          placeholder="Company"
                          value={quoteForm.company}
                          onChange={(e) => setQuoteForm({ ...quoteForm, company: e.target.value })}
                        />
                        <Select
                          size="sm"
                          ariaLabel="Currency"
                          value={quoteForm.currency}
                          onChange={(val) =>
                            setQuoteForm({ ...quoteForm, currency: val as 'EGP' | 'USD' | 'SAR' })
                          }
                          options={[
                            { value: 'EGP', label: 'EGP' },
                            { value: 'USD', label: 'USD' },
                            { value: 'SAR', label: 'SAR' },
                          ]}
                        />
                        <TextInput
                          required
                          size="sm"
                          placeholder="Line item description"
                          value={quoteForm.itemDescription}
                          onChange={(e) => setQuoteForm({ ...quoteForm, itemDescription: e.target.value })}
                          containerClassName="sm:col-span-2"
                        />
                        <TextInput
                          size="sm"
                          type="number"
                          min={1}
                          value={quoteForm.unitPrice}
                          onChange={(e) => setQuoteForm({ ...quoteForm, unitPrice: Number(e.target.value) })}
                          className="font-mono"
                        />
                        <div className="sm:col-span-3 flex justify-end gap-2">
                          <SecondaryButton type="button" size="sm" onClick={() => setNewQuoteOpen(false)}>
                            Cancel
                          </SecondaryButton>
                          <PrimaryButton type="submit" size="sm">
                            Generate Quote
                          </PrimaryButton>
                        </div>
                      </form>
                    </Card>
                  )}

                  <div className="space-y-4">
                    {quotations.map((q) => {
                      const total = q.items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0);
                      return (
                        <Card key={q.id} className="space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-4">
                            <div>
                              <span className="font-mono text-xs text-blue-600">{q.code}</span>
                              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                                {q.company} · {q.clientName}
                              </h3>
                              <div className="text-xs text-slate-500 mt-0.5">
                                {q.items.map((item) => `${item.quantity}x ${item.description}`).join(' · ')}
                              </div>
                            </div>
                            <div className="flex items-center gap-4">
                              <div className="text-end">
                                <div className="text-lg font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                                  {q.currency} {total.toLocaleString()}
                                </div>
                                <div className="text-xs text-slate-500">Valid until {q.validUntil}</div>
                              </div>
                              <div className="w-32">
                                <Select
                                  size="sm"
                                  align="end"
                                  ariaLabel={`Status for ${q.code}`}
                                  value={q.status}
                                  onChange={(st) =>
                                    handleUpdateQuotationStatus(q.id, st as QuotationRecord['status'])
                                  }
                                  options={[
                                    { value: 'DRAFT', label: 'DRAFT' },
                                    { value: 'SENT', label: 'SENT' },
                                    { value: 'APPROVED', label: 'APPROVED' },
                                  ]}
                                />
                              </div>
                            </div>
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 3D ASSETS TAB */}
              {activeTab === 'assets' && (
                <div className="space-y-5">
                  {hasPermission('models:write') && (
                    <AssetUpload
                      onUploaded={(model) => {
                        setModels((prev) => [model, ...prev]);
                        void loadAllData();
                      }}
                    />
                  )}
                  <div className="flex justify-between items-center">
                    <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                      3D Asset Repository ({storageMb} MB)
                    </h2>
                    <PrimaryButton type="button" size="sm" onClick={() => setNewAssetOpen((o) => !o)}>
                      <Plus className="w-4 h-4" />
                      <span>Register 3D Asset</span>
                    </PrimaryButton>
                  </div>

                  {newAssetOpen && (
                    <Card padding="sm">
                      <form onSubmit={handleRegisterAsset} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <TextInput
                          required
                          size="sm"
                          placeholder="Asset display name"
                          value={assetForm.name}
                          onChange={(e) => setAssetForm({ ...assetForm, name: e.target.value })}
                          containerClassName="sm:col-span-2"
                        />
                        <Select
                          size="sm"
                          ariaLabel="3D format"
                          value={assetForm.format}
                          onChange={(val) =>
                            setAssetForm({ ...assetForm, format: val as 'GLB' | 'glTF' | 'USDZ' })
                          }
                          options={[
                            { value: 'GLB', label: 'GLB' },
                            { value: 'glTF', label: 'glTF' },
                            { value: 'USDZ', label: 'USDZ' },
                          ]}
                        />
                        <Select
                          size="sm"
                          ariaLabel="3D model type"
                          value={assetForm.modelType}
                          onChange={(val) =>
                            setAssetForm({
                              ...assetForm,
                              modelType: val as 'armchair' | 'villa' | 'floorplan' | 'kiosk',
                            })
                          }
                          options={[
                            { value: 'armchair', label: 'Furniture Armchair' },
                            { value: 'villa', label: 'Real Estate Villa' },
                            { value: 'floorplan', label: '2BR Floor Plan' },
                            { value: 'kiosk', label: 'Retail Kiosk' },
                          ]}
                        />
                        <TextInput
                          size="sm"
                          type="number"
                          value={assetForm.fileSizeKb}
                          onChange={(e) => setAssetForm({ ...assetForm, fileSizeKb: Number(e.target.value) })}
                          className="font-mono"
                        />
                        <div className="flex justify-end gap-2">
                          <SecondaryButton type="button" size="sm" onClick={() => setNewAssetOpen(false)}>
                            Cancel
                          </SecondaryButton>
                          <PrimaryButton type="submit" size="sm">
                            Save Asset
                          </PrimaryButton>
                        </div>
                      </form>
                    </Card>
                  )}

                  <DataTable
                    data={models}
                    keyExtractor={(m) => m.id}
                    columns={[
                      {
                        key: 'model',
                        header: 'Model',
                        sortValue: (m) => m.name,
                        render: (m) => (
                          <div>
                            <div className="font-semibold text-slate-900 dark:text-white">{m.name}</div>
                            <div className="text-slate-500">
                              {m.category} · {m.compressionStatus}
                            </div>
                          </div>
                        ),
                      },
                      {
                        key: 'format',
                        header: 'Format',
                        cellClassName: 'font-mono',
                        render: (m) => m.format,
                      },
                      {
                        key: 'polys',
                        header: 'Polys',
                        align: 'end',
                        sortValue: (m) => m.polyCount,
                        cellClassName: 'font-mono tabular-nums',
                        render: (m) => m.polyCount.toLocaleString(),
                      },
                      {
                        key: 'size',
                        header: 'Size',
                        align: 'end',
                        sortValue: (m) => m.fileSizeKb,
                        cellClassName: 'font-mono tabular-nums',
                        render: (m) => `${m.fileSizeKb} KB`,
                      },
                      {
                        key: 'status',
                        header: 'Status',
                        render: (m) => (
                          <div className="w-32">
                            <Select
                              size="sm"
                              align="end"
                              ariaLabel={`Status for ${m.name}`}
                              value={m.status}
                              onChange={(st) => handleToggleModelStatus(m, st as Model3DAsset['status'])}
                              options={[
                                { value: 'PUBLISHED', label: 'PUBLISHED' },
                                { value: 'REVIEW', label: 'REVIEW' },
                                { value: 'DRAFT', label: 'DRAFT' },
                              ]}
                            />
                          </div>
                        ),
                      },
                      {
                        key: 'inspect',
                        header: 'Inspect',
                        align: 'end',
                        render: (m) => (
                          <button
                            type="button"
                            onClick={() => setPreviewModel(m)}
                            className="inline-flex items-center gap-1 text-blue-600 dark:text-blue-400 font-semibold hover:underline cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Preview 3D</span>
                          </button>
                        ),
                      },
                    ]}
                  />
                </div>
              )}

              {/* CMS TAB */}
              {activeTab === 'cms' && (
                <Card>
                  <form onSubmit={handleSaveCms} className="space-y-5">
                    <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                      Live Bilingual Storefront CMS
                    </h2>

                    <Switch
                      checked={cmsDraft.announcementVisible}
                      onChange={(checked) => setCmsDraft({ ...cmsDraft, announcementVisible: checked })}
                      label="Show Top Announcement Strip"
                      description="Controls the top workspace announcement bar across all public routes."
                    />

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <FormField label="Announcement Text (EN)">
                        <TextInput
                          size="sm"
                          value={cmsDraft.announcementEn}
                          onChange={(e) => setCmsDraft({ ...cmsDraft, announcementEn: e.target.value })}
                        />
                      </FormField>
                      <FormField label="Announcement Text (AR)">
                        <TextInput
                          dir="rtl"
                          size="sm"
                          value={cmsDraft.announcementAr}
                          onChange={(e) => setCmsDraft({ ...cmsDraft, announcementAr: e.target.value })}
                        />
                      </FormField>
                      <FormField label="Hero Headline (EN)">
                        <TextInput
                          size="sm"
                          value={cmsDraft.heroHeadlineEn}
                          onChange={(e) => setCmsDraft({ ...cmsDraft, heroHeadlineEn: e.target.value })}
                        />
                      </FormField>
                      <FormField label="Hero Headline (AR)">
                        <TextInput
                          dir="rtl"
                          size="sm"
                          value={cmsDraft.heroHeadlineAr}
                          onChange={(e) => setCmsDraft({ ...cmsDraft, heroHeadlineAr: e.target.value })}
                        />
                      </FormField>
                      <FormField label="Hero Subheadline (EN)">
                        <Textarea
                          rows={3}
                          value={cmsDraft.heroSubEn}
                          onChange={(e) => setCmsDraft({ ...cmsDraft, heroSubEn: e.target.value })}
                        />
                      </FormField>
                      <FormField label="Hero Subheadline (AR)">
                        <Textarea
                          dir="rtl"
                          rows={3}
                          value={cmsDraft.heroSubAr}
                          onChange={(e) => setCmsDraft({ ...cmsDraft, heroSubAr: e.target.value })}
                        />
                      </FormField>
                    </div>

                    <PrimaryButton type="submit">Publish CMS Changes</PrimaryButton>
                  </form>
                </Card>
              )}

              {/* ANALYTICS TAB */}
              {activeTab === 'analytics' && (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Card className="space-y-3">
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                        First-Party Experience Events
                      </h3>
                      {analytics && Object.keys(analytics.countsByEvent).length > 0 ? (
                        <div className="space-y-2 text-xs">
                          {Object.entries(analytics.countsByEvent).map(([evt, count]) => (
                            <div
                              key={evt}
                              className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800"
                            >
                              <span className="font-mono text-slate-700 dark:text-slate-300">{evt}</span>
                              <span className="font-mono font-bold tabular-nums">{count}</span>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500">Interact with 3D demos or forms to record live events.</p>
                      )}
                    </Card>

                    <Card className="space-y-3">
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Device Categories</h3>
                      <div className="space-y-2 text-xs">
                        {Object.entries(analytics?.deviceBreakdown ?? { desktop: 0, mobile: 0 }).map(([dev, count]) => (
                          <div
                            key={dev}
                            className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800"
                          >
                            <span className="capitalize text-slate-700 dark:text-slate-300">{dev}</span>
                            <span className="font-mono font-bold tabular-nums">{count}</span>
                          </div>
                        ))}
                      </div>
                    </Card>
                  </div>

                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white">Recent Telemetry Events</h3>
                    <DataTable
                      data={analytics?.recentEvents ?? []}
                      keyExtractor={(ev) => ev.id}
                      emptyTitle="No recorded telemetry events"
                      emptyDescription="Interact with the 3D Studio, AR calibration, or contact forms to populate live telemetry."
                      columns={[
                        {
                          key: 'eventName',
                          header: 'Event',
                          cellClassName: 'font-mono text-xs font-semibold text-slate-900 dark:text-white',
                          render: (ev) => ev.eventName,
                        },
                        {
                          key: 'route',
                          header: 'Route',
                          cellClassName: 'font-mono text-xs text-slate-500',
                          render: (ev) => ev.route,
                        },
                        {
                          key: 'deviceType',
                          header: 'Device',
                          render: (ev) => (
                            <StatusLabel
                              label={ev.deviceType}
                              tone={ev.deviceType === 'mobile' ? 'info' : 'neutral'}
                            />
                          ),
                        },
                        {
                          key: 'locale',
                          header: 'Locale',
                          cellClassName: 'uppercase font-mono text-xs',
                          render: (ev) => ev.locale,
                        },
                        {
                          key: 'createdAt',
                          header: 'Timestamp',
                          align: 'end',
                          cellClassName: 'font-mono text-xs text-slate-500 tabular-nums',
                          render: (ev) => new Date(ev.createdAt).toLocaleString(),
                        },
                      ]}
                    />
                  </div>
                </div>
              )}

              {activeTab === 'team' && <TeamPanel />}
            </>
          )}
        </div>
      </div>

      {/* CRM Lead Detail Drawer */}
      <Drawer
        open={Boolean(selectedLead)}
        onClose={() => setSelectedLead(null)}
        title={selectedLead ? `${selectedLead.name} — ${selectedLead.company}` : ''}
        subtitle={
          selectedLead
            ? `${selectedLead.email} · ${selectedLead.phone} · Follow-up ${selectedLead.followUpDate}`
            : undefined
        }
      >
        {selectedLead && (
          <div className="space-y-5">
            <div className="flex items-center justify-between gap-3">
              <StatusLabel
                label={`Score ${selectedLead.score}`}
                tone={selectedLead.score >= 80 ? 'success' : 'info'}
              />
              <div className="w-40">
                <Select
                  size="sm"
                  align="end"
                  ariaLabel="Update lead status"
                  value={selectedLead.status}
                  onChange={(st) => handleUpdateLeadStatus(selectedLead.id, st as LeadStatus)}
                  options={LEAD_STATUSES.map((s) => ({ value: s, label: s }))}
                />
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-xs font-medium text-slate-500">Project Description</div>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {selectedLead.projectDescription}
              </p>
            </div>

            <form onSubmit={handleAddLeadNote} className="flex gap-2">
              <TextInput
                size="sm"
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                placeholder="Add internal CRM note..."
                containerClassName="flex-1"
              />
              <PrimaryButton type="submit" size="sm">
                Add Note
              </PrimaryButton>
            </form>

            {selectedLead.notes.length > 0 && (
              <div className="border-t border-slate-100 dark:border-slate-800 pt-3 space-y-2">
                <div className="text-xs font-semibold text-slate-900 dark:text-white">Activity Log</div>
                <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
                  {selectedLead.notes.map((n, i) => (
                    <li key={i}>• {n}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </Drawer>

      {/* Live 3D Asset Preview Modal */}
      <Modal
        open={Boolean(previewModel)}
        onClose={() => setPreviewModel(null)}
        title={previewModel?.name}
        subtitle={
          previewModel
            ? `${previewModel.format} · ${previewModel.polyCount.toLocaleString()} polys · ${previewModel.compressionStatus}`
            : undefined
        }
        icon={<Box className="w-4 h-4 text-blue-600" />}
        size="xl"
      >
        {previewModel && (
          <Suspense fallback={<SkeletonBlock className="h-[460px] w-full rounded-xl" />}>
            <ModelViewer
              modelType={previewModel.modelType}
              showModelSwitcher={false}
              heightClass="h-[460px]"
              label={previewModel.name}
            />
          </Suspense>
        )}
      </Modal>
    </div>
  );
};
