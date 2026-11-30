'use client';

import { FormEvent, useMemo, useState } from 'react';
import {
  AlertCircle,
  Bell,
  Building2,
  CalendarClock,
  CheckCircle2,
  CreditCard,
  Download,
  ExternalLink,
  FolderOpen,
  Handshake,
  Kanban,
  List,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Trash2,
  UserCircle2,
  Users,
} from 'lucide-react';
import { calculatePartnerLedgerSummary, calculateStudentBalance } from '@/lib/finance';
import { hasPermission } from '@/lib/permissions';
import { sanitizeExternalUrl } from '@/lib/security';
import {
  CRM_STAGES,
  type AutomationLog,
  type CountryProgram,
  type CrmStage,
  type Employee,
  type Lead,
  type Partner,
  type PartnerLedgerEntry,
  type PaymentMethod,
  type PaymentRecord,
  type PermissionKey,
  type SiteSettings,
  type StudentFile,
} from '@/lib/types';
import type { SyncDiagnostics } from '@/lib/dataStore';

type ActionHandler = (
  action: string,
  payload: Record<string, unknown>,
  successMsg: string
) => Promise<boolean>;

type CsvDataset = 'leads' | 'payments' | 'partner_ledger' | 'partners';

// ============================================================
// 1. DASHBOARD OVERVIEW TAB
// ============================================================
export function DashboardTab({
  connected,
  syncDiagnostics,
  leads,
  students,
  payments,
  partners,
  partnerLedger,
  pushSubscribersCount,
  automationLogs,
  permissions,
  onNavigate,
  onExportCsv,
  onOpenLead360,
  onAction,
}: {
  connected: boolean;
  syncDiagnostics?: SyncDiagnostics;
  leads: Lead[];
  students: StudentFile[];
  payments: PaymentRecord[];
  partners: Partner[];
  partnerLedger: PartnerLedgerEntry[];
  pushSubscribersCount: number;
  automationLogs: AutomationLog[];
  permissions: PermissionKey[];
  onNavigate: (tab: string) => void;
  onExportCsv: (dataset: CsvDataset) => void;
  onOpenLead360: (lead: Lead) => void;
  onAction: ActionHandler;
}) {
  const totalRevenue = payments.reduce((sum, p) => sum + p.amount_bdt, 0);
  const partnerSummary = useMemo(
    () => calculatePartnerLedgerSummary(partnerLedger),
    [partnerLedger]
  );
  const approvedCount = students.filter(
    (s) => s.current_stage === 'Visa Approved' || s.current_stage === 'Flown'
  ).length;
  const canExport = hasPermission(permissions, 'reports.export_csv');
  const canSeeFinance = hasPermission(permissions, [
    'finance.view_summary',
    'finance.student_payments_view',
  ]);

  const stageCounts = CRM_STAGES.map((stage) => ({
    stage,
    count: leads.filter((l) => l.stage === stage).length,
  }));
  const maxStageCount = Math.max(1, ...stageCounts.map((s) => s.count));

  const todayIso = new Date().toISOString().slice(0, 10);
  const dueFollowUps = useMemo(
    () =>
      leads
        .filter(
          (l) =>
            l.next_followup_date &&
            l.next_followup_date <= todayIso &&
            l.stage !== 'Visa Approved' &&
            l.stage !== 'Flown'
        )
        .slice(0, 6),
    [leads, todayIso]
  );

  const isAuthError = syncDiagnostics?.status === 'unauthorized' || syncDiagnostics?.status === 'error';

  return (
    <div className="space-y-6">
      {/* Live Sync Diagnostics & Export Bar */}
      <div
        className={`bg-white border rounded-lg px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs ${
          isAuthError ? 'border-amber-300 bg-amber-50/40' : 'border-slate-200'
        }`}
      >
        <div className="flex items-start sm:items-center gap-2.5 min-w-0">
          {connected ? (
            <CheckCircle2 className="w-4 h-4 text-[#16A34A] shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
          ) : isAuthError ? (
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
          ) : (
            <Building2 className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5 sm:mt-0" aria-hidden="true" />
          )}
          <div className="min-w-0">
            <p className="font-medium text-[#0B1F3A]">
              {connected
                ? 'Live Google Sheets (VisaConsultancy_MasterDB) & Drive Connected'
                : isAuthError
                ? 'Google Sheets Sync Attention Needed'
                : 'Persistent Local Store Active'}
            </p>
            {syncDiagnostics?.message && (
              <p className="text-[11px] text-slate-600 mt-0.5">{syncDiagnostics.message}</p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() =>
              onAction(
                'test_sheets_connection',
                {},
                'Google Sheets live connection verified successfully!'
              )
            }
            className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-slate-300 bg-white rounded text-slate-700 hover:border-[#0B1F3A] cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" aria-hidden="true" />
            Verify Live Sync
          </button>
          {canExport && (
            <>
              <button
                type="button"
                onClick={() => onExportCsv('leads')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-slate-300 bg-white rounded text-slate-700 hover:border-[#0B1F3A] cursor-pointer"
              >
                <Download className="w-3 h-3" aria-hidden="true" />
                Leads CSV
              </button>
              <button
                type="button"
                onClick={() => onExportCsv('payments')}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-slate-300 bg-white rounded text-slate-700 hover:border-[#0B1F3A] cursor-pointer"
              >
                <Download className="w-3 h-3" aria-hidden="true" />
                Payments CSV
              </button>
            </>
          )}
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>CRM Leads</span>
            <Users className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
          </div>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#0B1F3A] mt-2">
            {leads.length}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('crm')}
            className="text-[11px] text-[#1D4ED8] hover:underline mt-1 cursor-pointer"
          >
            Open CRM Pipeline
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Active Student Files</span>
            <FolderOpen className="w-4 h-4 text-[#0B1F3A]" aria-hidden="true" />
          </div>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#0B1F3A] mt-2">
            {students.length}
          </p>
          <p className="text-[11px] text-[#16A34A] mt-1">{approvedCount} Approved / Flown</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Student Collections</span>
            <CreditCard className="w-4 h-4 text-[#16A34A]" aria-hidden="true" />
          </div>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#0B1F3A] mt-2">
            {canSeeFinance ? `৳ ${totalRevenue.toLocaleString('en-US')}` : 'Restricted'}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">100% bKash &amp; Bank Verified</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Partners &amp; B2B Net</span>
            <Handshake className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
          </div>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#0B1F3A] mt-2">
            {partners.length}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            Pending Payables: ৳ {partnerSummary.pendingPayableBdt.toLocaleString('en-US')}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Push Subscribers</span>
            <Bell className="w-4 h-4 text-[#B45309]" aria-hidden="true" />
          </div>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#0B1F3A] mt-2">
            {pushSubscribersCount}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('marketing')}
            className="text-[11px] text-[#1D4ED8] hover:underline mt-1 cursor-pointer"
          >
            Broadcast Alert
          </button>
        </div>
      </div>

      {/* 10-Stage Visual Funnel + Follow-Up Due Queue */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#0B1F3A]">10-Stage Visa Pipeline Funnel</h2>
            <span className="font-mono text-[11px] text-slate-500">{leads.length} total leads</span>
          </div>
          <div className="space-y-2.5">
            {stageCounts.map((item) => {
              const pct = leads.length > 0 ? Math.round((item.count / maxStageCount) * 100) : 0;
              return (
                <div key={item.stage} className="grid grid-cols-12 items-center gap-3 text-xs">
                  <span className="col-span-5 sm:col-span-4 text-slate-700 truncate">
                    {item.stage}
                  </span>
                  <div className="col-span-5 sm:col-span-6 h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        item.stage === 'Visa Approved' || item.stage === 'Flown'
                          ? 'bg-[#16A34A]'
                          : 'bg-[#1D4ED8]'
                      }`}
                      style={{ width: `${item.count > 0 ? Math.max(8, pct) : 0}%` }}
                    />
                  </div>
                  <span className="col-span-2 text-right font-mono tabular-nums font-semibold text-[#0B1F3A]">
                    {item.count}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          {/* Today's Follow-Up Due Queue */}
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#0B1F3A] flex items-center gap-1.5">
                <CalendarClock className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
                Follow-Ups Due ({dueFollowUps.length})
              </h2>
              <span className="font-mono text-[10px] text-slate-400">{todayIso}</span>
            </div>
            {dueFollowUps.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">
                All counsellor follow-ups are up to date.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 text-xs">
                {dueFollowUps.map((lead) => (
                  <div key={lead.lead_id} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#0B1F3A] truncate">{lead.full_name}</p>
                      <p className="text-[11px] text-slate-500 truncate">
                        {lead.target_country} · {lead.stage} · Due {lead.next_followup_date}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenLead360(lead)}
                      className="px-2.5 py-1 text-[11px] font-medium text-[#1D4ED8] border border-[#1D4ED8]/30 hover:bg-blue-50 rounded shrink-0 cursor-pointer"
                    >
                      Open 360°
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Automation Events */}
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#0B1F3A]">
              Recent Automation &amp; Webhook Events
            </h2>
            {automationLogs.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">
                No automation events logged yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 text-xs max-h-48 overflow-y-auto">
                {automationLogs.slice(0, 6).map((log) => (
                  <div key={log.id} className="py-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-medium text-[#1D4ED8]">
                        {log.event}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {new Date(log.created_at).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-slate-700 mt-0.5 leading-relaxed">{log.summary}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// 2. CRM PIPELINE TAB (WITH 360° DRAWER & GRANULAR RBAC)
// ============================================================
export function CrmTab({
  leads,
  countries,
  employees,
  partners,
  permissions,
  onAction,
  onOpenLead360,
  onExportCsv,
}: {
  leads: Lead[];
  countries: CountryProgram[];
  employees: Employee[];
  partners: Partner[];
  permissions: PermissionKey[];
  onAction: ActionHandler;
  onOpenLead360: (lead: Lead) => void;
  onExportCsv: (dataset: CsvDataset) => void;
}) {
  const [query, setQuery] = useState('');
  const [stageFilter, setStageFilter] = useState<'All' | CrmStage>('All');
  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table');
  const [showAdd, setShowAdd] = useState(false);

  const defaultCountry = countries[0]?.name_en || '';
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newCountry, setNewCountry] = useState(defaultCountry);
  const [newVisa, setNewVisa] = useState('Student / University Visa');
  const [newProfile, setNewProfile] = useState('');
  const [newPartnerId, setNewPartnerId] = useState('');

  const canCreate = hasPermission(permissions, 'crm.create');
  const canChangeStage = hasPermission(permissions, 'crm.change_stage');
  const canAssign = hasPermission(permissions, 'crm.assign_staff');
  const canDelete = hasPermission(permissions, 'crm.delete');
  const canExport = hasPermission(permissions, 'reports.export_csv');

  const b2bPartners = useMemo(
    () => partners.filter((p) => p.partner_type === 'B2B Agent'),
    [partners]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return leads.filter((l) => {
      if (stageFilter !== 'All' && l.stage !== stageFilter) return false;
      if (!q) return true;
      return (
        l.full_name.toLowerCase().includes(q) ||
        l.phone.toLowerCase().includes(q) ||
        l.lead_id.toLowerCase().includes(q) ||
        l.target_country.toLowerCase().includes(q) ||
        (l.partner_name || '').toLowerCase().includes(q)
      );
    });
  }, [leads, query, stageFilter]);

  const handleCreateLead = async (e: FormEvent) => {
    e.preventDefault();
    const matchedPartner = b2bPartners.find((p) => p.partner_id === newPartnerId);
    const ok = await onAction(
      'create_lead',
      {
        full_name: newName,
        phone: newPhone,
        email: newEmail,
        target_country: newCountry,
        visa_category: newVisa,
        education_or_profile: newProfile,
        partner_id: newPartnerId,
        partner_name: matchedPartner?.organization_name || '',
        source: matchedPartner ? `B2B Agent: ${matchedPartner.organization_name}` : 'Walk-in / Admin Desk',
      },
      'New lead added to CRM pipeline.'
    );
    if (ok) {
      setShowAdd(false);
      setNewName('');
      setNewPhone('');
      setNewEmail('');
      setNewProfile('');
      setNewPartnerId('');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[260px]">
          <div className="relative flex-1 max-w-xs">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              aria-label="Search leads"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, phone, ID, partner..."
              className="w-full h-9 pl-8 pr-3 text-xs bg-white border border-slate-300 rounded-md"
            />
          </div>
          <select
            aria-label="Filter by CRM stage"
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value as 'All' | CrmStage)}
            className="h-9 px-3 text-xs bg-white border border-slate-300 rounded-md"
          >
            <option value="All">All Stages ({leads.length})</option>
            {CRM_STAGES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <div
            role="group"
            aria-label="CRM display mode"
            className="inline-flex items-center bg-white border border-slate-300 rounded-md p-0.5"
          >
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-pressed={viewMode === 'table'}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-sm cursor-pointer ${
                viewMode === 'table' ? 'bg-[#0B1F3A] text-white' : 'text-slate-600'
              }`}
            >
              <List className="w-3.5 h-3.5" aria-hidden="true" />
              Table
            </button>
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              aria-pressed={viewMode === 'kanban'}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-sm cursor-pointer ${
                viewMode === 'kanban' ? 'bg-[#0B1F3A] text-white' : 'text-slate-600'
              }`}
            >
              <Kanban className="w-3.5 h-3.5" aria-hidden="true" />
              Board
            </button>
          </div>
          {canExport && (
            <button
              type="button"
              onClick={() => onExportCsv('leads')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:border-[#0B1F3A] rounded-md cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Export CSV
            </button>
          )}
          {canCreate && (
            <button
              type="button"
              onClick={() => setShowAdd((s) => !s)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Add Lead
            </button>
          )}
        </div>
      </div>

      {showAdd && canCreate && (
        <form
          onSubmit={handleCreateLead}
          className="bg-white border border-slate-200 rounded-lg p-5 space-y-4 text-xs"
        >
          <h3 className="text-sm font-semibold text-[#0B1F3A]">Add New Walk-In / B2B Lead</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Applicant Full Name *"
              className="h-9 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
            />
            <input
              required
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              placeholder="Phone / WhatsApp *"
              className="h-9 px-3 font-mono bg-[#F8F9FA] border border-slate-300 rounded-md"
            />
            <input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="Email Address"
              className="h-9 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
            />
            <input
              required
              value={newCountry}
              onChange={(e) => setNewCountry(e.target.value)}
              placeholder="Target Country *"
              className="h-9 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
            />
            <input
              value={newVisa}
              onChange={(e) => setNewVisa(e.target.value)}
              placeholder="Visa Category"
              className="h-9 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
            />
            <select
              aria-label="Referred by B2B Partner"
              value={newPartnerId}
              onChange={(e) => setNewPartnerId(e.target.value)}
              className="h-9 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
            >
              <option value="">Direct Walk-In / Web</option>
              {b2bPartners.map((p) => (
                <option key={p.partner_id} value={p.partner_id}>
                  B2B: {p.organization_name}
                </option>
              ))}
            </select>
            <input
              value={newProfile}
              onChange={(e) => setNewProfile(e.target.value)}
              placeholder="Academic / Work Profile (e.g., BSc CSE, IELTS 6.5)"
              className="sm:col-span-3 h-9 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="px-3 py-1.5 border border-slate-300 rounded-md cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 text-white bg-[#0B1F3A] rounded-md cursor-pointer"
            >
              Save Lead
            </button>
          </div>
        </form>
      )}

      {viewMode === 'kanban' ? (
        <div className="flex gap-4 overflow-x-auto pb-3">
          {CRM_STAGES.map((stage) => {
            const stageLeads = filtered.filter((l) => l.stage === stage);
            return (
              <div
                key={stage}
                className="w-72 shrink-0 bg-white border border-slate-200 rounded-lg flex flex-col max-h-[68vh]"
              >
                <div className="px-3.5 py-2.5 bg-[#F8F9FA] border-b border-slate-200 flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#0B1F3A] truncate">{stage}</span>
                  <span className="font-mono text-[11px] text-slate-500">{stageLeads.length}</span>
                </div>
                <div className="p-2.5 space-y-2.5 overflow-y-auto flex-1">
                  {stageLeads.length === 0 ? (
                    <p className="text-[11px] text-slate-400 text-center py-6">No leads</p>
                  ) : (
                    stageLeads.map((lead) => (
                      <div
                        key={lead.lead_id}
                        className="p-3 bg-[#F8F9FA] hover:bg-white border border-slate-200 hover:border-[#1D4ED8]/50 rounded-md space-y-2 transition-colors text-xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-semibold text-[#0B1F3A] truncate">{lead.full_name}</p>
                            <p className="font-mono text-[10px] text-slate-500">{lead.phone}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onOpenLead360(lead)}
                            className="text-[11px] font-medium text-[#1D4ED8] hover:underline shrink-0 cursor-pointer"
                          >
                            360°
                          </button>
                        </div>
                        <p className="text-[11px] text-slate-600 truncate">
                          {lead.target_country} · {lead.visa_category}
                        </p>
                        {canChangeStage && (
                          <select
                            aria-label={`Move ${lead.full_name} to stage`}
                            value={lead.stage}
                            onChange={(e) =>
                              onAction(
                                'update_lead',
                                { lead_id: lead.lead_id, stage: e.target.value },
                                `Moved ${lead.full_name} to ${e.target.value}.`
                              )
                            }
                            className="w-full h-7 px-2 text-[11px] bg-white border border-slate-300 rounded"
                          >
                            {CRM_STAGES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#F8F9FA] border-b border-slate-200 text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">Applicant &amp; Source</th>
                <th className="px-4 py-3 font-medium">Target &amp; Profile</th>
                <th className="px-4 py-3 font-medium">Stage</th>
                <th className="px-4 py-3 font-medium">Counsellor</th>
                <th className="px-4 py-3 font-medium text-right">360° Profile &amp; Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                    No matching leads found.
                  </td>
                </tr>
              ) : (
                filtered.map((lead) => (
                  <tr key={lead.lead_id} className="hover:bg-slate-50">
                    <td className="px-4 py-3.5 align-top">
                      <p className="font-semibold text-[#0B1F3A]">{lead.full_name}</p>
                      <p className="font-mono text-[11px] text-slate-600">
                        {lead.lead_id} · {lead.phone}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {lead.partner_name ? `B2B: ${lead.partner_name}` : lead.source}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <p className="font-medium text-[#0B1F3A]">
                        {lead.target_country} · {lead.visa_category}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-0.5 max-w-xs truncate">
                        {lead.education_or_profile || lead.notes || '—'}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      <select
                        aria-label={`Stage for ${lead.full_name}`}
                        disabled={!canChangeStage}
                        value={lead.stage}
                        onChange={(e) =>
                          onAction(
                            'update_lead',
                            { lead_id: lead.lead_id, stage: e.target.value },
                            `Stage updated to ${e.target.value}.`
                          )
                        }
                        className="h-8 px-2 text-xs bg-[#F8F9FA] border border-slate-300 rounded disabled:opacity-60"
                      >
                        {CRM_STAGES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-3.5 align-top">
                      {employees.length > 0 ? (
                        <select
                          aria-label={`Assign counsellor for ${lead.full_name}`}
                          disabled={!canAssign}
                          value={lead.assigned_to}
                          onChange={(e) =>
                            onAction(
                              'update_lead',
                              { lead_id: lead.lead_id, assigned_to: e.target.value },
                              'Counsellor reassigned.'
                            )
                          }
                          className="h-8 px-2 text-xs bg-[#F8F9FA] border border-slate-300 rounded disabled:opacity-60 max-w-[160px]"
                        >
                          <option value="">Unassigned</option>
                          {employees.map((emp) => (
                            <option key={emp.employee_id} value={emp.email}>
                              {emp.full_name}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="text-[11px] text-slate-600">{lead.assigned_to || '—'}</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 align-top text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenLead360(lead)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-white bg-[#0B1F3A] hover:bg-[#16325B] rounded cursor-pointer"
                        >
                          <UserCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          360° Profile
                        </button>
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() =>
                              onAction(
                                'delete_lead',
                                { lead_id: lead.lead_id },
                                `Deleted lead ${lead.full_name}.`
                              )
                            }
                            aria-label={`Delete lead ${lead.full_name}`}
                            className="p-1.5 text-slate-500 hover:text-red-700 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
      )}
    </div>
  );
}

// ============================================================
// 3. STUDENTS & FILES TAB (WITH 360° PROFILE, BALANCE & VAULT)
// ============================================================
export function StudentsTab({
  students,
  countries,
  payments,
  permissions,
  onAction,
  onOpenStudent360,
}: {
  students: StudentFile[];
  countries: CountryProgram[];
  payments: PaymentRecord[];
  permissions: PermissionKey[];
  onAction: ActionHandler;
  onOpenStudent360: (student: StudentFile) => void;
}) {
  const [query, setQuery] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState(countries[0]?.name_en || '');
  const [uni, setUni] = useState('');
  const [visaType, setVisaType] = useState('Student / Work Visa');
  const [contractFee, setContractFee] = useState('');

  const canCreate = hasPermission(permissions, 'students.create');
  const canUpdateStage = hasPermission(permissions, 'students.update_stage');
  const canDelete = hasPermission(permissions, 'students.delete');
  const canViewDocs = hasPermission(permissions, 'students.docs_view');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        s.full_name.toLowerCase().includes(q) ||
        s.student_id.toLowerCase().includes(q) ||
        s.phone.toLowerCase().includes(q) ||
        s.target_country.toLowerCase().includes(q)
    );
  }, [students, query]);

  const handleAddStudent = async (e: FormEvent) => {
    e.preventDefault();
    const ok = await onAction(
      'upsert_student',
      {
        full_name: name,
        phone,
        target_country: country,
        university_or_employer: uni,
        visa_type: visaType,
        current_stage: 'Documents Collected',
        contract_fee_bdt: Number(contractFee) || 0,
      },
      'New Student File created with Drive Vault.'
    );
    if (ok) {
      setShowAdd(false);
      setName('');
      setPhone('');
      setUni('');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            aria-label="Search student files"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by Student ID, name, phone, country..."
            className="w-full h-9 pl-8 pr-3 text-xs bg-white border border-slate-300 rounded-md"
          />
        </div>
        {canCreate && (
          <button
            type="button"
            onClick={() => setShowAdd((s) => !s)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            New Student File
          </button>
        )}
      </div>

      {showAdd && canCreate && (
        <form
          onSubmit={handleAddStudent}
          className="bg-white border border-slate-200 rounded-lg p-5 space-y-3 text-xs"
        >
          <h3 className="text-sm font-semibold text-[#0B1F3A]">Open New Student File</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Applicant Full Name *"
              className="h-9 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
            />
            <input
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Phone *"
              className="h-9 px-3 font-mono bg-[#F8F9FA] border border-slate-300 rounded-md"
            />
            <input
              required
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              placeholder="Target Country *"
              className="h-9 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
            />
            <input
              value={uni}
              onChange={(e) => setUni(e.target.value)}
              placeholder="University / Employer"
              className="h-9 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
            />
            <input
              value={visaType}
              onChange={(e) => setVisaType(e.target.value)}
              placeholder="Visa Type"
              className="h-9 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
            />
            <input
              type="number"
              min={0}
              value={contractFee}
              onChange={(e) => setContractFee(e.target.value)}
              placeholder="Contract Fee (BDT)"
              className="h-9 px-3 font-mono bg-[#F8F9FA] border border-slate-300 rounded-md"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="px-3 py-1.5 border border-slate-300 rounded-md cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 text-white bg-[#0B1F3A] rounded-md cursor-pointer"
            >
              Create File
            </button>
          </div>
        </form>
      )}

      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#F8F9FA] border-b border-slate-200 text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">File &amp; Applicant</th>
                <th className="px-4 py-3 font-medium">Destination &amp; Institution</th>
                <th className="px-4 py-3 font-medium">Fee Balance (BDT)</th>
                <th className="px-4 py-3 font-medium">Stage &amp; Docs</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                    No student files found.
                  </td>
                </tr>
              ) : (
                filtered.map((st) => {
                  const bal = calculateStudentBalance(st, payments);
                  const driveHref = sanitizeExternalUrl(st.drive_folder_url);
                  return (
                    <tr key={st.student_id} className="hover:bg-slate-50">
                      <td className="px-4 py-3.5 align-top">
                        <p className="font-semibold text-[#0B1F3A]">{st.full_name}</p>
                        <p className="font-mono text-[11px] text-slate-600">
                          {st.student_id} · {st.phone}
                        </p>
                        {st.partner_name && (
                          <p className="text-[11px] text-[#1D4ED8] mt-0.5">
                            Partner: {st.partner_name}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <p className="font-medium text-[#0B1F3A]">
                          {st.target_country} · {st.visa_type}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {st.university_or_employer || '—'}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 align-top font-mono tabular-nums">
                        <div className="text-[#0B1F3A]">
                          Paid: ৳ {bal.paidBdt.toLocaleString('en-US')}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Due: ৳ {bal.dueBdt.toLocaleString('en-US')}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 align-top space-y-1.5">
                        <select
                          aria-label={`Stage for student ${st.full_name}`}
                          disabled={!canUpdateStage}
                          value={st.current_stage}
                          onChange={(e) =>
                            onAction(
                              'upsert_student',
                              { student_id: st.student_id, current_stage: e.target.value },
                              `Updated stage to ${e.target.value}.`
                            )
                          }
                          className="h-8 px-2 text-xs bg-[#F8F9FA] border border-slate-300 rounded disabled:opacity-60"
                        >
                          {CRM_STAGES.map((stage) => (
                            <option key={stage} value={stage}>
                              {stage}
                            </option>
                          ))}
                        </select>
                        <div className="flex items-center gap-2 text-[11px] text-slate-500">
                          <span>{st.documents.length} docs</span>
                          {canViewDocs && driveHref && (
                            <a
                              href={driveHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-0.5 text-[#1D4ED8] hover:underline"
                            >
                              Drive <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
                            </a>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 align-top text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenStudent360(st)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-white bg-[#0B1F3A] hover:bg-[#16325B] rounded cursor-pointer"
                          >
                            <UserCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            360° Profile
                          </button>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() =>
                                onAction(
                                  'delete_student',
                                  { student_id: st.student_id },
                                  `Deleted student file ${st.full_name}.`
                                )
                              }
                              aria-label={`Delete student file ${st.full_name}`}
                              className="p-1.5 text-slate-500 hover:text-red-700 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// 4. FINANCE & PARTNER LEDGER TAB (100% CASH-FREE)
// ============================================================
export function FinanceTab({
  payments,
  students,
  partners,
  partnerLedger,
  settings,
  permissions,
  initialSubTab = 'student',
  onAction,
  onOpenReceipt,
  onOpenPartnerVoucher,
  onExportCsv,
}: {
  payments: PaymentRecord[];
  students: StudentFile[];
  partners: Partner[];
  partnerLedger: PartnerLedgerEntry[];
  settings: SiteSettings;
  permissions: PermissionKey[];
  initialSubTab?: 'student' | 'partner';
  onAction: ActionHandler;
  onOpenReceipt: (p: PaymentRecord) => void;
  onOpenPartnerVoucher: (e: PartnerLedgerEntry) => void;
  onExportCsv: (dataset: CsvDataset) => void;
}) {
  const [subTab, setSubTab] = useState<'student' | 'partner'>(initialSubTab);

  // Student Payment Form
  const [studentId, setStudentId] = useState('');
  const [studentName, setStudentName] = useState('');
  const [phone, setPhone] = useState('');
  const [purpose, setPurpose] = useState('File Opening & Assessment Fee');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('bKash');
  const [trxId, setTrxId] = useState('');
  const [senderAcc, setSenderAcc] = useState('');
  const [notes, setNotes] = useState('');

  // Partner Ledger Form
  const [partnerId, setPartnerId] = useState('');
  const [linkedClientId, setLinkedClientId] = useState('');
  const [direction, setDirection] = useState<PartnerLedgerEntry['direction']>(
    'Receivable from B2B'
  );
  const [pAmount, setPAmount] = useState('');
  const [pStatus, setPStatus] = useState<'Settled' | 'Pending'>('Pending');
  const [pMethod, setPMethod] = useState<PaymentMethod | 'Pending'>('Pending');
  const [pTrxId, setPTrxId] = useState('');
  const [pNotes, setPNotes] = useState('');

  const canCreateStudentPay = hasPermission(permissions, 'finance.student_payment_create');
  const canPrintReceipt = hasPermission(permissions, 'finance.receipt_print');
  const canViewPartnerLedger = hasPermission(permissions, [
    'finance.partner_ledger_view',
    'finance.partner_ledger_settle',
  ]);
  const canSettlePartner = hasPermission(permissions, 'finance.partner_ledger_settle');
  const canDeleteEntry = hasPermission(permissions, 'finance.delete_entry');
  const canExport = hasPermission(permissions, 'reports.export_csv');

  const partnerSummary = useMemo(
    () => calculatePartnerLedgerSummary(partnerLedger),
    [partnerLedger]
  );

  const handleSelectStudent = (id: string) => {
    setStudentId(id);
    const found = students.find((s) => s.student_id === id);
    if (found) {
      setStudentName(found.full_name);
      setPhone(found.phone);
    }
  };

  const handleCreatePayment = async (e: FormEvent) => {
    e.preventDefault();
    const ok = await onAction(
      'create_payment',
      {
        student_id: studentId,
        student_name: studentName,
        phone,
        purpose,
        amount_bdt: Number(amount),
        payment_method: method,
        transaction_id: trxId,
        sender_account_or_bank: senderAcc,
        notes,
      },
      'Cash-Free payment recorded & official receipt generated.'
    );
    if (ok) {
      setAmount('');
      setTrxId('');
      setSenderAcc('');
      setNotes('');
    }
  };

  const handleCreatePartnerLedger = async (e: FormEvent) => {
    e.preventDefault();
    const matchedPartner = partners.find((p) => p.partner_id === partnerId);
    const matchedStudent = students.find((s) => s.student_id === linkedClientId);
    if (!matchedPartner) return;

    const ok = await onAction(
      'upsert_partner_ledger',
      {
        partner_id: matchedPartner.partner_id,
        partner_name: matchedPartner.organization_name,
        partner_type: matchedPartner.partner_type,
        linked_client_id: matchedStudent?.student_id || '',
        linked_client_name: matchedStudent?.full_name || '',
        direction,
        amount_bdt: Number(pAmount),
        status: pStatus,
        payment_method: pStatus === 'Settled' ? (pMethod === 'Pending' ? 'Bank Transfer' : pMethod) : 'Pending',
        transaction_id: pTrxId,
        notes: pNotes,
      },
      'Partner finance ledger entry saved.'
    );
    if (ok) {
      setPAmount('');
      setPTrxId('');
      setPNotes('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex items-center gap-2" role="tablist" aria-label="Finance ledgers">
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'student'}
            onClick={() => setSubTab('student')}
            className={`px-3.5 py-2 text-xs font-medium rounded-md cursor-pointer ${
              subTab === 'student'
                ? 'bg-[#0B1F3A] text-white'
                : 'bg-white border border-slate-200 text-slate-600'
            }`}
          >
            Student Payments ({payments.length})
          </button>
          {canViewPartnerLedger && (
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'partner'}
              onClick={() => setSubTab('partner')}
              className={`px-3.5 py-2 text-xs font-medium rounded-md cursor-pointer ${
                subTab === 'partner'
                  ? 'bg-[#0B1F3A] text-white'
                  : 'bg-white border border-slate-200 text-slate-600'
              }`}
            >
              Partner Finance Ledger ({partnerLedger.length})
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          {canExport && (
            <button
              type="button"
              onClick={() =>
                onExportCsv(subTab === 'student' ? 'payments' : 'partner_ledger')
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:border-[#0B1F3A] rounded-md cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Export {subTab === 'student' ? 'Payments' : 'Partner Ledger'} CSV
            </button>
          )}
        </div>
      </div>

      {subTab === 'student' ? (
        <div className="space-y-6">
          {canCreateStudentPay && (
            <form
              onSubmit={handleCreatePayment}
              className="bg-white border border-slate-200 rounded-lg p-6 space-y-4 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#0B1F3A]">
                  Record Verified Cash-Free Student Payment ({settings.company_name})
                </h3>
                <span className="text-[11px] font-medium text-[#16A34A]">
                  Cash Disabled · bKash &amp; Bank Transfer Only
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="pay-st" className="block font-medium text-[#0B1F3A] mb-1">
                    Link Student File
                  </label>
                  <select
                    id="pay-st"
                    value={studentId}
                    onChange={(e) => handleSelectStudent(e.target.value)}
                    className="w-full h-10 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
                  >
                    <option value="">Select Student File...</option>
                    {students.map((s) => (
                      <option key={s.student_id} value={s.student_id}>
                        {s.student_id} — {s.full_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="pay-name" className="block font-medium text-[#0B1F3A] mb-1">
                    Student Name *
                  </label>
                  <input
                    id="pay-name"
                    required
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    className="w-full h-10 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
                  />
                </div>

                <div>
                  <label htmlFor="pay-phone" className="block font-medium text-[#0B1F3A] mb-1">
                    Phone *
                  </label>
                  <input
                    id="pay-phone"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full h-10 px-3 font-mono bg-[#F8F9FA] border border-slate-300 rounded-md"
                  />
                </div>

                <div>
                  <label htmlFor="pay-purpose" className="block font-medium text-[#0B1F3A] mb-1">
                    Service / Purpose *
                  </label>
                  <input
                    id="pay-purpose"
                    required
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    className="w-full h-10 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
                  />
                </div>

                <div>
                  <label htmlFor="pay-amt" className="block font-medium text-[#0B1F3A] mb-1">
                    Amount (BDT) *
                  </label>
                  <input
                    id="pay-amt"
                    type="number"
                    min={1}
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full h-10 px-3 font-mono tabular-nums bg-[#F8F9FA] border border-slate-300 rounded-md"
                  />
                </div>

                <div>
                  <label htmlFor="pay-method" className="block font-medium text-[#0B1F3A] mb-1">
                    Channel (Cash-Free) *
                  </label>
                  <select
                    id="pay-method"
                    value={method}
                    onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                    className="w-full h-10 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
                  >
                    <option value="bKash">bKash</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="pay-trx" className="block font-medium text-[#0B1F3A] mb-1">
                    Transaction ID / Bank Ref *
                  </label>
                  <input
                    id="pay-trx"
                    required
                    value={trxId}
                    onChange={(e) => setTrxId(e.target.value)}
                    placeholder="e.g., BKH8921KLP"
                    className="w-full h-10 px-3 font-mono bg-[#F8F9FA] border border-slate-300 rounded-md"
                  />
                </div>

                <div>
                  <label htmlFor="pay-sender" className="block font-medium text-[#0B1F3A] mb-1">
                    Sender Number / Bank Name *
                  </label>
                  <input
                    id="pay-sender"
                    required
                    value={senderAcc}
                    onChange={(e) => setSenderAcc(e.target.value)}
                    placeholder="e.g., City Bank Gulshan"
                    className="w-full h-10 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
                  />
                </div>

                <div>
                  <label htmlFor="pay-note" className="block font-medium text-[#0B1F3A] mb-1">
                    Remarks
                  </label>
                  <input
                    id="pay-note"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full h-10 px-3 bg-[#F8F9FA] border border-slate-300 rounded-md"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-5 py-2.5 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md cursor-pointer"
                >
                  Save Payment &amp; Generate Receipt
                </button>
              </div>
            </form>
          )}

          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#F8F9FA] border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-medium">Receipt &amp; Date</th>
                    <th className="px-4 py-3 font-medium">Student</th>
                    <th className="px-4 py-3 font-medium">Channel &amp; TrxID</th>
                    <th className="px-4 py-3 font-medium text-right">Amount (BDT)</th>
                    <th className="px-4 py-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payments.map((p) => (
                    <tr key={p.receipt_no} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono">
                        <p className="font-semibold text-[#0B1F3A]">{p.receipt_no}</p>
                        <p className="text-[11px] text-slate-500">{p.payment_date}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-[#0B1F3A]">{p.student_name}</p>
                        <p className="text-[11px] text-slate-500">{p.purpose}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-medium text-[#16A34A]">{p.payment_method}</p>
                        <p className="font-mono text-[11px] text-slate-600">{p.transaction_id}</p>
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-[#0B1F3A]">
                        ৳ {p.amount_bdt.toLocaleString('en-US')}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          {canPrintReceipt && (
                            <button
                              type="button"
                              onClick={() => onOpenReceipt(p)}
                              className="inline-flex items-center gap-1 text-[#1D4ED8] hover:underline font-medium cursor-pointer"
                            >
                              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                              Receipt
                            </button>
                          )}
                          {canDeleteEntry && (
                            <button
                              type="button"
                              onClick={() =>
                                onAction(
                                  'delete_payment',
                                  { receipt_no: p.receipt_no },
                                  `Deleted payment ${p.receipt_no}.`
                                )
                              }
                              aria-label={`Delete payment ${p.receipt_no}`}
                              className="p-1 text-slate-500 hover:text-red-700 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Partner Finance KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <p className="text-xs text-slate-500">B2B Receivable (Settled)</p>
              <p className="font-mono tabular-nums text-xl font-semibold text-[#16A34A] mt-1">
                ৳ {partnerSummary.settledReceivableBdt.toLocaleString('en-US')}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Pending: ৳ {partnerSummary.pendingReceivableBdt.toLocaleString('en-US')}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <p className="text-xs text-slate-500">Total Partner Payables (Pending)</p>
              <p className="font-mono tabular-nums text-xl font-semibold text-[#B45309] mt-1">
                ৳ {partnerSummary.pendingPayableBdt.toLocaleString('en-US')}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Settled: ৳ {partnerSummary.settledPayableBdt.toLocaleString('en-US')}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <p className="text-xs text-slate-500">Gross B2B Receivables</p>
              <p className="font-mono tabular-nums text-xl font-semibold text-[#0B1F3A] mt-1">
                ৳ {partnerSummary.totalReceivableBdt.toLocaleString('en-US')}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Gross Payables: ৳ {partnerSummary.totalPayableBdt.toLocaleString('en-US')}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <p className="text-xs text-slate-500">Net Settled Partner Position</p>
              <p className="font-mono tabular-nums text-xl font-semibold text-[#1D4ED8] mt-1">
                ৳ {partnerSummary.netSettledPositionBdt.toLocaleString('en-US')}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">Receivable minus Payables</p>
            </div>
          </div>

          {canSettlePartner && (
            <form
              onSubmit={handleCreatePartnerLedger}
              className="bg-white border border-slate-200 rounded-lg p-6 space-y-4 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#0B1F3A] flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[#1D4ED8]" aria-hidden="true" />
                  Record Partner Commission / B2B Fixed Charge / Service Fee
                </h3>
                <span className="text-[11px] text-[#16A34A] font-medium">
                  Cash-Free Settlement Enforced
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div>
                  <label htmlFor="pl-partner" className="block font-medium text-[#0B1F3A] mb-1">
                    Partner *
                  </label>
                  <select
                    id="pl-partner"
                    required
                    value={partnerId}
                    onChange={(e) => setPartnerId(e.target.value)}
                    className="w-full h-9 px-2.5 bg-[#F8F9FA] border border-slate-300 rounded-md"
                  >
                    <option value="">Select Partner...</option>
                    {partners.map((p) => (
                      <option key={p.partner_id} value={p.partner_id}>
                        {p.organization_name} ({p.partner_type})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="pl-dir" className="block font-medium text-[#0B1F3A] mb-1">
                    Ledger Direction *
                  </label>
                  <select
                    id="pl-dir"
                    value={direction}
                    onChange={(e) =>
                      setDirection(e.target.value as PartnerLedgerEntry['direction'])
                    }
                    className="w-full h-9 px-2.5 bg-[#F8F9FA] border border-slate-300 rounded-md"
                  >
                    <option value="Receivable from B2B">Receivable from B2B</option>
                    <option value="Payable Commission">Payable Commission</option>
                    <option value="Service Fee Payable">Service Fee Payable</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="pl-client" className="block font-medium text-[#0B1F3A] mb-1">
                    Linked Client File
                  </label>
                  <select
                    id="pl-client"
                    value={linkedClientId}
                    onChange={(e) => setLinkedClientId(e.target.value)}
                    className="w-full h-9 px-2.5 bg-[#F8F9FA] border border-slate-300 rounded-md"
                  >
                    <option value="">General Account</option>
                    {students.map((s) => (
                      <option key={s.student_id} value={s.student_id}>
                        {s.student_id} — {s.full_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="pl-amt" className="block font-medium text-[#0B1F3A] mb-1">
                    Amount (BDT) *
                  </label>
                  <input
                    id="pl-amt"
                    type="number"
                    min={1}
                    required
                    value={pAmount}
                    onChange={(e) => setPAmount(e.target.value)}
                    className="w-full h-9 px-2.5 font-mono tabular-nums bg-[#F8F9FA] border border-slate-300 rounded-md"
                  />
                </div>

                <div>
                  <label htmlFor="pl-status" className="block font-medium text-[#0B1F3A] mb-1">
                    Settlement Status
                  </label>
                  <select
                    id="pl-status"
                    value={pStatus}
                    onChange={(e) => {
                      const val = e.target.value as 'Settled' | 'Pending';
                      setPStatus(val);
                      if (val === 'Settled' && pMethod === 'Pending') setPMethod('Bank Transfer');
                      if (val === 'Pending') setPMethod('Pending');
                    }}
                    className="w-full h-9 px-2.5 bg-[#F8F9FA] border border-slate-300 rounded-md"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Settled">Settled</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="pl-method" className="block font-medium text-[#0B1F3A] mb-1">
                    Payment Channel
                  </label>
                  <select
                    id="pl-method"
                    disabled={pStatus === 'Pending'}
                    value={pMethod}
                    onChange={(e) => setPMethod(e.target.value as PaymentMethod | 'Pending')}
                    className="w-full h-9 px-2.5 bg-[#F8F9FA] border border-slate-300 rounded-md disabled:opacity-60"
                  >
                    {pStatus === 'Pending' && <option value="Pending">Pending</option>}
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="bKash">bKash</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="pl-trx" className="block font-medium text-[#0B1F3A] mb-1">
                    Bank Ref / bKash TrxID {pStatus === 'Settled' ? '*' : ''}
                  </label>
                  <input
                    id="pl-trx"
                    required={pStatus === 'Settled'}
                    value={pTrxId}
                    onChange={(e) => setPTrxId(e.target.value)}
                    placeholder="Required when Settled"
                    className="w-full h-9 px-2.5 font-mono bg-[#F8F9FA] border border-slate-300 rounded-md"
                  />
                </div>

                <div>
                  <label htmlFor="pl-note" className="block font-medium text-[#0B1F3A] mb-1">
                    Notes
                  </label>
                  <input
                    id="pl-note"
                    value={pNotes}
                    onChange={(e) => setPNotes(e.target.value)}
                    placeholder="e.g., B2B Fixed File Fee"
                    className="w-full h-9 px-2.5 bg-[#F8F9FA] border border-slate-300 rounded-md"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium text-white bg-[#0B1F3A] hover:bg-[#16325B] rounded-md cursor-pointer"
                >
                  Save Partner Ledger Entry
                </button>
              </div>
            </form>
          )}

          <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#F8F9FA] border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-medium">Voucher &amp; Date</th>
                    <th className="px-4 py-3 font-medium">Partner &amp; Direction</th>
                    <th className="px-4 py-3 font-medium">Linked Client</th>
                    <th className="px-4 py-3 font-medium">Channel &amp; Status</th>
                    <th className="px-4 py-3 font-medium text-right">Amount (BDT)</th>
                    <th className="px-4 py-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {partnerLedger.map((entry) => (
                    <tr key={entry.entry_id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono">
                        <p className="font-semibold text-[#0B1F3A]">{entry.entry_id}</p>
                        <p className="text-[11px] text-slate-500">{entry.entry_date}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#0B1F3A]">{entry.partner_name}</p>
                        <p className="text-[11px] text-slate-500">
                          {entry.partner_type} · {entry.direction}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {entry.linked_client_name || 'General'}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex items-center gap-1 font-medium ${
                            entry.status === 'Settled' ? 'text-[#16A34A]' : 'text-[#B45309]'
                          }`}
                        >
                          {entry.status === 'Settled' && (
                            <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                          )}
                          {entry.status} ({entry.payment_method})
                        </span>
                        {entry.transaction_id && (
                          <p className="font-mono text-[10px] text-slate-500">
                            {entry.transaction_id}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-[#0B1F3A]">
                        ৳ {entry.amount_bdt.toLocaleString('en-US')}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenPartnerVoucher(entry)}
                            className="inline-flex items-center gap-1 text-[#1D4ED8] hover:underline font-medium cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                            Voucher
                          </button>
                          {canDeleteEntry && (
                            <button
                              type="button"
                              onClick={() =>
                                onAction(
                                  'delete_partner_ledger',
                                  { entry_id: entry.entry_id },
                                  `Deleted ledger entry ${entry.entry_id}.`
                                )
                              }
                              aria-label={`Delete ledger entry ${entry.entry_id}`}
                              className="p-1 text-slate-500 hover:text-red-700 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
