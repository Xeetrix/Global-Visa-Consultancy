'use client';

import { FormEvent, useMemo, useState } from 'react';
import {
  AlertTriangle,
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
  MessageCircle,
  Plus,
  Printer,
  Search,
  Trash2,
  UserCircle2,
  Users,
} from 'lucide-react';
import { calculatePartnerLedgerSummary, calculateStudentBalance } from '@/lib/finance';
import { hasPermission } from '@/lib/permissions';
import { sanitizeExternalUrl } from '@/lib/security';
import {
  buildWhatsAppReceiptShareUrl,
  buildWhatsAppStatusShareUrl,
  resolveCountryVisaPrograms,
} from '@/lib/visaPrograms';
import type { ConfirmDialogOptions } from '../ConfirmDialog';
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

type ActionHandler = (
  action: string,
  payload: Record<string, unknown>,
  successMsg: string
) => Promise<boolean>;

type ConfirmHandler = (opts: ConfirmDialogOptions) => Promise<boolean>;
type CsvDataset = 'leads' | 'payments' | 'partner_ledger' | 'partners';

const CRITICAL_STAGES: CrmStage[] = ['Visa Approved', 'Visa Rejected', 'Flown'];

// ============================================================
// 1. DASHBOARD OVERVIEW TAB
// ============================================================
export function DashboardTab({
  leads,
  students,
  payments,
  partners,
  partnerLedger,
  pushSubscribersCount,
  automationLogs,
  permissions,
  lang = 'en',
  onNavigate,
  onExportCsv,
  onOpenLead360,
}: {
  leads: Lead[];
  students: StudentFile[];
  payments: PaymentRecord[];
  partners: Partner[];
  partnerLedger: PartnerLedgerEntry[];
  pushSubscribersCount: number;
  automationLogs: AutomationLog[];
  permissions: PermissionKey[];
  lang?: 'en' | 'bn';
  onNavigate: (tab: string) => void;
  onExportCsv: (dataset: CsvDataset) => void;
  onOpenLead360: (lead: Lead) => void;
}) {
  const bn = lang === 'bn';
  const [followUpFilter, setFollowUpFilter] = useState<'all' | 'overdue' | 'today'>('all');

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
  const { allDueFollowUps, overdueCount, todayCount } = useMemo(() => {
    const due = leads
      .filter(
        (l) =>
          l.next_followup_date &&
          l.next_followup_date <= todayIso &&
          l.stage !== 'Visa Approved' &&
          l.stage !== 'Flown'
      )
      .sort((a, b) => (a.next_followup_date || '').localeCompare(b.next_followup_date || ''));
    const overdue = due.filter((l) => l.next_followup_date < todayIso).length;
    const today = due.filter((l) => l.next_followup_date === todayIso).length;
    return { allDueFollowUps: due, overdueCount: overdue, todayCount: today };
  }, [leads, todayIso]);

  const visibleFollowUps = useMemo(() => {
    if (followUpFilter === 'overdue') {
      return allDueFollowUps.filter((l) => l.next_followup_date < todayIso).slice(0, 8);
    }
    if (followUpFilter === 'today') {
      return allDueFollowUps.filter((l) => l.next_followup_date === todayIso).slice(0, 8);
    }
    return allDueFollowUps.slice(0, 8);
  }, [allDueFollowUps, followUpFilter, todayIso]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
        <div>
          <h2 className="text-base font-semibold text-[#0F1E36]">
            {bn ? 'অপারেশনস ওভারভিউ' : 'Operations Overview'}
          </h2>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {bn
              ? 'লিড, অ্যাক্টিভ ফাইল, পার্টনার হিসাব এবং আজকের ফলো-আপের লাইভ সারসংক্ষেপ।'
              : 'Live summary of leads, active student files, partner settlements, and daily follow-ups.'}
          </p>
        </div>
        {canExport && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onExportCsv('leads')}
              className="inline-flex min-h-[38px] items-center gap-1.5 px-3 py-1.5 border border-slate-300 bg-white rounded-md text-[#1E293B] hover:border-[#0F1E36] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              {bn ? 'লিডস CSV' : 'Export Leads CSV'}
            </button>
            <button
              type="button"
              onClick={() => onExportCsv('payments')}
              className="inline-flex min-h-[38px] items-center gap-1.5 px-3 py-1.5 border border-slate-300 bg-white rounded-md text-[#1E293B] hover:border-[#0F1E36] cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              {bn ? 'পেমেন্ট CSV' : 'Export Payments CSV'}
            </button>
          </div>
        )}
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{bn ? 'মোট সিআরএম লিড' : 'CRM Leads'}</span>
            <Users className="w-4 h-4 text-[#D49B2A]" aria-hidden="true" />
          </div>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#0F1E36] mt-2">
            {leads.length}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('crm')}
            className="text-[11px] font-medium text-[#9A6D14] hover:underline mt-1 cursor-pointer"
          >
            {bn ? 'সিআরএম খুলুন' : 'Open CRM Pipeline'}
          </button>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{bn ? 'অ্যাক্টিভ ফাইল' : 'Active Student Files'}</span>
            <FolderOpen className="w-4 h-4 text-[#0F1E36]" aria-hidden="true" />
          </div>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#0F1E36] mt-2">
            {students.length}
          </p>
          <p className="text-[11px] text-[#16A34A] mt-1">
            {approvedCount} {bn ? 'ভিসা এপ্রুভড / ফ্লোন' : 'Approved / Flown'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{bn ? 'মোট পেমেন্ট সংগ্রহ' : 'Student Collections'}</span>
            <CreditCard className="w-4 h-4 text-[#16A34A]" aria-hidden="true" />
          </div>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#0F1E36] mt-2">
            {canSeeFinance ? `৳ ${totalRevenue.toLocaleString('en-US')}` : 'Restricted'}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            {bn ? '১০০% বিকাশ ও ব্যাংক ভেরিফায়েড' : '100% bKash & Bank Verified'}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{bn ? 'পার্টনার ও B2B হিসাব' : 'Partners & B2B Net'}</span>
            <Handshake className="w-4 h-4 text-[#D49B2A]" aria-hidden="true" />
          </div>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#0F1E36] mt-2">
            {partners.length}
          </p>
          <p className="text-[11px] text-slate-500 mt-1">
            {bn ? 'বকেয়া পাওনা:' : 'Pending Payables:'} ৳{' '}
            {partnerSummary.pendingPayableBdt.toLocaleString('en-US')}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>{bn ? 'পুশ সাবস্ক্রাইবার' : 'Push Subscribers'}</span>
            <Bell className="w-4 h-4 text-[#B45309]" aria-hidden="true" />
          </div>
          <p className="font-mono tabular-nums text-2xl font-semibold text-[#0F1E36] mt-2">
            {pushSubscribersCount}
          </p>
          <button
            type="button"
            onClick={() => onNavigate('marketing')}
            className="text-[11px] font-medium text-[#9A6D14] hover:underline mt-1 cursor-pointer"
          >
            {bn ? 'নোটিফিকেশন পাঠান' : 'Broadcast Alert'}
          </button>
        </div>
      </div>

      {/* 10-Stage Visual Funnel + Today & Overdue Follow-Up Reminders */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#0F1E36]">
              {bn ? '১০-ধাপের ভিসা পাইপলাইন ফানেল' : '10-Stage Visa Pipeline Funnel'}
            </h2>
            <span className="font-mono text-[11px] text-slate-500">
              {leads.length} {bn ? 'টি লিড' : 'total leads'}
            </span>
          </div>
          <div className="space-y-2.5">
            {stageCounts.map((item) => {
              const pct = leads.length > 0 ? Math.round((item.count / maxStageCount) * 100) : 0;
              return (
                <div key={item.stage} className="grid grid-cols-12 items-center gap-3 text-xs">
                  <span className="col-span-5 sm:col-span-4 text-[#1E293B] truncate">
                    {item.stage}
                  </span>
                  <div className="col-span-5 sm:col-span-6 h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        item.stage === 'Visa Approved' || item.stage === 'Flown'
                          ? 'bg-[#16A34A]'
                          : 'bg-[#0F1E36]'
                      }`}
                      style={{ width: `${item.count > 0 ? Math.max(8, pct) : 0}%` }}
                    />
                  </div>
                  <span className="col-span-2 text-right font-mono tabular-nums font-semibold text-[#0F1E36]">
                    {item.count}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6">
          {/* Today's & Overdue Follow-Up Reminder Panel */}
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-semibold text-[#0F1E36] flex items-center gap-1.5">
                <CalendarClock className="w-4 h-4 text-[#D49B2A]" aria-hidden="true" />
                {bn ? 'আজকের ও বকেয়া ফলো-আপ' : "Today's & Overdue Follow-Ups"} (
                {allDueFollowUps.length})
              </h2>
              <span className="font-mono text-[10px] text-slate-400">{todayIso}</span>
            </div>

            {/* Filter strip: All / Overdue / Today */}
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <button
                type="button"
                onClick={() => setFollowUpFilter('all')}
                className={`min-h-[32px] px-2.5 py-1 rounded border font-medium cursor-pointer ${
                  followUpFilter === 'all'
                    ? 'bg-[#0F1E36] text-[#F3E5C2] border-[#0F1E36]'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                }`}
              >
                {bn ? 'সব' : 'All'} ({allDueFollowUps.length})
              </button>
              <button
                type="button"
                onClick={() => setFollowUpFilter('overdue')}
                className={`min-h-[32px] inline-flex items-center gap-1 px-2.5 py-1 rounded border font-medium cursor-pointer ${
                  followUpFilter === 'overdue'
                    ? 'bg-red-700 text-white border-red-700'
                    : overdueCount > 0
                    ? 'bg-red-50 text-red-700 border-red-200'
                    : 'bg-white text-slate-500 border-slate-200'
                }`}
              >
                {overdueCount > 0 && <AlertTriangle className="w-3 h-3" aria-hidden="true" />}
                {bn ? 'বকেয়া (Overdue)' : 'Overdue'} ({overdueCount})
              </button>
              <button
                type="button"
                onClick={() => setFollowUpFilter('today')}
                className={`min-h-[32px] px-2.5 py-1 rounded border font-medium cursor-pointer ${
                  followUpFilter === 'today'
                    ? 'bg-[#D49B2A] text-[#091324] border-[#D49B2A] font-semibold'
                    : 'bg-[#F3E5C2]/30 text-[#9A6D14] border-[#F3E5C2]'
                }`}
              >
                {bn ? 'আজকের' : 'Today'} ({todayCount})
              </button>
            </div>

            {visibleFollowUps.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">
                {bn
                  ? 'এই ফিল্টারে কোনো বকেয়া ফলো-আপ নেই।'
                  : 'All counsellor follow-ups in this view are up to date.'}
              </p>
            ) : (
              <div className="divide-y divide-slate-100 text-xs max-h-64 overflow-y-auto">
                {visibleFollowUps.map((lead) => {
                  const isOverdue = lead.next_followup_date < todayIso;
                  return (
                    <div
                      key={lead.lead_id}
                      className="py-2.5 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="font-semibold text-[#0F1E36] truncate">{lead.full_name}</p>
                          <span
                            className={`text-[10px] font-mono font-semibold shrink-0 ${
                              isOverdue ? 'text-red-700' : 'text-[#9A6D14]'
                            }`}
                          >
                            {isOverdue ? (bn ? 'বকেয়া' : 'OVERDUE') : bn ? 'আজ' : 'TODAY'}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 truncate">
                          {lead.target_country} · {lead.stage} · {lead.next_followup_date}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenLead360(lead)}
                        className="min-h-[34px] px-2.5 py-1 text-[11px] font-semibold text-[#0F1E36] border border-[#D49B2A]/50 bg-[#F3E5C2]/30 hover:bg-[#F3E5C2]/55 rounded shrink-0 cursor-pointer"
                      >
                        360°
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Recent Activity */}
          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-3">
            <h2 className="text-sm font-semibold text-[#0F1E36]">
              {bn ? 'সাম্প্রতিক কার্যক্রম' : 'Recent Activity & Notifications'}
            </h2>
            {automationLogs.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">
                {bn ? 'এখনো কোনো কার্যক্রম লগ হয়নি।' : 'No recent activity logged yet.'}
              </p>
            ) : (
              <div className="divide-y divide-slate-100 text-xs max-h-48 overflow-y-auto">
                {automationLogs.slice(0, 6).map((log) => (
                  <div key={log.id} className="py-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold text-[#9A6D14]">
                        {log.event}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {new Date(log.created_at).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-[#1E293B] mt-0.5 leading-relaxed">{log.summary}</p>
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
// 2. CRM PIPELINE TAB (RESPONSIVE CARDS + CONFIRM DIALOGS)
// ============================================================
export function CrmTab({
  leads,
  countries,
  employees,
  partners,
  permissions,
  lang = 'en',
  onAction,
  onRequestConfirm,
  onOpenLead360,
  onExportCsv,
}: {
  leads: Lead[];
  countries: CountryProgram[];
  employees: Employee[];
  partners: Partner[];
  permissions: PermissionKey[];
  lang?: 'en' | 'bn';
  onAction: ActionHandler;
  onRequestConfirm: ConfirmHandler;
  onOpenLead360: (lead: Lead) => void;
  onExportCsv: (dataset: CsvDataset) => void;
}) {
  const bn = lang === 'bn';
  const [query, setQuery] = useState('');
  const [stageFilter, setStageFilter] = useState<'All' | CrmStage>('All');
  const [viewMode, setViewMode] = useState<'table' | 'kanban'>('table');
  const [showAdd, setShowAdd] = useState(false);

  const defaultCountry = countries[0]?.name_en || '';
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newCountry, setNewCountry] = useState(defaultCountry);
  const [newVisa, setNewVisa] = useState('Student Visa');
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

  const countryVisas = useMemo(() => {
    const match = countries.find(
      (c) => c.name_en.toLowerCase() === newCountry.trim().toLowerCase()
    );
    return match ? resolveCountryVisaPrograms(match) : [];
  }, [countries, newCountry]);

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
    const confirmed = await onRequestConfirm({
      variant: 'confirm',
      title: bn ? 'নতুন লিড যুক্ত করবেন?' : 'Add New CRM Lead?',
      description: bn
        ? `"${newName}" (${newCountry || 'Destination'} — ${newVisa}) সিআরএম পাইপলাইনে যুক্ত করা হবে।`
        : `Add "${newName}" (${newCountry || 'Destination'} — ${newVisa}) to the live CRM pipeline?`,
      confirmLabel: bn ? 'হ্যাঁ, যুক্ত করুন' : 'Yes, Add Lead',
      cancelLabel: bn ? 'বাতিল' : 'Cancel',
    });
    if (!confirmed) return;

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
      bn ? 'নতুন লিড সফলভাবে সিআরএমে যুক্ত হয়েছে।' : 'New lead added to CRM pipeline.'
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

  const handleStageChange = async (lead: Lead, nextStage: CrmStage) => {
    if (CRITICAL_STAGES.includes(nextStage)) {
      const okConfirm = await onRequestConfirm({
        variant: nextStage === 'Visa Rejected' ? 'danger' : 'confirm',
        title: bn ? `স্টেজ পরিবর্তন নিশ্চিত করুন` : `Confirm Stage Change to ${nextStage}`,
        description: bn
          ? `${lead.full_name}-এর স্ট্যাটাস "${lead.stage}" থেকে "${nextStage}" করা হবে।`
          : `Change ${lead.full_name} from "${lead.stage}" to "${nextStage}"?`,
        confirmLabel: bn ? 'নিশ্চিত করুন' : 'Confirm Update',
        cancelLabel: bn ? 'বাতিল' : 'Cancel',
      });
      if (!okConfirm) return;
    }
    await onAction(
      'update_lead',
      { lead_id: lead.lead_id, stage: nextStage },
      `Stage updated to ${nextStage}.`
    );
  };

  const handleDeleteLead = async (lead: Lead) => {
    const confirmed = await onRequestConfirm({
      variant: 'danger',
      title: bn ? 'লিডটি স্থায়ীভাবে মুছে ফেলবেন?' : 'Delete Lead Permanently?',
      description: bn
        ? `"${lead.full_name}" (${lead.lead_id}) সিআরএম তালিকা থেকে মুছে ফেলা হবে। এই কাজটি আর ফিরিয়ে আনা যাবে না।`
        : `Delete "${lead.full_name}" (${lead.lead_id}) from CRM? This action cannot be undone.`,
      confirmLabel: bn ? 'হ্যাঁ, ডিলিট করুন' : 'Delete Lead',
      cancelLabel: bn ? 'বাতিল' : 'Cancel',
    });
    if (!confirmed) return;
    await onAction('delete_lead', { lead_id: lead.lead_id }, `Deleted lead ${lead.full_name}.`);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              aria-label="Search leads"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                bn ? 'নাম, ফোন, আইডি বা পার্টনার খুঁজুন...' : 'Search name, phone, ID, partner...'
              }
              className="w-full h-10 pl-8 pr-3 text-xs bg-white border border-slate-300 rounded-md"
            />
          </div>
          <select
            aria-label="Filter by CRM stage"
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value as 'All' | CrmStage)}
            className="h-10 px-3 text-xs bg-white border border-slate-300 rounded-md"
          >
            <option value="All">
              {bn ? `সব স্টেজ (${leads.length})` : `All Stages (${leads.length})`}
            </option>
            {CRM_STAGES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            role="group"
            aria-label="CRM display mode"
            className="inline-flex items-center bg-white border border-slate-300 rounded-md p-0.5"
          >
            <button
              type="button"
              onClick={() => setViewMode('table')}
              aria-pressed={viewMode === 'table'}
              className={`inline-flex min-h-[36px] items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-sm cursor-pointer ${
                viewMode === 'table' ? 'bg-[#0F1E36] text-[#F3E5C2]' : 'text-slate-600'
              }`}
            >
              <List className="w-3.5 h-3.5" aria-hidden="true" />
              {bn ? 'তালিকা' : 'List'}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              aria-pressed={viewMode === 'kanban'}
              className={`inline-flex min-h-[36px] items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-sm cursor-pointer ${
                viewMode === 'kanban' ? 'bg-[#0F1E36] text-[#F3E5C2]' : 'text-slate-600'
              }`}
            >
              <Kanban className="w-3.5 h-3.5" aria-hidden="true" />
              {bn ? 'বোর্ড' : 'Board'}
            </button>
          </div>
          {canExport && (
            <button
              type="button"
              onClick={() => onExportCsv('leads')}
              className="inline-flex min-h-[40px] items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#1E293B] bg-white border border-slate-300 hover:border-[#0F1E36] rounded-md cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              CSV
            </button>
          )}
          {canCreate && (
            <button
              type="button"
              onClick={() => setShowAdd((s) => !s)}
              className="inline-flex min-h-[40px] items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#091324] bg-[#D49B2A] hover:bg-[#BC8720] rounded-md cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              {bn ? 'নতুন লিড' : 'Add Lead'}
            </button>
          )}
        </div>
      </div>

      {showAdd && canCreate && (
        <form
          onSubmit={handleCreateLead}
          className="bg-white border border-slate-200 rounded-lg p-5 space-y-4 text-xs"
        >
          <h3 className="text-sm font-semibold text-[#0F1E36]">
            {bn ? 'নতুন ওয়াক-ইন / B2B লিড যোগ করুন' : 'Add New Walk-In / B2B Lead'}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder={bn ? 'আবেদনকারীর পূর্ণ নাম *' : 'Applicant Full Name *'}
              className="h-10 px-3 bg-[#F8FAFC] border border-slate-300 rounded-md"
            />
            <input
              required
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              placeholder={bn ? 'ফোন / WhatsApp *' : 'Phone / WhatsApp *'}
              className="h-10 px-3 font-mono bg-[#F8FAFC] border border-slate-300 rounded-md"
            />
            <input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder={bn ? 'ইমেইল ঠিকানা' : 'Email Address'}
              className="h-10 px-3 bg-[#F8FAFC] border border-slate-300 rounded-md"
            />
            <input
              required
              list="crm-country-list"
              value={newCountry}
              onChange={(e) => {
                const val = e.target.value;
                setNewCountry(val);
                const match = countries.find(
                  (c) => c.name_en.toLowerCase() === val.trim().toLowerCase()
                );
                if (match) {
                  const visas = resolveCountryVisaPrograms(match);
                  if (visas[0]) setNewVisa(visas[0].label_en);
                }
              }}
              placeholder={bn ? 'টার্গেট দেশ *' : 'Target Country *'}
              className="h-10 px-3 bg-[#F8FAFC] border border-slate-300 rounded-md"
            />
            <datalist id="crm-country-list">
              {countries.map((c) => (
                <option key={c.slug} value={c.name_en} />
              ))}
            </datalist>
            {countryVisas.length > 0 ? (
              <select
                aria-label="Visa category"
                value={newVisa}
                onChange={(e) => setNewVisa(e.target.value)}
                className="h-10 px-3 bg-[#F8FAFC] border border-slate-300 rounded-md"
              >
                {countryVisas.map((v) => (
                  <option key={v.visa_id} value={v.label_en}>
                    {v.label_en}
                  </option>
                ))}
              </select>
            ) : (
              <input
                value={newVisa}
                onChange={(e) => setNewVisa(e.target.value)}
                placeholder={bn ? 'ভিসা ক্যাটাগরি' : 'Visa Category'}
                className="h-10 px-3 bg-[#F8FAFC] border border-slate-300 rounded-md"
              />
            )}
            <select
              aria-label="Referred by B2B Partner"
              value={newPartnerId}
              onChange={(e) => setNewPartnerId(e.target.value)}
              className="h-10 px-3 bg-[#F8FAFC] border border-slate-300 rounded-md"
            >
              <option value="">{bn ? 'সরাসরি ওয়াক-ইন / ওয়েব' : 'Direct Walk-In / Web'}</option>
              {b2bPartners.map((p) => (
                <option key={p.partner_id} value={p.partner_id}>
                  B2B: {p.organization_name}
                </option>
              ))}
            </select>
            <input
              value={newProfile}
              onChange={(e) => setNewProfile(e.target.value)}
              placeholder={
                bn
                  ? 'শিক্ষাগত যোগ্যতা / প্রোফাইল (যেমন: BSc, IELTS 6.5)'
                  : 'Academic / Work Profile (e.g., BSc CSE, IELTS 6.5)'
              }
              className="sm:col-span-3 h-10 px-3 bg-[#F8FAFC] border border-slate-300 rounded-md"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="min-h-[38px] px-3 py-1.5 border border-slate-300 rounded-md cursor-pointer"
            >
              {bn ? 'বাতিল' : 'Cancel'}
            </button>
            <button
              type="submit"
              className="min-h-[38px] px-4 py-1.5 font-semibold text-[#091324] bg-[#D49B2A] hover:bg-[#BC8720] rounded-md cursor-pointer"
            >
              {bn ? 'লিড সেভ করুন' : 'Save Lead'}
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
                <div className="px-3.5 py-2.5 bg-[#F8FAFC] border-b border-slate-200 flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#0F1E36] truncate">{stage}</span>
                  <span className="font-mono text-[11px] text-slate-500">{stageLeads.length}</span>
                </div>
                <div className="p-2.5 space-y-2.5 overflow-y-auto flex-1">
                  {stageLeads.length === 0 ? (
                    <p className="text-[11px] text-slate-400 text-center py-6">
                      {bn ? 'কোনো লিড নেই' : 'No leads'}
                    </p>
                  ) : (
                    stageLeads.map((lead) => (
                      <div
                        key={lead.lead_id}
                        className="p-3 bg-[#F8FAFC] hover:bg-white border border-slate-200 hover:border-[#D49B2A]/60 rounded-md space-y-2 transition-colors text-xs"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-semibold text-[#0F1E36] truncate">{lead.full_name}</p>
                            <p className="font-mono text-[10px] text-slate-500">{lead.phone}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onOpenLead360(lead)}
                            className="text-[11px] font-semibold text-[#9A6D14] hover:underline shrink-0 cursor-pointer"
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
                            onChange={(e) => void handleStageChange(lead, e.target.value as CrmStage)}
                            className="w-full h-8 px-2 text-[11px] bg-white border border-slate-300 rounded"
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
        <>
          {/* Mobile Card List (md:hidden) */}
          <div className="space-y-3 md:hidden">
            {filtered.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-lg p-8 text-center text-xs text-slate-500">
                {bn ? 'কোনো লিড পাওয়া যায়নি।' : 'No matching leads found.'}
              </div>
            ) : (
              filtered.map((lead) => (
                <div
                  key={lead.lead_id}
                  className="bg-white border border-slate-200 rounded-lg p-4 space-y-3 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold text-[#0F1E36] text-sm truncate">
                        {lead.full_name}
                      </p>
                      <p className="font-mono text-[11px] text-slate-500">
                        {lead.lead_id} · {lead.phone}
                      </p>
                      <p className="text-[11px] text-slate-600 mt-1">
                        {lead.target_country} · {lead.visa_category}
                      </p>
                    </div>
                    {canDelete && (
                      <button
                        type="button"
                        onClick={() => void handleDeleteLead(lead)}
                        aria-label={`Delete lead ${lead.full_name}`}
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center text-slate-500 hover:text-red-700 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    <select
                      aria-label={`Stage for ${lead.full_name}`}
                      disabled={!canChangeStage}
                      value={lead.stage}
                      onChange={(e) => void handleStageChange(lead, e.target.value as CrmStage)}
                      className="h-9 px-2.5 text-xs bg-[#F8FAFC] border border-slate-300 rounded-md disabled:opacity-60"
                    >
                      {CRM_STAGES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => onOpenLead360(lead)}
                      className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-[#F3E5C2] bg-[#0F1E36] hover:bg-[#193052] rounded-md cursor-pointer"
                    >
                      <UserCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      {bn ? '৩৬০° প্রোফাইল দেখুন' : 'Open 360° Profile'}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Desktop Table (hidden md:block) */}
          <div className="hidden md:block bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#F8FAFC] border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-medium">
                      {bn ? 'আবেদনকারী ও সোর্স' : 'Applicant & Source'}
                    </th>
                    <th className="px-4 py-3 font-medium">
                      {bn ? 'দেশ ও প্রোফাইল' : 'Target & Profile'}
                    </th>
                    <th className="px-4 py-3 font-medium">{bn ? 'স্টেজ' : 'Stage'}</th>
                    <th className="px-4 py-3 font-medium">{bn ? 'কাউন্সেলর' : 'Counsellor'}</th>
                    <th className="px-4 py-3 font-medium text-right">
                      {bn ? '৩৬০° প্রোফাইল ও অ্যাকশন' : '360° Profile & Actions'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                        {bn ? 'কোনো লিড পাওয়া যায়নি।' : 'No matching leads found.'}
                      </td>
                    </tr>
                  ) : (
                    filtered.map((lead) => (
                      <tr key={lead.lead_id} className="hover:bg-slate-50">
                        <td className="px-4 py-3.5 align-top">
                          <p className="font-semibold text-[#0F1E36]">{lead.full_name}</p>
                          <p className="font-mono text-[11px] text-slate-600">
                            {lead.lead_id} · {lead.phone}
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {lead.partner_name ? `B2B: ${lead.partner_name}` : lead.source}
                          </p>
                        </td>
                        <td className="px-4 py-3.5 align-top">
                          <p className="font-medium text-[#0F1E36]">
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
                              void handleStageChange(lead, e.target.value as CrmStage)
                            }
                            className="h-8 px-2 text-xs bg-[#F8FAFC] border border-slate-300 rounded disabled:opacity-60"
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
                              className="h-8 px-2 text-xs bg-[#F8FAFC] border border-slate-300 rounded disabled:opacity-60 max-w-[160px]"
                            >
                              <option value="">Unassigned</option>
                              {employees.map((emp) => (
                                <option key={emp.employee_id} value={emp.email}>
                                  {emp.full_name}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span className="text-[11px] text-slate-600">
                              {lead.assigned_to || '—'}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3.5 align-top text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onOpenLead360(lead)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#F3E5C2] bg-[#0F1E36] hover:bg-[#193052] rounded cursor-pointer"
                            >
                              <UserCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                              360° Profile
                            </button>
                            {canDelete && (
                              <button
                                type="button"
                                onClick={() => void handleDeleteLead(lead)}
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
        </>
      )}
    </div>
  );
}

// ============================================================
// 3. STUDENTS & FILES TAB (WHATSAPP SHARE + RESPONSIVE CARDS + CONFIRM)
// ============================================================
export function StudentsTab({
  students,
  countries,
  payments,
  settings,
  permissions,
  lang = 'en',
  onAction,
  onRequestConfirm,
  onOpenStudent360,
}: {
  students: StudentFile[];
  countries: CountryProgram[];
  payments: PaymentRecord[];
  settings: SiteSettings;
  permissions: PermissionKey[];
  lang?: 'en' | 'bn';
  onAction: ActionHandler;
  onRequestConfirm: ConfirmHandler;
  onOpenStudent360: (student: StudentFile) => void;
}) {
  const bn = lang === 'bn';
  const [query, setQuery] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState(countries[0]?.name_en || '');
  const [uni, setUni] = useState('');
  const [visaType, setVisaType] = useState('Student Visa');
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
    const confirmed = await onRequestConfirm({
      variant: 'confirm',
      title: bn ? 'নতুন স্টুডেন্ট ফাইল খুলবেন?' : 'Open New Student File?',
      description: bn
        ? `"${name}" (${country} — ${visaType})-এর জন্য নতুন ফাইল এবং Google Drive ডকুমেন্ট ফোল্ডার তৈরি করা হবে।`
        : `Create an active file and Google Drive vault for "${name}" (${country} — ${visaType})?`,
      confirmLabel: bn ? 'হ্যাঁ, ফাইল তৈরি করুন' : 'Create Student File',
      cancelLabel: bn ? 'বাতিল' : 'Cancel',
    });
    if (!confirmed) return;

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
      bn ? 'নতুন স্টুডেন্ট ফাইল তৈরি হয়েছে।' : 'New Student File created with Drive Vault.'
    );
    if (ok) {
      setShowAdd(false);
      setName('');
      setPhone('');
      setUni('');
      setContractFee('');
    }
  };

  const handleStudentStageChange = async (st: StudentFile, nextStage: CrmStage) => {
    if (CRITICAL_STAGES.includes(nextStage)) {
      const okConfirm = await onRequestConfirm({
        variant: nextStage === 'Visa Rejected' ? 'danger' : 'confirm',
        title: bn ? `ফাইল স্ট্যাটাস আপডেট করবেন?` : `Confirm File Stage: ${nextStage}`,
        description: bn
          ? `${st.full_name} (${st.student_id})-এর লাইভ স্ট্যাটাস "${nextStage}" করা হবে এবং ক্লায়েন্ট ট্র্যাকারে দৃশ্যমান হবে।`
          : `Update ${st.full_name} (${st.student_id}) to "${nextStage}" on the live client tracker?`,
        confirmLabel: bn ? 'আপডেট করুন' : 'Update Stage',
        cancelLabel: bn ? 'বাতিল' : 'Cancel',
      });
      if (!okConfirm) return;
    }
    await onAction(
      'upsert_student',
      { student_id: st.student_id, current_stage: nextStage },
      `Updated stage to ${nextStage}.`
    );
  };

  const handleDeleteStudent = async (st: StudentFile) => {
    const confirmed = await onRequestConfirm({
      variant: 'danger',
      title: bn ? 'স্টুডেন্ট ফাইল মুছে ফেলবেন?' : 'Delete Student File Permanently?',
      description: bn
        ? `"${st.full_name}" (${st.student_id})-এর ফাইল রেকর্ড মুছে ফেলা হবে। এটি আর ফিরিয়ে আনা যাবে না।`
        : `Permanently delete student file "${st.full_name}" (${st.student_id})? This cannot be undone.`,
      confirmLabel: bn ? 'হ্যাঁ, ডিলিট করুন' : 'Delete File',
      cancelLabel: bn ? 'বাতিল' : 'Cancel',
    });
    if (!confirmed) return;
    await onAction(
      'delete_student',
      { student_id: st.student_id },
      `Deleted student file ${st.full_name}.`
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            aria-label="Search student files"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              bn
                ? 'ফাইল আইডি, নাম, ফোন বা দেশ খুঁজুন...'
                : 'Search by Student ID, name, phone, country...'
            }
            className="w-full h-10 pl-8 pr-3 text-xs bg-white border border-slate-300 rounded-md"
          />
        </div>
        {canCreate && (
          <button
            type="button"
            onClick={() => setShowAdd((s) => !s)}
            className="inline-flex min-h-[40px] items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#091324] bg-[#D49B2A] hover:bg-[#BC8720] rounded-md cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            {bn ? 'নতুন ফাইল খুলুন' : 'New Student File'}
          </button>
        )}
      </div>

      {showAdd && canCreate && (
        <form
          onSubmit={handleAddStudent}
          className="bg-white border border-slate-200 rounded-lg p-5 space-y-3 text-xs"
        >
          <h3 className="text-sm font-semibold text-[#0F1E36]">
            {bn ? 'নতুন স্টুডেন্ট / অ্যাপ্লিক্যান্ট ফাইল' : 'Open New Student File'}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={bn ? 'আবেদনকারীর নাম *' : 'Applicant Full Name *'}
              className="h-10 px-3 bg-[#F8FAFC] border border-slate-300 rounded-md"
            />
            <input
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={bn ? 'ফোন *' : 'Phone *'}
              className="h-10 px-3 font-mono bg-[#F8FAFC] border border-slate-300 rounded-md"
            />
            <input
              required
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              placeholder={bn ? 'টার্গেট দেশ *' : 'Target Country *'}
              className="h-10 px-3 bg-[#F8FAFC] border border-slate-300 rounded-md"
            />
            <input
              value={uni}
              onChange={(e) => setUni(e.target.value)}
              placeholder={bn ? 'বিশ্ববিদ্যালয় / কোম্পানি' : 'University / Employer'}
              className="h-10 px-3 bg-[#F8FAFC] border border-slate-300 rounded-md"
            />
            <input
              value={visaType}
              onChange={(e) => setVisaType(e.target.value)}
              placeholder={bn ? 'ভিসা ধরন' : 'Visa Type'}
              className="h-10 px-3 bg-[#F8FAFC] border border-slate-300 rounded-md"
            />
            <input
              type="number"
              min={0}
              value={contractFee}
              onChange={(e) => setContractFee(e.target.value)}
              placeholder={bn ? 'কন্ট্রাক্ট ফি (টাকা)' : 'Contract Fee (BDT)'}
              className="h-10 px-3 font-mono bg-[#F8FAFC] border border-slate-300 rounded-md"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="min-h-[38px] px-3 py-1.5 border border-slate-300 rounded-md cursor-pointer"
            >
              {bn ? 'বাতিল' : 'Cancel'}
            </button>
            <button
              type="submit"
              className="min-h-[38px] px-4 py-1.5 font-semibold text-[#091324] bg-[#D49B2A] hover:bg-[#BC8720] rounded-md cursor-pointer"
            >
              {bn ? 'ফাইল তৈরি করুন' : 'Create File'}
            </button>
          </div>
        </form>
      )}

      {/* Mobile Cards (md:hidden) */}
      <div className="space-y-3 md:hidden">
        {filtered.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-lg p-8 text-center text-xs text-slate-500">
            {bn ? 'কোনো স্টুডেন্ট ফাইল পাওয়া যায়নি।' : 'No student files found.'}
          </div>
        ) : (
          filtered.map((st) => {
            const bal = calculateStudentBalance(st, payments);
            const waShareUrl = buildWhatsAppStatusShareUrl(st, settings);
            return (
              <div
                key={st.student_id}
                className="bg-white border border-slate-200 rounded-lg p-4 space-y-3 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-[#0F1E36] truncate">{st.full_name}</p>
                    <p className="font-mono text-[11px] text-slate-500">
                      {st.student_id} · {st.phone}
                    </p>
                    <p className="text-[11px] text-slate-600 mt-1">
                      {st.target_country} · {st.visa_type}
                    </p>
                  </div>
                  {canDelete && (
                    <button
                      type="button"
                      onClick={() => void handleDeleteStudent(st)}
                      aria-label={`Delete student file ${st.full_name}`}
                      className="min-h-[38px] min-w-[38px] flex items-center justify-center text-slate-500 hover:text-red-700 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <div className="flex items-center justify-between text-[11px] font-mono bg-[#F8FAFC] rounded px-3 py-2">
                  <span>Paid: ৳ {bal.paidBdt.toLocaleString('en-US')}</span>
                  <span className="text-slate-500">Due: ৳ {bal.dueBdt.toLocaleString('en-US')}</span>
                </div>
                <select
                  aria-label={`Stage for student ${st.full_name}`}
                  disabled={!canUpdateStage}
                  value={st.current_stage}
                  onChange={(e) =>
                    void handleStudentStageChange(st, e.target.value as CrmStage)
                  }
                  className="w-full h-9 px-2.5 text-xs bg-[#F8FAFC] border border-slate-300 rounded-md disabled:opacity-60"
                >
                  {CRM_STAGES.map((stage) => (
                    <option key={stage} value={stage}>
                      {stage}
                    </option>
                  ))}
                </select>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenStudent360(st)}
                    className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 font-medium text-[#F3E5C2] bg-[#0F1E36] hover:bg-[#193052] rounded-md cursor-pointer"
                  >
                    <UserCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    360°
                  </button>
                  {waShareUrl && (
                    <a
                      href={waShareUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Share status on WhatsApp with ${st.full_name}`}
                      className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 font-medium text-[#15803D] bg-green-50 border border-green-200 rounded-md"
                    >
                      <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      WhatsApp
                    </a>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Desktop Table (hidden md:block) */}
      <div className="hidden md:block bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-[#F8FAFC] border-b border-slate-200 text-slate-500">
              <tr>
                <th className="px-4 py-3 font-medium">
                  {bn ? 'ফাইল ও আবেদনকারী' : 'File & Applicant'}
                </th>
                <th className="px-4 py-3 font-medium">
                  {bn ? 'দেশ ও প্রতিষ্ঠান' : 'Destination & Institution'}
                </th>
                <th className="px-4 py-3 font-medium">
                  {bn ? 'ফি ব্যালেন্স (BDT)' : 'Fee Balance (BDT)'}
                </th>
                <th className="px-4 py-3 font-medium">
                  {bn ? 'স্টেজ ও ডকুমেন্ট' : 'Stage & Docs'}
                </th>
                <th className="px-4 py-3 font-medium text-right">
                  {bn ? 'অ্যাকশন' : 'Actions'}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                    {bn ? 'কোনো স্টুডেন্ট ফাইল পাওয়া যায়নি।' : 'No student files found.'}
                  </td>
                </tr>
              ) : (
                filtered.map((st) => {
                  const bal = calculateStudentBalance(st, payments);
                  const driveHref = sanitizeExternalUrl(st.drive_folder_url);
                  const waShareUrl = buildWhatsAppStatusShareUrl(st, settings);
                  return (
                    <tr key={st.student_id} className="hover:bg-slate-50">
                      <td className="px-4 py-3.5 align-top">
                        <p className="font-semibold text-[#0F1E36]">{st.full_name}</p>
                        <p className="font-mono text-[11px] text-slate-600">
                          {st.student_id} · {st.phone}
                        </p>
                        {st.partner_name && (
                          <p className="text-[11px] text-[#9A6D14] font-medium mt-0.5">
                            Partner: {st.partner_name}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3.5 align-top">
                        <p className="font-medium text-[#0F1E36]">
                          {st.target_country} · {st.visa_type}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {st.university_or_employer || '—'}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 align-top font-mono tabular-nums">
                        <div className="text-[#0F1E36]">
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
                            void handleStudentStageChange(st, e.target.value as CrmStage)
                          }
                          className="h-8 px-2 text-xs bg-[#F8FAFC] border border-slate-300 rounded disabled:opacity-60"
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
                              className="inline-flex items-center gap-0.5 text-[#9A6D14] font-medium hover:underline"
                            >
                              Drive <ExternalLink className="w-2.5 h-2.5" aria-hidden="true" />
                            </a>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 align-top text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {waShareUrl && (
                            <a
                              href={waShareUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Send Live Status via WhatsApp"
                              aria-label={`Send status via WhatsApp to ${st.full_name}`}
                              className="inline-flex items-center gap-1 px-2 py-1.5 text-xs font-medium text-[#15803D] bg-green-50 border border-green-200 hover:bg-green-100 rounded"
                            >
                              <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                              WA
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => onOpenStudent360(st)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#F3E5C2] bg-[#0F1E36] hover:bg-[#193052] rounded cursor-pointer"
                          >
                            <UserCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            360°
                          </button>
                          {canDelete && (
                            <button
                              type="button"
                              onClick={() => void handleDeleteStudent(st)}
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
// 4. FINANCE & PARTNER LEDGER TAB (WHATSAPP RECEIPT + CARDS + CONFIRM)
// ============================================================
export function FinanceTab({
  payments,
  students,
  partners,
  partnerLedger,
  settings,
  permissions,
  lang = 'en',
  initialSubTab = 'student',
  onAction,
  onRequestConfirm,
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
  lang?: 'en' | 'bn';
  initialSubTab?: 'student' | 'partner';
  onAction: ActionHandler;
  onRequestConfirm: ConfirmHandler;
  onOpenReceipt: (p: PaymentRecord) => void;
  onOpenPartnerVoucher: (e: PartnerLedgerEntry) => void;
  onExportCsv: (dataset: CsvDataset) => void;
}) {
  const bn = lang === 'bn';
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
    const confirmed = await onRequestConfirm({
      variant: 'confirm',
      title: bn ? 'পেমেন্ট রেকর্ড ও রসিদ তৈরি করবেন?' : 'Record Payment & Generate Receipt?',
      description: bn
        ? `${studentName}-এর নামে ৳ ${Number(amount).toLocaleString('en-US')} (${method} · ${trxId}) অফিশিয়াল পেমেন্ট লেজারে সেভ করা হবে।`
        : `Record ৳ ${Number(amount).toLocaleString('en-US')} via ${method} (${trxId}) for ${studentName} and generate an official receipt?`,
      confirmLabel: bn ? 'হ্যাঁ, পেমেন্ট সেভ করুন' : 'Confirm & Generate Receipt',
      cancelLabel: bn ? 'বাতিল' : 'Cancel',
    });
    if (!confirmed) return;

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

    const confirmed = await onRequestConfirm({
      variant: 'confirm',
      title: bn ? 'পার্টনার লেজার এন্ট্রি সেভ করবেন?' : 'Save Partner Ledger Entry?',
      description: bn
        ? `${matchedPartner.organization_name}-এর জন্য ৳ ${Number(pAmount).toLocaleString('en-US')} (${direction} · ${pStatus}) হিসাব যুক্ত করা হবে।`
        : `Save ৳ ${Number(pAmount).toLocaleString('en-US')} (${direction} · ${pStatus}) for ${matchedPartner.organization_name}?`,
      confirmLabel: bn ? 'হ্যাঁ, সেভ করুন' : 'Save Entry',
      cancelLabel: bn ? 'বাতিল' : 'Cancel',
    });
    if (!confirmed) return;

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
        payment_method:
          pStatus === 'Settled' ? (pMethod === 'Pending' ? 'Bank Transfer' : pMethod) : 'Pending',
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

  const handleDeletePayment = async (p: PaymentRecord) => {
    const confirmed = await onRequestConfirm({
      variant: 'danger',
      title: bn ? 'পেমেন্ট রেকর্ড ডিলিট করবেন?' : 'Delete Payment Record?',
      description: bn
        ? `রসিদ ${p.receipt_no} (${p.student_name} · ৳ ${p.amount_bdt.toLocaleString('en-US')}) স্থায়ীভাবে মুছে ফেলা হবে।`
        : `Permanently delete receipt ${p.receipt_no} (${p.student_name} · ৳ ${p.amount_bdt.toLocaleString('en-US')})?`,
      confirmLabel: bn ? 'হ্যাঁ, ডিলিট করুন' : 'Delete Payment',
      cancelLabel: bn ? 'বাতিল' : 'Cancel',
    });
    if (!confirmed) return;
    await onAction('delete_payment', { receipt_no: p.receipt_no }, `Deleted payment ${p.receipt_no}.`);
  };

  const handleDeletePartnerLedger = async (entry: PartnerLedgerEntry) => {
    const confirmed = await onRequestConfirm({
      variant: 'danger',
      title: bn ? 'পার্টনার ভাউচার মুছে ফেলবেন?' : 'Delete Partner Ledger Entry?',
      description: bn
        ? `ভাউচার ${entry.entry_id} (${entry.partner_name}) স্থায়ীভাবে মুছে ফেলা হবে।`
        : `Permanently delete ledger entry ${entry.entry_id} (${entry.partner_name})?`,
      confirmLabel: bn ? 'হ্যাঁ, ডিলিট করুন' : 'Delete Entry',
      cancelLabel: bn ? 'বাতিল' : 'Cancel',
    });
    if (!confirmed) return;
    await onAction(
      'delete_partner_ledger',
      { entry_id: entry.entry_id },
      `Deleted ledger entry ${entry.entry_id}.`
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Finance ledgers">
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'student'}
            onClick={() => setSubTab('student')}
            className={`min-h-[40px] px-3.5 py-2 text-xs font-medium rounded-md cursor-pointer ${
              subTab === 'student'
                ? 'bg-[#0F1E36] text-[#F3E5C2]'
                : 'bg-white border border-slate-200 text-slate-600'
            }`}
          >
            {bn ? 'স্টুডেন্ট পেমেন্ট' : 'Student Payments'} ({payments.length})
          </button>
          {canViewPartnerLedger && (
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'partner'}
              onClick={() => setSubTab('partner')}
              className={`min-h-[40px] px-3.5 py-2 text-xs font-medium rounded-md cursor-pointer ${
                subTab === 'partner'
                  ? 'bg-[#0F1E36] text-[#F3E5C2]'
                  : 'bg-white border border-slate-200 text-slate-600'
              }`}
            >
              {bn ? 'পার্টনার লেজার' : 'Partner Finance Ledger'} ({partnerLedger.length})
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
              className="inline-flex min-h-[38px] items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:border-[#0F1E36] rounded-md cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              CSV
            </button>
          )}
        </div>
      </div>

      {subTab === 'student' ? (
        <div className="space-y-6">
          {canCreateStudentPay && (
            <form
              onSubmit={handleCreatePayment}
              className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-4 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#0F1E36]">
                  {bn
                    ? `ভেরিফায়েড ক্যাশ-ফ্রি পেমেন্ট রেকর্ড (${settings.company_name})`
                    : `Record Verified Cash-Free Student Payment (${settings.company_name})`}
                </h3>
                <span className="text-[11px] font-medium text-[#16A34A]">
                  {bn ? 'শুধুমাত্র বিকাশ ও ব্যাংক ট্রান্সফার' : 'Cash Disabled · bKash & Bank Transfer Only'}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="pay-st" className="block font-medium text-[#0F1E36] mb-1">
                    {bn ? 'স্টুডেন্ট ফাইল লিংক করুন' : 'Link Student File'}
                  </label>
                  <select
                    id="pay-st"
                    value={studentId}
                    onChange={(e) => handleSelectStudent(e.target.value)}
                    className="w-full h-10 px-3 bg-[#F8FAFC] border border-slate-300 rounded-md"
                  >
                    <option value="">{bn ? 'ফাইল সিলেক্ট করুন...' : 'Select Student File...'}</option>
                    {students.map((s) => (
                      <option key={s.student_id} value={s.student_id}>
                        {s.student_id} — {s.full_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="pay-name" className="block font-medium text-[#0F1E36] mb-1">
                    {bn ? 'আবেদনকারীর নাম *' : 'Student Name *'}
                  </label>
                  <input
                    id="pay-name"
                    required
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    className="w-full h-10 px-3 bg-[#F8FAFC] border border-slate-300 rounded-md"
                  />
                </div>

                <div>
                  <label htmlFor="pay-phone" className="block font-medium text-[#0F1E36] mb-1">
                    {bn ? 'ফোন *' : 'Phone *'}
                  </label>
                  <input
                    id="pay-phone"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full h-10 px-3 font-mono bg-[#F8FAFC] border border-slate-300 rounded-md"
                  />
                </div>

                <div>
                  <label htmlFor="pay-purpose" className="block font-medium text-[#0F1E36] mb-1">
                    {bn ? 'সেবা / খাত *' : 'Service / Purpose *'}
                  </label>
                  <input
                    id="pay-purpose"
                    required
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    className="w-full h-10 px-3 bg-[#F8FAFC] border border-slate-300 rounded-md"
                  />
                </div>

                <div>
                  <label htmlFor="pay-amt" className="block font-medium text-[#0F1E36] mb-1">
                    {bn ? 'টাকার পরিমাণ (BDT) *' : 'Amount (BDT) *'}
                  </label>
                  <input
                    id="pay-amt"
                    type="number"
                    min={1}
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    className="w-full h-10 px-3 font-mono tabular-nums bg-[#F8FAFC] border border-slate-300 rounded-md"
                  />
                </div>

                <div>
                  <label htmlFor="pay-method" className="block font-medium text-[#0F1E36] mb-1">
                    {bn ? 'মাধ্যম (ক্যাশ-ফ্রি) *' : 'Channel (Cash-Free) *'}
                  </label>
                  <select
                    id="pay-method"
                    value={method}
                    onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                    className="w-full h-10 px-3 bg-[#F8FAFC] border border-slate-300 rounded-md"
                  >
                    <option value="bKash">bKash</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="pay-trx" className="block font-medium text-[#0F1E36] mb-1">
                    {bn ? 'ট্রানজেকশন আইডি / ব্যাংক রেফ *' : 'Transaction ID / Bank Ref *'}
                  </label>
                  <input
                    id="pay-trx"
                    required
                    value={trxId}
                    onChange={(e) => setTrxId(e.target.value)}
                    placeholder="e.g., BKH8921KLP"
                    className="w-full h-10 px-3 font-mono bg-[#F8FAFC] border border-slate-300 rounded-md"
                  />
                </div>

                <div>
                  <label htmlFor="pay-sender" className="block font-medium text-[#0F1E36] mb-1">
                    {bn ? 'প্রেরকের নম্বর / ব্যাংকের নাম *' : 'Sender Number / Bank Name *'}
                  </label>
                  <input
                    id="pay-sender"
                    required
                    value={senderAcc}
                    onChange={(e) => setSenderAcc(e.target.value)}
                    placeholder="e.g., City Bank Gulshan"
                    className="w-full h-10 px-3 bg-[#F8FAFC] border border-slate-300 rounded-md"
                  />
                </div>

                <div>
                  <label htmlFor="pay-note" className="block font-medium text-[#0F1E36] mb-1">
                    {bn ? 'মন্তব্য' : 'Remarks'}
                  </label>
                  <input
                    id="pay-note"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="w-full h-10 px-3 bg-[#F8FAFC] border border-slate-300 rounded-md"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="min-h-[42px] px-5 py-2.5 text-xs font-semibold text-[#091324] bg-[#D49B2A] hover:bg-[#BC8720] rounded-md cursor-pointer"
                >
                  {bn ? 'পেমেন্ট সেভ ও রসিদ তৈরি করুন' : 'Save Payment & Generate Receipt'}
                </button>
              </div>
            </form>
          )}

          {/* Mobile Payment Cards (md:hidden) */}
          <div className="space-y-3 md:hidden">
            {payments.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-lg p-8 text-center text-xs text-slate-500">
                {bn ? 'এখনো কোনো পেমেন্ট রেকর্ড নেই।' : 'No payments recorded yet.'}
              </div>
            ) : (
              payments.map((p) => {
                const waUrl = buildWhatsAppReceiptShareUrl(p, settings);
                return (
                  <div
                    key={p.receipt_no}
                    className="bg-white border border-slate-200 rounded-lg p-4 space-y-2.5 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-[#0F1E36]">{p.student_name}</p>
                        <p className="font-mono text-[11px] text-slate-500">
                          {p.receipt_no} · {p.payment_date}
                        </p>
                      </div>
                      <span className="font-mono font-semibold text-sm text-[#0F1E36]">
                        ৳ {p.amount_bdt.toLocaleString('en-US')}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600">
                      {p.purpose} · <span className="text-[#16A34A]">{p.payment_method}</span> (
                      {p.transaction_id})
                    </p>
                    <div className="flex items-center gap-2 pt-1">
                      {canPrintReceipt && (
                        <button
                          type="button"
                          onClick={() => onOpenReceipt(p)}
                          className="flex-1 min-h-[38px] inline-flex items-center justify-center gap-1 px-3 py-1.5 border border-[#D49B2A]/50 text-[#0F1E36] bg-[#F3E5C2]/30 hover:bg-[#F3E5C2]/55 rounded font-semibold cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                          {bn ? 'রসিদ' : 'Receipt'}
                        </button>
                      )}
                      {waUrl && (
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex-1 min-h-[38px] inline-flex items-center justify-center gap-1 px-3 py-1.5 border border-green-200 text-[#15803D] bg-green-50 rounded font-medium"
                        >
                          <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                          WhatsApp
                        </a>
                      )}
                      {canDeleteEntry && (
                        <button
                          type="button"
                          onClick={() => void handleDeletePayment(p)}
                          aria-label={`Delete payment ${p.receipt_no}`}
                          className="min-h-[38px] min-w-[38px] flex items-center justify-center text-slate-500 hover:text-red-700 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Desktop Payments Table (hidden md:block) */}
          <div className="hidden md:block bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#F8FAFC] border-b border-slate-200 text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-medium">
                      {bn ? 'রসিদ ও তারিখ' : 'Receipt & Date'}
                    </th>
                    <th className="px-4 py-3 font-medium">{bn ? 'আবেদনকারী' : 'Student'}</th>
                    <th className="px-4 py-3 font-medium">
                      {bn ? 'মাধ্যম ও TrxID' : 'Channel & TrxID'}
                    </th>
                    <th className="px-4 py-3 font-medium text-right">
                      {bn ? 'পরিমাণ (BDT)' : 'Amount (BDT)'}
                    </th>
                    <th className="px-4 py-3 font-medium text-right">
                      {bn ? 'অ্যাকশন' : 'Actions'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payments.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                        {bn ? 'এখনো কোনো পেমেন্ট রেকর্ড নেই।' : 'No payments recorded yet.'}
                      </td>
                    </tr>
                  ) : (
                    payments.map((p) => {
                      const waUrl = buildWhatsAppReceiptShareUrl(p, settings);
                      return (
                        <tr key={p.receipt_no} className="hover:bg-slate-50">
                          <td className="px-4 py-3 font-mono">
                            <p className="font-semibold text-[#0F1E36]">{p.receipt_no}</p>
                            <p className="text-[11px] text-slate-500">{p.payment_date}</p>
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-medium text-[#0F1E36]">{p.student_name}</p>
                            <p className="text-[11px] text-slate-500">{p.purpose}</p>
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-medium text-[#16A34A]">{p.payment_method}</p>
                            <p className="font-mono text-[11px] text-slate-600">
                              {p.transaction_id}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-[#0F1E36]">
                            ৳ {p.amount_bdt.toLocaleString('en-US')}
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-2">
                              {waUrl && (
                                <a
                                  href={waUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Send Receipt Summary on WhatsApp"
                                  aria-label={`Share receipt ${p.receipt_no} on WhatsApp`}
                                  className="inline-flex items-center gap-1 px-2 py-1 text-[#15803D] bg-green-50 border border-green-200 hover:bg-green-100 rounded font-medium"
                                >
                                  <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                                  WA
                                </a>
                              )}
                              {canPrintReceipt && (
                                <button
                                  type="button"
                                  onClick={() => onOpenReceipt(p)}
                                  className="inline-flex items-center gap-1 text-[#9A6D14] hover:underline font-semibold cursor-pointer"
                                >
                                  <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                                  Receipt
                                </button>
                              )}
                              {canDeleteEntry && (
                                <button
                                  type="button"
                                  onClick={() => void handleDeletePayment(p)}
                                  aria-label={`Delete payment ${p.receipt_no}`}
                                  className="p-1 text-slate-500 hover:text-red-700 cursor-pointer"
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
              <p className="font-mono tabular-nums text-xl font-semibold text-[#0F1E36] mt-1">
                ৳ {partnerSummary.totalReceivableBdt.toLocaleString('en-US')}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Gross Payables: ৳ {partnerSummary.totalPayableBdt.toLocaleString('en-US')}
              </p>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <p className="text-xs text-slate-500">Net Settled Partner Position</p>
              <p className="font-mono tabular-nums text-xl font-semibold text-[#9A6D14] mt-1">
                ৳ {partnerSummary.netSettledPositionBdt.toLocaleString('en-US')}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">Receivable minus Payables</p>
            </div>
          </div>

          {canSettlePartner && (
            <form
              onSubmit={handleCreatePartnerLedger}
              className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 space-y-4 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#0F1E36] flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-[#D49B2A]" aria-hidden="true" />
                  {bn
                    ? 'পার্টনার কমিশন / B2B সার্ভিস ফি রেকর্ড'
                    : 'Record Partner Commission / B2B Fixed Charge / Service Fee'}
                </h3>
                <span className="text-[11px] text-[#16A34A] font-medium">
                  Cash-Free Settlement Enforced
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div>
                  <label htmlFor="pl-partner" className="block font-medium text-[#0F1E36] mb-1">
                    Partner *
                  </label>
                  <select
                    id="pl-partner"
                    required
                    value={partnerId}
                    onChange={(e) => setPartnerId(e.target.value)}
                    className="w-full h-10 px-2.5 bg-[#F8FAFC] border border-slate-300 rounded-md"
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
                  <label htmlFor="pl-dir" className="block font-medium text-[#0F1E36] mb-1">
                    Ledger Direction *
                  </label>
                  <select
                    id="pl-dir"
                    value={direction}
                    onChange={(e) =>
                      setDirection(e.target.value as PartnerLedgerEntry['direction'])
                    }
                    className="w-full h-10 px-2.5 bg-[#F8FAFC] border border-slate-300 rounded-md"
                  >
                    <option value="Receivable from B2B">Receivable from B2B</option>
                    <option value="Payable Commission">Payable Commission</option>
                    <option value="Service Fee Payable">Service Fee Payable</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="pl-client" className="block font-medium text-[#0F1E36] mb-1">
                    Linked Client File
                  </label>
                  <select
                    id="pl-client"
                    value={linkedClientId}
                    onChange={(e) => setLinkedClientId(e.target.value)}
                    className="w-full h-10 px-2.5 bg-[#F8FAFC] border border-slate-300 rounded-md"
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
                  <label htmlFor="pl-amt" className="block font-medium text-[#0F1E36] mb-1">
                    Amount (BDT) *
                  </label>
                  <input
                    id="pl-amt"
                    type="number"
                    min={1}
                    required
                    value={pAmount}
                    onChange={(e) => setPAmount(e.target.value)}
                    className="w-full h-10 px-2.5 font-mono tabular-nums bg-[#F8FAFC] border border-slate-300 rounded-md"
                  />
                </div>

                <div>
                  <label htmlFor="pl-status" className="block font-medium text-[#0F1E36] mb-1">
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
                    className="w-full h-10 px-2.5 bg-[#F8FAFC] border border-slate-300 rounded-md"
                  >
                    <option value="Pending">Pending</option>
                    <option value="Settled">Settled</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="pl-method" className="block font-medium text-[#0F1E36] mb-1">
                    Payment Channel
                  </label>
                  <select
                    id="pl-method"
                    disabled={pStatus === 'Pending'}
                    value={pMethod}
                    onChange={(e) => setPMethod(e.target.value as PaymentMethod | 'Pending')}
                    className="w-full h-10 px-2.5 bg-[#F8FAFC] border border-slate-300 rounded-md disabled:opacity-60"
                  >
                    {pStatus === 'Pending' && <option value="Pending">Pending</option>}
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="bKash">bKash</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="pl-trx" className="block font-medium text-[#0F1E36] mb-1">
                    Bank Ref / bKash TrxID {pStatus === 'Settled' ? '*' : ''}
                  </label>
                  <input
                    id="pl-trx"
                    required={pStatus === 'Settled'}
                    value={pTrxId}
                    onChange={(e) => setPTrxId(e.target.value)}
                    placeholder="Required when Settled"
                    className="w-full h-10 px-2.5 font-mono bg-[#F8FAFC] border border-slate-300 rounded-md"
                  />
                </div>

                <div>
                  <label htmlFor="pl-note" className="block font-medium text-[#0F1E36] mb-1">
                    Notes
                  </label>
                  <input
                    id="pl-note"
                    value={pNotes}
                    onChange={(e) => setPNotes(e.target.value)}
                    placeholder="e.g., B2B Fixed File Fee"
                    className="w-full h-10 px-2.5 bg-[#F8FAFC] border border-slate-300 rounded-md"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="min-h-[40px] px-4 py-2 text-xs font-semibold text-[#091324] bg-[#D49B2A] hover:bg-[#BC8720] rounded-md cursor-pointer"
                >
                  {bn ? 'লেজার এন্ট্রি সেভ করুন' : 'Save Partner Ledger Entry'}
                </button>
              </div>
            </form>
          )}

          {/* Mobile Partner Ledger Cards (md:hidden) */}
          <div className="space-y-3 md:hidden">
            {partnerLedger.map((entry) => (
              <div
                key={entry.entry_id}
                className="bg-white border border-slate-200 rounded-lg p-4 space-y-2.5 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-[#0F1E36]">{entry.partner_name}</p>
                    <p className="font-mono text-[11px] text-slate-500">
                      {entry.entry_id} · {entry.entry_date}
                    </p>
                  </div>
                  <span className="font-mono font-semibold text-sm text-[#0F1E36]">
                    ৳ {entry.amount_bdt.toLocaleString('en-US')}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600">
                  {entry.direction} ·{' '}
                  <span
                    className={
                      entry.status === 'Settled' ? 'text-[#16A34A] font-medium' : 'text-[#B45309]'
                    }
                  >
                    {entry.status} ({entry.payment_method})
                  </span>
                </p>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => onOpenPartnerVoucher(entry)}
                    className="flex-1 min-h-[38px] inline-flex items-center justify-center gap-1 px-3 py-1.5 border border-[#D49B2A]/50 text-[#0F1E36] bg-[#F3E5C2]/30 hover:bg-[#F3E5C2]/55 rounded font-semibold cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                    Voucher
                  </button>
                  {canDeleteEntry && (
                    <button
                      type="button"
                      onClick={() => void handleDeletePartnerLedger(entry)}
                      aria-label={`Delete ledger entry ${entry.entry_id}`}
                      className="min-h-[38px] min-w-[38px] flex items-center justify-center text-slate-500 hover:text-red-700 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Desktop Partner Ledger Table (hidden md:block) */}
          <div className="hidden md:block bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-[#F8FAFC] border-b border-slate-200 text-slate-500">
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
                        <p className="font-semibold text-[#0F1E36]">{entry.entry_id}</p>
                        <p className="text-[11px] text-slate-500">{entry.entry_date}</p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-[#0F1E36]">{entry.partner_name}</p>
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
                      <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-[#0F1E36]">
                        ৳ {entry.amount_bdt.toLocaleString('en-US')}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenPartnerVoucher(entry)}
                            className="inline-flex items-center gap-1 text-[#9A6D14] hover:underline font-semibold cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                            Voucher
                          </button>
                          {canDeleteEntry && (
                            <button
                              type="button"
                              onClick={() => void handleDeletePartnerLedger(entry)}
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
