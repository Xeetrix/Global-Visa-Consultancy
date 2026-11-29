'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  CalendarDays,
  CreditCard,
  ExternalLink,
  FileStack,
  FolderOpen,
  Kanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings as SettingsIcon,
  Users,
  X,
} from 'lucide-react';
import { AdminAuthGate, type AdminUser } from './AdminAuthGate';
import { CrmTab, DashboardTab, FinanceTab, StudentsTab } from './AdminModulesA';
import { CmsTab, MarketingTab, SettingsTab, TeamTab } from './AdminModulesB';
import { ReceiptModal } from './ReceiptModal';
import type {
  AttendanceLog,
  AutomationLog,
  BlogPost,
  CountryProgram,
  Employee,
  Lead,
  MarketingPost,
  NoticeItem,
  PaymentRecord,
  SiteSettings,
  StudentFile,
} from '@/lib/types';

interface AdminBundle {
  connected: boolean;
  settings: SiteSettings;
  countries: CountryProgram[];
  leads: Lead[];
  students: StudentFile[];
  payments: PaymentRecord[];
  notices: NoticeItem[];
  blogs: BlogPost[];
  employees: Employee[];
  attendance: AttendanceLog[];
  marketing: MarketingPost[];
  automationLogs: AutomationLog[];
}

type AdminTab =
  | 'dashboard'
  | 'crm'
  | 'students'
  | 'finance'
  | 'cms'
  | 'team'
  | 'marketing'
  | 'settings';

const NAV_ITEMS: { id: AdminTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'crm', label: 'CRM Pipeline', icon: Kanban },
  { id: 'students', label: 'Students & Files', icon: FolderOpen },
  { id: 'finance', label: 'Finance & Receipts', icon: CreditCard },
  { id: 'cms', label: 'Content (CMS)', icon: FileStack },
  { id: 'team', label: 'Team & Attendance', icon: Users },
  { id: 'marketing', label: 'Marketing Calendar', icon: CalendarDays },
  { id: 'settings', label: 'Settings & Branding', icon: SettingsIcon },
];

export function AdminWorkspace({ initialCompanyName }: { initialCompanyName: string }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AdminUser | null>(null);
  const [bundle, setBundle] = useState<AdminBundle | null>(null);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [activeReceipt, setActiveReceipt] = useState<PaymentRecord | null>(null);

  const showToast = (type: 'ok' | 'err', text: string) => {
    setToast({ type, text });
    window.setTimeout(() => setToast(null), 4500);
  };

  const fetchBundle = useCallback(async (authToken: string) => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/bundle', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.status === 401) {
        setToken(null);
        setUser(null);
        return;
      }
      const json = (await res.json()) as { ok: boolean; data?: AdminBundle };
      if (json.ok && json.data) {
        setBundle(json.data);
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

  const handleAction = async (
    action: string,
    payload: Record<string, unknown>,
    successMsg: string
  ): Promise<boolean> => {
    if (!token) return false;
    try {
      const res = await fetch('/api/admin/action', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action, payload }),
      });
      const json = (await res.json()) as { ok: boolean; error?: string; data?: unknown };
      if (!json.ok) {
        showToast('err', json.error || 'Action failed.');
        return false;
      }
      showToast('ok', successMsg);
      if (action === 'create_payment' && json.data) {
        setActiveReceipt(json.data as PaymentRecord);
      }
      await fetchBundle(token);
      return true;
    } catch {
      showToast('err', 'Network error while saving changes.');
      return false;
    }
  };

  if (!token || !user) {
    return (
      <AdminAuthGate
        companyName={initialCompanyName}
        onAuthenticated={(newToken, authUser) => {
          setToken(newToken);
          setUser(authUser);
        }}
      />
    );
  }

  const companyName = bundle?.settings.company_name || initialCompanyName;
  const activeNav = NAV_ITEMS.find((n) => n.id === activeTab) || NAV_ITEMS[0];

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#0B1F3A] flex">
      {/* Fixed Desktop Sidebar (240px) */}
      <aside
        className={`no-print fixed inset-y-0 left-0 z-40 w-60 bg-[#0B1F3A] text-white flex flex-col justify-between transition-transform duration-150 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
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
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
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
              {user.role} · {user.email}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 text-[11px] bg-white/10 hover:bg-white/15 rounded-sm text-white"
            >
              Public Site
              <ExternalLink className="w-3 h-3" aria-hidden="true" />
            </Link>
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
              <span>Admin Operations</span>
              <span aria-hidden="true">/</span>
              <span className="font-semibold text-[#0B1F3A]">{activeNav.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              href="/track"
              className="hidden sm:inline-flex items-center px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-[#0B1F3A] border border-slate-200 rounded-md"
            >
              Open Public Tracker
            </Link>
          </div>
        </header>

        {toast && (
          <div
            role="status"
            className={`no-print mx-6 mt-4 px-4 py-3 rounded-md border text-xs font-medium ${
              toast.type === 'ok'
                ? 'bg-white border-[#16A34A]/40 text-[#16A34A]'
                : 'bg-white border-red-300 text-red-700'
            }`}
          >
            {toast.text}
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
                  connected={bundle.connected}
                  leads={bundle.leads}
                  students={bundle.students}
                  payments={bundle.payments}
                  automationLogs={bundle.automationLogs}
                  onNavigate={(tab) => setActiveTab(tab as AdminTab)}
                />
              )}
              {activeTab === 'crm' && <CrmTab leads={bundle.leads} onAction={handleAction} />}
              {activeTab === 'students' && (
                <StudentsTab students={bundle.students} onAction={handleAction} />
              )}
              {activeTab === 'finance' && (
                <FinanceTab
                  payments={bundle.payments}
                  students={bundle.students}
                  settings={bundle.settings}
                  onAction={handleAction}
                  onOpenReceipt={(p) => setActiveReceipt(p)}
                />
              )}
              {activeTab === 'cms' && (
                <CmsTab
                  countries={bundle.countries}
                  notices={bundle.notices}
                  blogs={bundle.blogs}
                  onAction={handleAction}
                />
              )}
              {activeTab === 'team' && (
                <TeamTab
                  employees={bundle.employees}
                  attendance={bundle.attendance}
                  onAction={handleAction}
                />
              )}
              {activeTab === 'marketing' && (
                <MarketingTab posts={bundle.marketing} onAction={handleAction} />
              )}
              {activeTab === 'settings' && (
                <SettingsTab settings={bundle.settings} onAction={handleAction} />
              )}
            </>
          ) : null}
        </main>
      </div>

      {activeReceipt && bundle && (
        <ReceiptModal
          payment={activeReceipt}
          settings={bundle.settings}
          onClose={() => setActiveReceipt(null)}
        />
      )}
    </div>
  );
}
