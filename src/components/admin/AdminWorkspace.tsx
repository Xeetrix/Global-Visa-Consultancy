'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Bot,
  CalendarDays,
  CreditCard,
  ExternalLink,
  FileStack,
  FolderOpen,
  Globe,
  Handshake,
  Kanban,
  LayoutDashboard,
  LogOut,
  Menu,
  RefreshCw,
  Search,
  Settings as SettingsIcon,
  Share2,
  Users,
  X,
} from 'lucide-react';
import { canAccessTab, type AdminTabId } from '@/lib/permissions';
import { DEFAULT_BRAND_LOGO } from '@/lib/brand';
import { normalizeDriveImageUrl } from '@/lib/visaPrograms';
import { useLanguage } from '../LanguageProvider';
import ConfirmDialog, { type ConfirmDialogOptions } from '../ConfirmDialog';
import { AdminAuthGate, type AdminUser } from './AdminAuthGate';
import { CrmTab, DashboardTab, FinanceTab, StudentsTab } from './AdminModulesA';
import {
  CmsTab,
  MarketingTab,
  SettingsTab,
  TeamTab,
  type AdminMetaInfo,
} from './AdminModulesB';
import { Client360Drawer } from './Client360Drawer';
import { AiTeamHqTab } from './AiTeamHqTab';
import { MetaSocialHubTab } from './MetaSocialHubTab';
import { PartnersTab } from './PartnersTab';
import { PartnerVoucherModal } from './PartnerVoucherModal';
import { PermissionsDrawer } from './PermissionsDrawer';
import { ReceiptModal } from './ReceiptModal';
import type {
  AttendanceLog,
  AuditLogEntry,
  AutomationLog,
  BlogPost,
  CountryProgram,
  Employee,
  Lead,
  MarketingPost,
  NoticeItem,
  Partner,
  PartnerLedgerEntry,
  PaymentRecord,
  PermissionKey,
  SiteSettings,
  StudentFile,
  SuccessStory,
} from '@/lib/types';

interface AdminBundle {
  connected: boolean;
  settings: SiteSettings;
  countries: CountryProgram[];
  leads: Lead[];
  students: StudentFile[];
  partners: Partner[];
  partnerLedger: PartnerLedgerEntry[];
  payments: PaymentRecord[];
  notices: NoticeItem[];
  blogs: BlogPost[];
  successStories: SuccessStory[];
  employees: Employee[];
  attendance: AttendanceLog[];
  marketing: MarketingPost[];
  pushSubscribersCount: number;
  auditLogs: AuditLogEntry[];
  automationLogs: AutomationLog[];
}

const NAV_ITEMS: {
  id: AdminTabId;
  label: string;
  labelBn: string;
  shortEn: string;
  shortBn: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: 'dashboard', label: 'Dashboard', labelBn: 'ড্যাশবোর্ড', shortEn: 'Home', shortBn: 'হোম', icon: LayoutDashboard },
  { id: 'ai_team', label: 'AI Team HQ', labelBn: 'AI টিম HQ', shortEn: 'AI HQ', shortBn: 'AI HQ', icon: Bot },
  { id: 'crm', label: 'CRM Pipeline', labelBn: 'সিআরএম লিডস', shortEn: 'CRM', shortBn: 'লিডস', icon: Kanban },
  { id: 'students', label: 'Students & Files', labelBn: 'ফাইল ও ডকুমেন্ট', shortEn: 'Files', shortBn: 'ফাইল', icon: FolderOpen },
  { id: 'partners', label: 'Partners Hub', labelBn: 'পার্টনার হাব', shortEn: 'Partners', shortBn: 'পার্টনার', icon: Handshake },
  { id: 'finance', label: 'Finance & Ledgers', labelBn: 'হিসাব ও পেমেন্ট', shortEn: 'Finance', shortBn: 'হিসাব', icon: CreditCard },
  { id: 'cms', label: 'Content (CMS)', labelBn: 'ওয়েবসাইট CMS', shortEn: 'CMS', shortBn: 'CMS', icon: FileStack },
  { id: 'meta', label: 'Meta Social Hub', labelBn: 'মেটা সোশ্যাল হাব', shortEn: 'Meta', shortBn: 'মেটা', icon: Share2 },
  { id: 'marketing', label: 'Marketing & Push', labelBn: 'মার্কেটিং ও পুশ', shortEn: 'Push', shortBn: 'পুশ', icon: CalendarDays },
  { id: 'team', label: 'Team & RBAC', labelBn: 'টিম ও অ্যাক্সেস', shortEn: 'Team', shortBn: 'টিম', icon: Users },
  { id: 'settings', label: 'Settings & Audit', labelBn: 'সেটিংস ও অডিট', shortEn: 'Settings', shortBn: 'সেটিংস', icon: SettingsIcon },
];

