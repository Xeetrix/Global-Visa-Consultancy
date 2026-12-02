'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  CalendarDays,
  CreditCard,
  ExternalLink,
  FileStack,
  FolderOpen,
  Handshake,
  Kanban,
  LayoutDashboard,
  LogOut,
  Menu,
  RefreshCw,
  Search,
  Settings as SettingsIcon,
  Users,
  X,
} from 'lucide-react';
import { canAccessTab, type AdminTabId } from '@/lib/permissions';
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

const NAV_ITEMS: { id: AdminTabId; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'crm', label: 'CRM Pipeline', icon: Kanban },
  { id: 'students', label: 'Students & Files', icon: FolderOpen },
  { id: 'partners', label: 'Partners Hub', icon: Handshake },
  { id: 'finance', label: 'Finance & Ledgers', icon: CreditCard },
  { id: 'cms', label: 'Content (CMS)', icon: FileStack },
  { id: 'marketing', label: 'Marketing & Push', icon: CalendarDays },
  { id: 'team', label: 'Team & RBAC', icon: Users },
  { id: 'settings', label: 'Settings & Audit', icon: SettingsIcon },
];

export function AdminWorkspace({ initialCompanyName }: { initialCompanyName: string }) {
  const router = useRouter();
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

  const displayInitialName = initialCompanyName || 'Visa Advisory Portal';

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

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#0B1F3A] flex">
      {/* Fixed Desktop Sidebar (240px) */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-40 w-60 bg-[#0B1F3A] text-white flex flex-col justify-between transition-transform duration-150 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="overflow-y-auto">
          <div className="h-16 px-5 border-b border-white/10 flex items-center justify-between">
            <span className="font-serif text-base font-semibold tracking-tight truncate">
              {companyName}
            </span>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
              className="lg:hidden text-slate-300 hover:text-white cursor-pointer"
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
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#1D4ED8] text-white'
                      : 'text-slate-300 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-white/10 space-y-3 text-xs">
          <div>
            <p className="font-medium text-white truncate">{user.fullName}</p>
            <p className="text-[11px] text-slate-400 truncate">
              {user.role} · {permissions.length} perms
            </p>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="/"
              className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 text-[11px] bg-white/10 hover:bg-white/15 rounded-sm text-white"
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
              className="p-1.5 bg-white/10 hover:bg-white/15 rounded-sm text-slate-200 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Viewport */}
      <div className="flex-1 lg:pl-60 flex flex-col min-w-0">
        <header className="no-print sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin sidebar"
              className="lg:hidden p-2 text-[#0B1F3A] hover:bg-slate-100 rounded-md cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs text-slate-500 truncate">
              <span className="hidden sm:inline">Operations</span>
              <span className="hidden sm:inline" aria-hidden="true">/</span>
              <span className="font-semibold text-[#0B1F3A]">{activeNav.label}</span>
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
              placeholder="Jump to Lead, Student, Passport, or Partner..."
              className="w-full h-9 pl-8 pr-3 text-xs bg-[#F8F9FA] border border-slate-200 rounded-md focus:bg-white focus:border-[#1D4ED8] focus:outline-none"
            />
            {quickSearchResults.length > 0 && (
              <div className="absolute left-0 right-0 top-10 bg-white border border-slate-200 rounded-lg shadow-xl z-50 divide-y divide-slate-100 overflow-hidden">
                {quickSearchResults.map((item) => (
                  <button
                    key={`${item.type}-${item.id}`}
                    type="button"
                    onClick={item.onSelect}
                    className="w-full px-3.5 py-2.5 text-left hover:bg-slate-50 flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#0B1F3A] truncate">{item.title}</p>
                      <p className="text-[11px] text-slate-500 truncate">{item.subtitle}</p>
                    </div>
                    <span className="font-mono text-[10px] font-medium text-[#1D4ED8] shrink-0">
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
              onClick={() => token && void fetchBundle(token)}
              disabled={loading}
              aria-label="Refresh live data"
              title="Refresh live data"
              className="p-2 text-slate-600 hover:text-[#0B1F3A] border border-slate-200 rounded-md cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <a
              href="/track"
              className="hidden sm:inline-flex items-center px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-[#0B1F3A] border border-slate-200 rounded-md"
            >
              Public Tracker
            </a>
          </div>
        </header>

        {savingAction && (
          <div
            role="status"
            className="no-print mx-6 mt-4 px-4 py-2.5 rounded-md border border-blue-200 bg-blue-50/70 text-[#1D4ED8] text-xs font-medium flex items-center gap-2"
          >
            <RefreshCw className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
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

        <main className="p-6 lg:p-8 flex-1">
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
                  onNavigate={(tab) => setActiveTab(tab as AdminTabId)}
                  onExportCsv={handleExportCsv}
                  onOpenLead360={(l) => setClient360Target({ mode: 'lead', id: l.lead_id })}
                />
              )}
              {activeTab === 'crm' && (
                <CrmTab
                  leads={bundle.leads}
                  countries={bundle.countries}
                  employees={bundle.employees}
                  partners={bundle.partners}
                  permissions={permissions}
                  onAction={handleAction}
                  onOpenLead360={(l) => setClient360Target({ mode: 'lead', id: l.lead_id })}
                  onExportCsv={handleExportCsv}
                />
              )}
              {activeTab === 'students' && (
                <StudentsTab
                  students={bundle.students}
                  countries={bundle.countries}
                  payments={bundle.payments}
                  permissions={permissions}
                  onAction={handleAction}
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
                  onAction={handleAction}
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
                  initialSubTab={financeInitialSub}
                  onAction={handleAction}
                  onOpenReceipt={(p) => setActiveReceipt(p)}
                  onOpenPartnerVoucher={(e) => setActivePartnerVoucher(e)}
                  onExportCsv={handleExportCsv}
                />
              )}
              {activeTab === 'cms' && (
                <CmsTab
                  countries={bundle.countries}
                  notices={bundle.notices}
                  blogs={bundle.blogs}
                  successStories={bundle.successStories}
                  companyName={bundle.settings.company_name}
                  permissions={permissions}
                  onAction={handleAction}
                />
              )}
              {activeTab === 'marketing' && (
                <MarketingTab
                  posts={bundle.marketing}
                  countries={bundle.countries}
                  meta={meta}
                  permissions={permissions}
                  onAction={handleAction}
                />
              )}
              {activeTab === 'team' && (
                <TeamTab
                  employees={bundle.employees}
                  attendance={bundle.attendance}
                  currentUserEmail={user.email}
                  permissions={permissions}
                  onAction={handleAction}
                  onOpenPermissions={(emp) => setPermDrawerEmpId(emp.employee_id)}
                />
              )}
              {activeTab === 'settings' && (
                <SettingsTab
                  settings={bundle.settings}
                  auditLogs={bundle.auditLogs}
                  permissions={permissions}
                  saving={savingAction}
                  onAction={handleAction}
                />
              )}
            </>
          ) : null}
        </main>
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
    </div>
  );
}