export function AdminWorkspace({ initialCompanyName }: { initialCompanyName: string }) {
  const router = useRouter();
  const { lang, toggleLang } = useLanguage();
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AdminUser | null>(null);
  const [bundle, setBundle] = useState<AdminBundle | null>(null);
  const [meta, setMeta] = useState<AdminMetaInfo | undefined>(undefined);
  const [loading, setLoading] = useState(false);
  const [savingAction, setSavingAction] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTabId>('dashboard');
  const [financeInitialSub, setFinanceInitialSub] = useState<'student' | 'partner'>('student');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [globalSearch, setGlobalSearch] = useState('');

  // Global Confirmation Dialog
  const [confirmState, setConfirmState] = useState<ConfirmDialogOptions | null>(null);
  const confirmResolverRef = useRef<((val: boolean) => void) | null>(null);

  const requestConfirm = useCallback((options: ConfirmDialogOptions): Promise<boolean> => {
    return new Promise<boolean>((resolve) => {
      confirmResolverRef.current = resolve;
      setConfirmState(options);
    });
  }, []);

  const resolveConfirm = useCallback((accepted: boolean) => {
    const resolver = confirmResolverRef.current;
    confirmResolverRef.current = null;
    setConfirmState(null);
    if (resolver) resolver(accepted);
  }, []);

  // Modals & Slide-Over Drawers
  const [activeReceipt, setActiveReceipt] = useState<PaymentRecord | null>(null);
  const [activePartnerVoucher, setActivePartnerVoucher] = useState<PartnerLedgerEntry | null>(null);
  const [client360Target, setClient360Target] = useState<
    { mode: 'lead'; id: string } | { mode: 'student'; id: string } | null
  >(null);
  const [permDrawerEmpId, setPermDrawerEmpId] = useState<string | null>(null);

  const showToast = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    window.setTimeout(() => setToast(null), 5000);
  };

  // Close active drawers/modals with Escape key
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (activeReceipt) setActiveReceipt(null);
        else if (activePartnerVoucher) setActivePartnerVoucher(null);
        else if (permDrawerEmpId) setPermDrawerEmpId(null);
        else if (client360Target) setClient360Target(null);
        else if (globalSearch) setGlobalSearch('');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeReceipt, activePartnerVoucher, permDrawerEmpId, client360Target, globalSearch]);

  const fetchBundle = useCallback(async (authToken: string) => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/bundle', {
        headers: { Authorization: `Bearer ${authToken}` },
        cache: 'no-store',
      });
      if (res.status === 401 || res.status === 403) {
        setToken(null);
        setUser(null);
        return;
      }
      const json = (await res.json()) as {
        ok: boolean;
        user?: AdminUser;
        meta?: AdminMetaInfo;
        data?: AdminBundle;
      };
      if (json.ok && json.data) {
        setBundle(json.data);
        if (json.meta) setMeta(json.meta);
        if (json.user) setUser(json.user);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (token) {
      void fetchBundle(token);
    }
  }, [token, fetchBundle]);

  const permissions: PermissionKey[] = useMemo(() => user?.permissions || [], [user]);

  const visibleNav = useMemo(
    () => NAV_ITEMS.filter((item) => canAccessTab(permissions, item.id)),
    [permissions]
  );

  useEffect(() => {
    if (visibleNav.length > 0 && !visibleNav.some((n) => n.id === activeTab)) {
      setActiveTab(visibleNav[0].id);
    }
  }, [visibleNav, activeTab]);

  // Global Quick Search across Leads, Student Files, and Partners
  const quickSearchResults = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    if (!q || q.length < 2 || !bundle) return [];
    const results: Array<{
      id: string;
      type: 'Lead' | 'Student' | 'Partner';
      title: string;
      subtitle: string;
      onSelect: () => void;
    }> = [];

    for (const s of bundle.students) {
      if (
        s.full_name.toLowerCase().includes(q) ||
        s.student_id.toLowerCase().includes(q) ||
        s.phone.toLowerCase().includes(q) ||
        s.passport_no.toLowerCase().includes(q)
      ) {
        results.push({
          id: s.student_id,
          type: 'Student',
          title: s.full_name,
          subtitle: `${s.student_id} · ${s.target_country} · ${s.current_stage}`,
          onSelect: () => {
            setClient360Target({ mode: 'student', id: s.student_id });
            setGlobalSearch('');
          },
        });
      }
      if (results.length >= 4) break;
    }

    for (const l of bundle.leads) {
      if (
        l.full_name.toLowerCase().includes(q) ||
        l.lead_id.toLowerCase().includes(q) ||
        l.phone.toLowerCase().includes(q) ||
        l.target_country.toLowerCase().includes(q)
      ) {
        results.push({
          id: l.lead_id,
          type: 'Lead',
          title: l.full_name,
          subtitle: `${l.lead_id} · ${l.target_country} · ${l.stage}`,
          onSelect: () => {
            setClient360Target({ mode: 'lead', id: l.lead_id });
            setGlobalSearch('');
          },
        });
      }
      if (results.length >= 7) break;
    }

    for (const p of bundle.partners) {
      if (
        p.organization_name.toLowerCase().includes(q) ||
        p.partner_id.toLowerCase().includes(q) ||
        p.contact_person.toLowerCase().includes(q)
      ) {
        results.push({
          id: p.partner_id,
          type: 'Partner',
          title: p.organization_name,
          subtitle: `${p.partner_type} · ${p.country_focus}`,
          onSelect: () => {
            setActiveTab('partners');
            setGlobalSearch('');
          },
        });
      }
      if (results.length >= 9) break;
    }

    return results;
  }, [globalSearch, bundle]);

  const handleAction = async (
    action: string,
    payload: Record<string, unknown>,
    successMsg: string
  ): Promise<boolean> => {
    if (!token || savingAction) return false;
    setSavingAction(true);
    try {
      const res = await fetch('/api/admin/action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action, payload }),
      });
      if (res.status === 401) {
        setToken(null);
        setUser(null);
        setBundle(null);
        return false;
      }
      const json = (await res.json()) as { ok: boolean; error?: string; data?: unknown };
      if (!res.ok || !json.ok) {
        showToast('err', json.error || 'Unable to save changes right now. Please try again.');
        return false;
      }
      showToast('ok', successMsg);
      if (action === 'create_payment' && json.data) {
        setActiveReceipt(json.data as PaymentRecord);
      }
      if (action === 'upsert_partner_ledger' && json.data) {
        const entry = json.data as PartnerLedgerEntry;
        if (entry.status === 'Settled') setActivePartnerVoucher(entry);
      }
      await fetchBundle(token);
      router.refresh();
      return true;
    } catch {
      showToast('err', 'Unable to save changes right now. Please try again in a moment.');
      return false;
    } finally {
      setSavingAction(false);
    }
  };

  const handleExportCsv = async (dataset: 'leads' | 'payments' | 'partner_ledger' | 'partners') => {
    if (!token) return;
    try {
      const res = await fetch(`/api/admin/export?dataset=${dataset}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        showToast('err', 'CSV export denied or failed.');
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `export-${dataset}-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast('ok', `Exported ${dataset}.csv successfully.`);
    } catch {
      showToast('err', 'Could not download CSV export.');
    }
  };

  const displayInitialName = initialCompanyName || 'Wasia World';

  if (!token || !user) {
    return (
      <AdminAuthGate
        companyName={displayInitialName}
        onAuthenticated={(newToken, authUser) => {
          setToken(newToken);
          setUser(authUser);
        }}
      />
    );
  }

  const companyName = bundle?.settings.company_name || displayInitialName;
  const activeNav = visibleNav.find((n) => n.id === activeTab) || visibleNav[0] || NAV_ITEMS[0];

  // Resolve live lead & student for Client360Drawer so mutations reflect immediately
  const activeLead =
    client360Target && bundle
      ? client360Target.mode === 'lead'
        ? bundle.leads.find((l) => l.lead_id === client360Target.id)
        : bundle.leads.find(
            (l) =>
              l.lead_id ===
              bundle.students.find((s) => s.student_id === client360Target.id)?.lead_id
          )
      : undefined;

  const activeStudent =
    client360Target && bundle
      ? client360Target.mode === 'student'
        ? bundle.students.find((s) => s.student_id === client360Target.id)
        : bundle.students.find((s) => s.lead_id === client360Target.id)
      : undefined;

  const permDrawerEmp =
    permDrawerEmpId && bundle
      ? bundle.employees.find((e) => e.employee_id === permDrawerEmpId) || null
      : null;

  const sidebarLogoSrc = normalizeDriveImageUrl(bundle?.settings.logo_url) || DEFAULT_BRAND_LOGO;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#1E293B] flex">
      {/* Fixed Desktop Sidebar (240px) — Deep Satin Navy */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-40 w-60 bg-[#091324] text-white border-r border-[#D49B2A]/20 flex flex-col justify-between transition-transform duration-150 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="overflow-y-auto">
          <div className="h-16 px-4 border-b border-white/10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#D49B2A]/50 bg-[#F8FAFC] p-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={sidebarLogoSrc}
                  alt={companyName}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-contain"
                />
              </div>
              <span className="font-serif text-sm font-semibold tracking-tight text-white truncate">
                {companyName}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
              className="lg:hidden text-slate-300 hover:text-white cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <nav aria-label="Admin sections" className="p-3 space-y-1">
            {visibleNav.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    if (item.id === 'finance') setFinanceInitialSub('student');
                    setActiveTab(item.id);
                    setSidebarOpen(false);
                  }}
                  className={`w-full min-h-[42px] flex items-center gap-2.5 px-3 py-2.5 text-xs rounded-md transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#D49B2A] text-[#091324] font-semibold shadow-xs'
                      : 'text-slate-300 font-medium hover:bg-[#0F1E36] hover:text-[#F3E5C2]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{lang === 'bn' ? item.labelBn : item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-white/10 space-y-3 text-xs">
          <div>
            <p className="font-medium text-white truncate">{user.fullName}</p>
            <p className="text-[11px] text-[#F3E5C2]/75 truncate">
              {user.role} · {permissions.length} perms
            </p>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="/"
              className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 text-[11px] bg-[#0F1E36] hover:bg-[#193052] border border-[#D49B2A]/25 rounded-sm text-[#F3E5C2]"
            >
              Public Site
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </a>
            <button
              type="button"
              onClick={() => {
                setToken(null);
                setUser(null);
                setBundle(null);
              }}
              aria-label="Sign out"
              className="p-1.5 bg-[#0F1E36] hover:bg-[#193052] border border-white/10 rounded-sm text-slate-200 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-[#091324]/55 lg:hidden"
          aria-hidden="true"
        />
      )}

      {/* Main Content Viewport */}
      <div className="flex-1 lg:pl-60 flex flex-col min-w-0 pb-16 lg:pb-0">
        <header className="no-print sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin sidebar"
              className="lg:hidden min-h-[40px] min-w-[40px] flex items-center justify-center text-[#0F1E36] hover:bg-[#F3E5C2]/35 rounded-md cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs text-slate-500 truncate">
              <span className="hidden sm:inline">{lang === 'bn' ? 'অপারেশনস' : 'Operations'}</span>
              <span className="hidden sm:inline" aria-hidden="true">/</span>
              <span className="font-semibold text-[#0F1E36] truncate">
                {lang === 'bn' ? activeNav.labelBn : activeNav.label}
              </span>
            </div>
          </div>

          {/* Global Quick Search across Leads, Students & Partners */}
          <div className="relative flex-1 max-w-md hidden md:block">
            <Search
              className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              aria-label="Quick search clients, student files, or partners"
              placeholder={
                lang === 'bn'
                  ? 'লিড, স্টুডেন্ট, পাসপোর্ট বা পার্টনার খুঁজুন...'
                  : 'Jump to Lead, Student, Passport, or Partner...'
              }
              className="w-full h-9 pl-8 pr-3 text-xs bg-[#F8FAFC] border border-slate-200 rounded-md focus:bg-white focus:border-[#D49B2A] focus:outline-none"
            />
            {quickSearchResults.length > 0 && (
              <div className="absolute left-0 right-0 top-10 bg-white border border-slate-200 rounded-lg shadow-xl z-50 divide-y divide-slate-100 overflow-hidden">
                {quickSearchResults.map((item) => (
                  <button
                    key={`${item.type}-${item.id}`}
                    type="button"
                    onClick={item.onSelect}
                    className="w-full px-3.5 py-2.5 text-left hover:bg-[#F3E5C2]/20 flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#0F1E36] truncate">{item.title}</p>
                      <p className="text-[11px] text-slate-500 truncate">{item.subtitle}</p>
                    </div>
                    <span className="font-mono text-[10px] font-semibold text-[#9A6D14] shrink-0">
                      {item.type}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleLang}
              aria-label="Switch admin language between English and Bangla"
              className="inline-flex min-h-[38px] items-center gap-1.5 px-2.5 py-1.5 text-xs font-semibold text-[#0F1E36] bg-[#F8FAFC] hover:bg-[#F3E5C2]/35 border border-slate-200 rounded-md whitespace-nowrap cursor-pointer"
            >
              <Globe className="w-3.5 h-3.5 text-[#D49B2A]" aria-hidden="true" />
              <span>{lang === 'bn' ? 'EN' : 'বাংলা'}</span>
            </button>
            <button
              type="button"
              onClick={() => token && void fetchBundle(token)}
              disabled={loading}
              aria-label="Refresh live data"
              title="Refresh live data"
              className="min-h-[38px] min-w-[38px] flex items-center justify-center text-[#1E293B] hover:text-[#0F1E36] border border-slate-200 rounded-md cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <a
              href="/track"
              className="hidden sm:inline-flex items-center px-3 py-2 text-xs font-medium text-[#1E293B] hover:text-[#0F1E36] border border-slate-200 rounded-md whitespace-nowrap"
            >
              {lang === 'bn' ? 'পাবলিক ট্র্যাকার' : 'Public Tracker'}
            </a>
          </div>
        </header>

        {savingAction && (
          <div
            role="status"
            className="no-print mx-6 mt-4 px-4 py-2.5 rounded-md border border-[#D49B2A]/45 bg-[#F3E5C2]/35 text-[#0F1E36] text-xs font-medium flex items-center gap-2"
          >
            <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0 text-[#9A6D14]" aria-hidden="true" />
            <span>Saving changes...</span>
          </div>
        )}

        {toast && !savingAction && (
          <div
            role="status"
            className={`no-print mx-6 mt-4 px-4 py-3 rounded-md border text-xs font-medium flex items-center justify-between gap-3 ${
              toast.type === 'ok'
                ? 'bg-white border-[#16A34A]/40 text-[#16A34A]'
                : 'bg-white border-red-300 text-red-700'
            }`}
          >
            <span>{toast.text}</span>
            <button
              type="button"
              onClick={() => setToast(null)}
              aria-label="Dismiss message"
              className="text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <main className="p-4 sm:p-6 lg:p-8 flex-1">
          {loading && !bundle ? (
            <div className="space-y-4">
              <div className="h-24 bg-white border border-slate-200 rounded-lg animate-pulse" />
              <div className="h-64 bg-white border border-slate-200 rounded-lg animate-pulse" />
            </div>
          ) : bundle ? (
            <>
              {activeTab === 'dashboard' && (
                <DashboardTab
                  leads={bundle.leads}
                  students={bundle.students}
                  payments={bundle.payments}
                  partners={bundle.partners}
                  partnerLedger={bundle.partnerLedger}
                  pushSubscribersCount={bundle.pushSubscribersCount}
                  automationLogs={bundle.automationLogs}
                  permissions={permissions}
                  lang={lang}
                  onNavigate={(tab) => setActiveTab(tab as AdminTabId)}
                  onExportCsv={handleExportCsv}
                  onOpenLead360={(l) => setClient360Target({ mode: 'lead', id: l.lead_id })}
                />
              )}
              {activeTab === 'ai_team' && token && (
                <AiTeamHqTab
                  token={token}
                  lang={lang}
                  permissions={permissions}
                  countries={bundle.countries}
                  leads={bundle.leads}
                  students={bundle.students}
                  onRequestConfirm={requestConfirm}
                  onToast={showToast}
                />
              )}
              {activeTab === 'crm' && (
                <CrmTab
                  leads={bundle.leads}
                  countries={bundle.countries}
                  employees={bundle.employees}
                  partners={bundle.partners}
                  permissions={permissions}
                  lang={lang}
                  onAction={handleAction}
                  onRequestConfirm={requestConfirm}
                  onOpenLead360={(l) => setClient360Target({ mode: 'lead', id: l.lead_id })}
                  onExportCsv={handleExportCsv}
                />
              )}
              {activeTab === 'students' && (
                <StudentsTab
                  students={bundle.students}
                  countries={bundle.countries}
                  payments={bundle.payments}
                  settings={bundle.settings}
                  permissions={permissions}
                  lang={lang}
                  onAction={handleAction}
                  onRequestConfirm={requestConfirm}
                  onOpenStudent360={(s) =>
                    setClient360Target({ mode: 'student', id: s.student_id })
                  }
                />
              )}
              {activeTab === 'partners' && (
                <PartnersTab
                  partners={bundle.partners}
                  leads={bundle.leads}
                  students={bundle.students}
                  permissions={permissions}
                  lang={lang}
                  onAction={handleAction}
                  onRequestConfirm={requestConfirm}
                  onExportCsv={handleExportCsv}
                  onOpenPartnerLedger={() => {
                    setFinanceInitialSub('partner');
                    setActiveTab('finance');
                  }}
                />
              )}
              {activeTab === 'finance' && (
                <FinanceTab
                  key={financeInitialSub}
                  payments={bundle.payments}
                  students={bundle.students}
                  partners={bundle.partners}
                  partnerLedger={bundle.partnerLedger}
                  settings={bundle.settings}
                  permissions={permissions}
                  lang={lang}
                  initialSubTab={financeInitialSub}
                  onAction={handleAction}
                  onRequestConfirm={requestConfirm}
                  onOpenReceipt={(p) => setActiveReceipt(p)}
                  onOpenPartnerVoucher={(e) => setActivePartnerVoucher(e)}
                  onExportCsv={handleExportCsv}
                />
              )}
              {activeTab === 'cms' && (
                <CmsTab
                  token={token}
                  countries={bundle.countries}
                  notices={bundle.notices}
                  blogs={bundle.blogs}
                  successStories={bundle.successStories}
                  companyName={bundle.settings.company_name}
                  permissions={permissions}
                  lang={lang}
                  saving={savingAction}
                  onAction={handleAction}
                  onRequestConfirm={requestConfirm}
                />
              )}
              {activeTab === 'meta' && (
                <MetaSocialHubTab
                  token={token}
                  permissions={permissions}
                  settings={bundle.settings}
                  countries={bundle.countries}
                  blogs={bundle.blogs}
                  notices={bundle.notices}
                  lang={lang}
                  onNotify={showToast}
                  onRefreshBundle={async () => {
                    await fetchBundle(token);
                  }}
                  onRequestConfirm={requestConfirm}
                />
              )}
              {activeTab === 'marketing' && (
                <MarketingTab
                  token={token}
                  posts={bundle.marketing}
                  countries={bundle.countries}
                  meta={meta}
                  permissions={permissions}
                  lang={lang}
                  onAction={handleAction}
                  onRequestConfirm={requestConfirm}
                />
              )}
              {activeTab === 'team' && (
                <TeamTab
                  employees={bundle.employees}
                  attendance={bundle.attendance}
                  currentUserEmail={user.email}
                  permissions={permissions}
                  lang={lang}
                  onAction={handleAction}
                  onRequestConfirm={requestConfirm}
                  onOpenPermissions={(emp) => setPermDrawerEmpId(emp.employee_id)}
                />
              )}
              {activeTab === 'settings' && (
                <SettingsTab
                  token={token}
                  settings={bundle.settings}
                  auditLogs={bundle.auditLogs}
                  permissions={permissions}
                  lang={lang}
                  saving={savingAction}
                  onAction={handleAction}
                  onRequestConfirm={requestConfirm}
                />
              )}
            </>
          ) : null}
        </main>

        {/* Compact Mobile Quick-Nav Bar (<=56px, well within mobile sticky budget) */}
        <nav
          aria-label="Mobile quick navigation"
          className="no-print fixed inset-x-0 bottom-0 z-30 flex h-14 items-center justify-around border-t border-slate-200 bg-white/95 px-1 backdrop-blur-sm lg:hidden"
        >
          {visibleNav.slice(0, 5).map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative flex min-h-[44px] flex-1 flex-col items-center justify-center gap-0.5 text-[10px] font-medium cursor-pointer ${
                  active ? 'text-[#0F1E36] font-semibold' : 'text-slate-500'
                }`}
              >
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute top-0 inset-x-3 h-0.5 rounded-full bg-[#D49B2A]"
                  />
                )}
                <Icon className={`h-4 w-4 ${active ? 'text-[#D49B2A]' : ''}`} aria-hidden="true" />
                <span className="truncate">{lang === 'bn' ? item.shortBn : item.shortEn}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Slide-Over 360° Unified Client Profile Drawer */}
      {client360Target && bundle && (activeLead || activeStudent) && (
        <Client360Drawer
          mode={activeStudent && client360Target.mode === 'student' ? 'student' : 'lead'}
          lead={activeLead}
          student={activeStudent}
          partners={bundle.partners}
          employees={bundle.employees}
          payments={bundle.payments}
          permissions={permissions}
          onClose={() => setClient360Target(null)}
          onAction={handleAction}
          onOpenReceipt={(p) => setActiveReceipt(p)}
        />
      )}

      {/* Ultra-Granular 51-Permission RBAC Drawer */}
      {permDrawerEmp && (
        <PermissionsDrawer
          employee={permDrawerEmp}
          onClose={() => setPermDrawerEmpId(null)}
          onSave={(employeeId, nextPerms) =>
            handleAction(
              'update_employee_permissions',
              { employee_id: employeeId, permissions: nextPerms },
              `Updated granular permissions for ${permDrawerEmp.full_name}.`
            )
          }
        />
      )}

      {/* Official Printable Student Payment Receipt */}
      {activeReceipt && bundle && (
        <ReceiptModal
          payment={activeReceipt}
          settings={bundle.settings}
          students={bundle.students}
          onClose={() => setActiveReceipt(null)}
        />
      )}

      {/* Official Printable Cash-Free Partner Settlement Voucher */}
      {activePartnerVoucher && bundle && (
        <PartnerVoucherModal
          entry={activePartnerVoucher}
          settings={bundle.settings}
          onClose={() => setActivePartnerVoucher(null)}
        />
      )}

      {/* Global Danger & Save Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(confirmState)}
        options={confirmState}
        loading={savingAction}
        onConfirm={() => resolveConfirm(true)}
        onCancel={() => resolveConfirm(false)}
      />
    </div>
  );
}
