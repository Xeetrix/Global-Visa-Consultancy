'use client';

import { ChangeEvent, FormEvent, useMemo, useState } from 'react';
import { ArrowUpRight, FileText, Plus, Printer, Upload } from 'lucide-react';
import {
  CRM_STAGES,
  type AutomationLog,
  type CrmStage,
  type Lead,
  type PaymentMethod,
  type PaymentRecord,
  type SiteSettings,
  type StudentFile,
} from '@/lib/types';

export type AdminActionFn = (
  action: string,
  payload: Record<string, unknown>,
  successMsg: string
) => Promise<boolean>;

interface DashboardTabProps {
  connected: boolean;
  leads: Lead[];
  students: StudentFile[];
  payments: PaymentRecord[];
  automationLogs: AutomationLog[];
  onNavigate: (tab: string) => void;
}

export function DashboardTab({
  connected,
  leads,
  students,
  payments,
  automationLogs,
  onNavigate,
}: DashboardTabProps) {
  const today = new Date().toISOString().slice(0, 10);
  const todaysLeads = leads.filter((l) => l.created_at.slice(0, 10) === today).length;
  const dueFollowups = leads.filter(
    (l) => l.next_followup_date && l.next_followup_date <= today && l.stage !== 'Flown' && l.stage !== 'Visa Rejected'
  );
  const approvedCount = leads.filter((l) => l.stage === 'Visa Approved' || l.stage === 'Flown').length;
  const totalCollected = payments.reduce((sum, p) => sum + Number(p.amount_bdt || 0), 0);
  const bkashTotal = payments
    .filter((p) => p.payment_method === 'bKash')
    .reduce((s, p) => s + Number(p.amount_bdt || 0), 0);
  const bankTotal = payments
    .filter((p) => p.payment_method === 'Bank Transfer')
    .reduce((s, p) => s + Number(p.amount_bdt || 0), 0);

  return (
    <div className="space-y-8">
      {/* Top Connection Info */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">Backend Storage Mode</p>
          <p className="text-sm font-semibold text-[#0B1F3A] mt-0.5">
            {connected
              ? 'Live Google Sheet + Google Drive (Apps Script Connected)'
              : 'Interactive Preview Store (Set APPS_SCRIPT_URL & APPS_SCRIPT_SECRET in Vercel to connect live Google Sheet)'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('settings')}
          className="px-4 py-2 text-xs font-medium text-[#0B1F3A] bg-[#F8F9FA] border border-slate-300 hover:bg-slate-100 rounded-md whitespace-nowrap cursor-pointer"
        >
          Configure Settings & Webhooks
        </button>
      </div>

      {/* 4 Tabular KPI Cells */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs text-slate-500">Today’s New Leads</p>
          <p className="font-mono tabular-nums text-3xl font-medium text-[#0B1F3A] mt-2">
            {todaysLeads}
          </p>
          <p className="text-xs text-slate-500 mt-1">Total CRM leads: {leads.length}</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs text-slate-500">Follow-Ups Due Today</p>
          <p className="font-mono tabular-nums text-3xl font-medium text-[#D97706] mt-2">
            {dueFollowups.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">Requires counsellor call</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs text-slate-500">Active Student Files</p>
          <p className="font-mono tabular-nums text-3xl font-medium text-[#0B1F3A] mt-2">
            {students.length}
          </p>
          <p className="text-xs text-[#16A34A] mt-1">{approvedCount} Approved / Flown</p>
        </div>
        <div className="bg-white border border-slate-200 rounded-lg p-5">
          <p className="text-xs text-slate-500">Verified Collections (BDT)</p>
          <p className="font-mono tabular-nums text-2xl font-medium text-[#0B1F3A] mt-2">
            ৳ {totalCollected.toLocaleString('en-US')}
          </p>
          <p className="font-mono text-xs text-slate-500 mt-1">
            bKash ৳{bkashTotal.toLocaleString()} · Bank ৳{bankTotal.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Follow-up Queue + Automation Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-base font-medium text-[#0B1F3A]">Priority Follow-Up Queue</h2>
            <button
              type="button"
              onClick={() => onNavigate('crm')}
              className="text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
            >
              Open Full Pipeline
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-[#F8F9FA] border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="text-left px-4 py-2.5 font-medium">Applicant</th>
                  <th className="text-left px-4 py-2.5 font-medium">Country</th>
                  <th className="text-left px-4 py-2.5 font-medium">Stage</th>
                  <th className="text-right px-4 py-2.5 font-medium">Follow-up</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {leads.slice(0, 6).map((lead) => (
                  <tr key={lead.lead_id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-medium text-[#0B1F3A]">{lead.full_name}</p>
                      <p className="font-mono text-[11px] text-slate-500">{lead.phone}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{lead.target_country}</td>
                    <td className="px-4 py-3 font-medium text-[#0B1F3A]">{lead.stage}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-600">
                      {lead.next_followup_date || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="text-base font-medium text-[#0B1F3A]">Automation & Notification Feed</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {automationLogs.slice(0, 6).map((log) => (
              <div key={log.id} className="px-5 py-3.5 text-xs space-y-1">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="font-mono font-medium text-[#1D4ED8]">{log.event}</span>
                  <span className="font-mono">{log.created_at.slice(0, 10)}</span>
                </div>
                <p className="text-[#0B1F3A] leading-snug">{log.summary}</p>
                <p className="text-[11px] text-slate-500">{log.channel}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

interface CrmTabProps {
  leads: Lead[];
  onAction: AdminActionFn;
}

export function CrmTab({ leads, onAction }: CrmTabProps) {
  const [stageFilter, setStageFilter] = useState<'All' | CrmStage>('All');
  const [search, setSearch] = useState('');
  const [editingLead, setEditingLead] = useState<Lead | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return leads.filter((l) => {
      const stageOk = stageFilter === 'All' || l.stage === stageFilter;
      const textOk =
        !q ||
        l.full_name.toLowerCase().includes(q) ||
        l.phone.toLowerCase().includes(q) ||
        l.passport_no.toLowerCase().includes(q) ||
        l.target_country.toLowerCase().includes(q);
      return stageOk && textOk;
    });
  }, [leads, stageFilter, search]);

  const handleStageChange = async (lead: Lead, newStage: CrmStage) => {
    await onAction(
      'update_lead',
      { lead_id: lead.lead_id, stage: newStage },
      newStage === 'Visa Approved'
        ? `Updated ${lead.full_name} to Visa Approved — Congratulations email & webhook triggered.`
        : `Moved ${lead.full_name} to ${newStage}.`
    );
  };

  const handleConvertToStudent = async (lead: Lead) => {
    await onAction(
      'upsert_student',
      {
        lead_id: lead.lead_id,
        full_name: lead.full_name,
        phone: lead.phone,
        email: lead.email,
        passport_no: lead.passport_no,
        target_country: lead.target_country,
        visa_type: lead.visa_category,
        current_stage: lead.stage,
        counselor_email: lead.assigned_to,
      },
      `Created Student File for ${lead.full_name}.`
    );
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingLead) return;
    const ok = await onAction(
      'update_lead',
      editingLead as unknown as Record<string, unknown>,
      `Saved lead ${editingLead.lead_id}.`
    );
    if (ok) setEditingLead(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, phone, passport, or country..."
          className="h-10 px-3.5 text-sm bg-white border border-slate-300 rounded-md w-full md:w-80 focus:outline-none focus:border-[#1D4ED8]"
        />
        <p className="text-xs text-slate-500">
          Moving any lead to <span className="font-semibold text-[#16A34A]">Visa Approved</span>{' '}
          automatically dispatches the Congratulations workflow.
        </p>
      </div>

      {/* 10-Stage Filter Ribbon */}
      <div className="flex flex-wrap gap-1.5 p-1.5 bg-white border border-slate-200 rounded-lg">
        <button
          type="button"
          onClick={() => setStageFilter('All')}
          className={`px-3 py-1.5 text-xs font-medium rounded-sm cursor-pointer whitespace-nowrap ${
            stageFilter === 'All' ? 'bg-[#0B1F3A] text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          All ({leads.length})
        </button>
        {CRM_STAGES.map((stage) => {
          const count = leads.filter((l) => l.stage === stage).length;
          return (
            <button
              key={stage}
              type="button"
              onClick={() => setStageFilter(stage)}
              className={`px-3 py-1.5 text-xs font-medium rounded-sm cursor-pointer whitespace-nowrap ${
                stageFilter === stage
                  ? 'bg-[#0B1F3A] text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {stage} ({count})
            </button>
          );
        })}
      </div>

      {/* CRM Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-[#F8F9FA] border-b border-slate-200 text-slate-500">
              <tr>
                <th className="text-left px-4 py-3 font-medium">Lead / Applicant</th>
                <th className="text-left px-4 py-3 font-medium">Destination & Track</th>
                <th className="text-left px-4 py-3 font-medium">Pipeline Stage (10 Steps)</th>
                <th className="text-left px-4 py-3 font-medium">Follow-up</th>
                <th className="text-right px-4 py-3 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((lead) => (
                <tr key={lead.lead_id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[#0B1F3A]">{lead.full_name}</p>
                    <p className="font-mono text-[11px] text-slate-500">
                      {lead.lead_id} · {lead.phone}
                    </p>
                    {lead.passport_no && (
                      <p className="font-mono text-[11px] text-slate-500">PP: {lead.passport_no}</p>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-[#0B1F3A]">{lead.target_country}</p>
                    <p className="text-slate-500">{lead.visa_category}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">{lead.source}</p>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      aria-label={`Change stage for ${lead.full_name}`}
                      value={lead.stage}
                      onChange={(e) => void handleStageChange(lead, e.target.value as CrmStage)}
                      className="h-8 px-2 text-xs bg-[#F8F9FA] border border-slate-300 rounded-md text-[#0B1F3A] focus:outline-none focus:border-[#1D4ED8]"
                    >
                      {CRM_STAGES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums text-slate-600">
                    {lead.next_followup_date || '—'}
                  </td>
                  <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => setEditingLead(lead)}
                      className="text-[#1D4ED8] hover:underline font-medium cursor-pointer"
                    >
                      Notes
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleConvertToStudent(lead)}
                      className="px-2.5 py-1 text-[11px] font-medium text-[#0B1F3A] bg-[#F8F9FA] border border-slate-300 hover:bg-slate-100 rounded-sm cursor-pointer"
                    >
                      + Student File
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-slate-500">
                    No leads match this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {editingLead && (
        <form
          onSubmit={handleSaveEdit}
          className="bg-white border border-slate-300 rounded-lg p-6 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-base font-medium text-[#0B1F3A]">
              Edit Lead Notes — {editingLead.full_name} ({editingLead.lead_id})
            </h3>
            <button
              type="button"
              onClick={() => setEditingLead(null)}
              className="text-xs text-slate-500 hover:text-[#0B1F3A] cursor-pointer"
            >
              Cancel
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Passport No.</label>
              <input
                type="text"
                value={editingLead.passport_no}
                onChange={(e) => setEditingLead({ ...editingLead, passport_no: e.target.value })}
                className="w-full h-9 px-3 text-xs font-mono border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Assigned Counsellor</label>
              <input
                type="text"
                value={editingLead.assigned_to}
                onChange={(e) => setEditingLead({ ...editingLead, assigned_to: e.target.value })}
                className="w-full h-9 px-3 text-xs border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Next Follow-Up</label>
              <input
                type="date"
                value={editingLead.next_followup_date}
                onChange={(e) =>
                  setEditingLead({ ...editingLead, next_followup_date: e.target.value })
                }
                className="w-full h-9 px-3 text-xs font-mono border border-slate-300 rounded-md"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Internal Notes</label>
            <textarea
              rows={3}
              value={editingLead.notes}
              onChange={(e) => setEditingLead({ ...editingLead, notes: e.target.value })}
              className="w-full p-3 text-xs border border-slate-300 rounded-md"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md cursor-pointer"
          >
            Save Lead Update
          </button>
        </form>
      )}
    </div>
  );
}

interface StudentsTabProps {
  students: StudentFile[];
  onAction: AdminActionFn;
}

export function StudentsTab({ students, onAction }: StudentsTabProps) {
  const [selectedId, setSelectedId] = useState<string>(students[0]?.student_id || '');
  const [docTitle, setDocTitle] = useState('');
  const [docFileName, setDocFileName] = useState('');
  const [docBase64, setDocBase64] = useState<string | undefined>(undefined);
  const [docMime, setDocMime] = useState<string | undefined>(undefined);
  const [docUrl, setDocUrl] = useState('');
  const [showNewForm, setShowNewForm] = useState(false);
  const [newStudent, setNewStudent] = useState({
    full_name: '',
    phone: '',
    email: '',
    passport_no: '',
    target_country: 'South Korea',
    university_or_employer: '',
    visa_type: 'D-2 Student Visa',
  });

  const activeStudent = students.find((s) => s.student_id === selectedId) || students[0] || null;
  const [statusNoteDraft, setStatusNoteDraft] = useState(activeStudent?.status_note_public || '');

  const handleFileInput = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setDocFileName(file.name);
    setDocMime(file.type || 'application/pdf');
    const reader = new FileReader();
    reader.onload = () => {
      const str = String(reader.result || '');
      const base64 = str.includes(',') ? str.split(',')[1] : str;
      setDocBase64(base64);
    };
    reader.readAsDataURL(file);
  };

  const handleUploadDoc = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeStudent) return;
    const ok = await onAction(
      'upload_student_doc',
      {
        student_id: activeStudent.student_id,
        title: docTitle || 'Applicant Document',
        file_name: docFileName || 'document.pdf',
        url: docUrl,
        base64Content: docBase64,
        mimeType: docMime,
      },
      `Attached "${docTitle || docFileName}" to ${activeStudent.student_id} Google Drive folder.`
    );
    if (ok) {
      setDocTitle('');
      setDocFileName('');
      setDocUrl('');
      setDocBase64(undefined);
    }
  };

  const handleCreateStudent = async (e: FormEvent) => {
    e.preventDefault();
    const ok = await onAction(
      'upsert_student',
      newStudent,
      `Created new student file for ${newStudent.full_name}.`
    );
    if (ok) {
      setShowNewForm(false);
      setNewStudent({
        full_name: '',
        phone: '',
        email: '',
        passport_no: '',
        target_country: 'South Korea',
        university_or_employer: '',
        visa_type: 'D-2 Student Visa',
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <p className="text-xs text-slate-600">
          Updates here sync directly with the public Passport / Phone File Status Tracker (`/track`).
        </p>
        <button
          type="button"
          onClick={() => setShowNewForm((p) => !p)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#0B1F3A] hover:bg-[#16325B] rounded-md cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          New Student File
        </button>
      </div>

      {showNewForm && (
        <form
          onSubmit={handleCreateStudent}
          className="bg-white border border-slate-200 rounded-lg p-6 grid grid-cols-1 sm:grid-cols-3 gap-4"
        >
          <input
            required
            placeholder="Full Name *"
            value={newStudent.full_name}
            onChange={(e) => setNewStudent({ ...newStudent, full_name: e.target.value })}
            className="h-9 px-3 text-xs border border-slate-300 rounded-md"
          />
          <input
            required
            placeholder="Phone *"
            value={newStudent.phone}
            onChange={(e) => setNewStudent({ ...newStudent, phone: e.target.value })}
            className="h-9 px-3 text-xs border border-slate-300 rounded-md"
          />
          <input
            placeholder="Passport No."
            value={newStudent.passport_no}
            onChange={(e) => setNewStudent({ ...newStudent, passport_no: e.target.value })}
            className="h-9 px-3 text-xs font-mono border border-slate-300 rounded-md"
          />
          <input
            required
            placeholder="Target Country *"
            value={newStudent.target_country}
            onChange={(e) => setNewStudent({ ...newStudent, target_country: e.target.value })}
            className="h-9 px-3 text-xs border border-slate-300 rounded-md"
          />
          <input
            placeholder="University / Employer"
            value={newStudent.university_or_employer}
            onChange={(e) =>
              setNewStudent({ ...newStudent, university_or_employer: e.target.value })
            }
            className="h-9 px-3 text-xs border border-slate-300 rounded-md"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              className="flex-1 h-9 text-xs font-medium text-white bg-[#1D4ED8] rounded-md cursor-pointer"
            >
              Create File
            </button>
            <button
              type="button"
              onClick={() => setShowNewForm(false)}
              className="px-3 h-9 text-xs border border-slate-300 rounded-md cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Student List */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-lg divide-y divide-slate-100">
          {students.map((st) => (
            <button
              key={st.student_id}
              type="button"
              onClick={() => {
                setSelectedId(st.student_id);
                setStatusNoteDraft(st.status_note_public);
              }}
              className={`w-full text-left p-4 transition-colors cursor-pointer ${
                activeStudent?.student_id === st.student_id ? 'bg-slate-50' : 'hover:bg-slate-50/50'
              }`}
            >
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="font-mono text-slate-500">{st.student_id}</span>
                <span className="font-medium text-[#1D4ED8]">{st.current_stage}</span>
              </div>
              <p className="text-sm font-semibold text-[#0B1F3A]">{st.full_name}</p>
              <p className="text-xs text-slate-500 mt-0.5">
                {st.target_country} · PP: <span className="font-mono">{st.passport_no || '—'}</span>
              </p>
            </button>
          ))}
        </div>

        {/* Active Student Details + Drive Upload */}
        {activeStudent && (
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-6 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-200">
              <div>
                <p className="font-mono text-xs text-slate-500">{activeStudent.student_id}</p>
                <h3 className="text-xl font-medium text-[#0B1F3A]">{activeStudent.full_name}</h3>
                <p className="text-xs text-slate-600 mt-0.5">
                  {activeStudent.university_or_employer} ({activeStudent.visa_type})
                </p>
              </div>
              <a
                href={activeStudent.drive_folder_url || 'https://drive.google.com'}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:underline"
              >
                Open Google Drive Folder
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Pipeline Stage (Live Tracker)
                </label>
                <select
                  value={activeStudent.current_stage}
                  onChange={(e) =>
                    void onAction(
                      'upsert_student',
                      { ...activeStudent, current_stage: e.target.value },
                      `Updated stage for ${activeStudent.full_name}.`
                    )
                  }
                  className="w-full h-9 px-3 text-xs bg-[#F8F9FA] border border-slate-300 rounded-md"
                >
                  {CRM_STAGES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Passport & Contact
                </label>
                <p className="h-9 px-3 flex items-center text-xs font-mono bg-[#F8F9FA] border border-slate-200 rounded-md text-slate-700">
                  {activeStudent.passport_no || 'No Passport'} · {activeStudent.phone}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-medium text-slate-600">
                Public Tracker Status Message (Visible to Student on /track)
              </label>
              <textarea
                rows={2}
                value={statusNoteDraft}
                onChange={(e) => setStatusNoteDraft(e.target.value)}
                className="w-full p-3 text-xs border border-slate-300 rounded-md"
              />
              <button
                type="button"
                onClick={() =>
                  void onAction(
                    'upsert_student',
                    { ...activeStudent, status_note_public: statusNoteDraft },
                    'Updated public status note.'
                  )
                }
                className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#0B1F3A] hover:bg-[#16325B] rounded-md cursor-pointer"
              >
                Publish Status Update
              </button>
            </div>

            {/* Documents & Upload */}
            <div className="pt-5 border-t border-slate-200 space-y-4">
              <h4 className="text-sm font-semibold text-[#0B1F3A]">
                Student Documents ({activeStudent.documents.length})
              </h4>

              <ul className="divide-y divide-slate-100 border border-slate-200 rounded-md">
                {activeStudent.documents.map((doc) => (
                  <li key={doc.doc_id} className="px-4 py-2.5 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-slate-400" aria-hidden="true" />
                      <div>
                        <p className="font-medium text-[#0B1F3A]">{doc.title}</p>
                        <p className="font-mono text-[11px] text-slate-500">
                          {doc.file_name} · {doc.uploaded_at}
                        </p>
                      </div>
                    </div>
                    <a
                      href={doc.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#1D4ED8] hover:underline font-medium"
                    >
                      Open
                    </a>
                  </li>
                ))}
              </ul>

              <form
                onSubmit={handleUploadDoc}
                className="bg-[#F8F9FA] border border-slate-200 rounded-md p-4 space-y-3"
              >
                <p className="text-xs font-semibold text-[#0B1F3A]">
                  Upload Document to Google Drive (`Students/{activeStudent.student_id}`)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    required
                    placeholder="Document Title (e.g. Offer Letter)"
                    value={docTitle}
                    onChange={(e) => setDocTitle(e.target.value)}
                    className="h-9 px-3 text-xs bg-white border border-slate-300 rounded-md"
                  />
                  <input
                    type="file"
                    onChange={handleFileInput}
                    className="h-9 px-2 py-1.5 text-xs bg-white border border-slate-300 rounded-md"
                  />
                </div>
                <input
                  placeholder="Or paste existing Google Drive file URL (optional)"
                  value={docUrl}
                  onChange={(e) => setDocUrl(e.target.value)}
                  className="w-full h-9 px-3 text-xs bg-white border border-slate-300 rounded-md"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  Save & Attach Document
                </button>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

interface FinanceTabProps {
  payments: PaymentRecord[];
  students: StudentFile[];
  settings: SiteSettings;
  onAction: AdminActionFn;
  onOpenReceipt: (payment: PaymentRecord) => void;
}

export function FinanceTab({
  payments,
  students,
  onAction,
  onOpenReceipt,
}: FinanceTabProps) {
  const [studentId, setStudentId] = useState(students[0]?.student_id || '');
  const [studentName, setStudentName] = useState(students[0]?.full_name || '');
  const [phone, setPhone] = useState(students[0]?.phone || '');
  const [purpose, setPurpose] = useState('');
  const [amountBdt, setAmountBdt] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('bKash');
  const [trxId, setTrxId] = useState('');
  const [senderInfo, setSenderInfo] = useState('');
  const [notes, setNotes] = useState('');

  const handleSelectStudent = (id: string) => {
    setStudentId(id);
    const match = students.find((s) => s.student_id === id);
    if (match) {
      setStudentName(match.full_name);
      setPhone(match.phone);
    }
  };

  const handleRecordPayment = async (e: FormEvent) => {
    e.preventDefault();
    const ok = await onAction(
      'create_payment',
      {
        student_id: studentId,
        student_name: studentName,
        phone,
        purpose,
        amount_bdt: Number(amountBdt),
        payment_method: method,
        transaction_id: trxId,
        sender_account_or_bank: senderInfo,
        notes,
      },
      'Payment verified & official receipt generated.'
    );
    if (ok) {
      setPurpose('');
      setAmountBdt('');
      setTrxId('');
      setSenderInfo('');
      setNotes('');
    }
  };

  return (
    <div className="space-y-8">
      {/* Cash-Free Compliance Notice */}
      <div className="bg-white border border-slate-200 rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#0B1F3A]">
            Strict Cash-Free Financial Policy Active
          </p>
          <p className="text-xs text-slate-600 mt-0.5">
            Only <span className="font-semibold">bKash</span> and{' '}
            <span className="font-semibold">Bank Transfer</span> with a verified Transaction ID are
            accepted. Cash entries are disabled at both UI and Apps Script API layers.
          </p>
        </div>
      </div>

      {/* New Payment Entry Form */}
      <form
        onSubmit={handleRecordPayment}
        className="bg-white border border-slate-200 rounded-lg p-6 space-y-4"
      >
        <h2 className="text-base font-medium text-[#0B1F3A]">
          Record Verified Payment & Generate Official Receipt
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Link Student File</label>
            <select
              value={studentId}
              onChange={(e) => handleSelectStudent(e.target.value)}
              className="w-full h-10 px-3 text-xs bg-[#F8F9FA] border border-slate-300 rounded-md"
            >
              <option value="">Manual Student Entry</option>
              {students.map((s) => (
                <option key={s.student_id} value={s.student_id}>
                  {s.student_id} — {s.full_name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Student Name *</label>
            <input
              required
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              className="w-full h-10 px-3 text-xs border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Phone *</label>
            <input
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full h-10 px-3 text-xs font-mono border border-slate-300 rounded-md"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Payment Method (No Cash) *
            </label>
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value as PaymentMethod)}
              className="w-full h-10 px-3 text-xs bg-[#F8F9FA] border border-slate-300 rounded-md font-medium"
            >
              <option value="bKash">bKash Merchant / Payment</option>
              <option value="Bank Transfer">Corporate Bank Transfer</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Amount (BDT) *</label>
            <input
              type="number"
              required
              min={100}
              value={amountBdt}
              onChange={(e) => setAmountBdt(e.target.value)}
              placeholder="25000"
              className="w-full h-10 px-3 text-xs font-mono border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              TrxID / Bank Ref No. *
            </label>
            <input
              required
              minLength={4}
              value={trxId}
              onChange={(e) => setTrxId(e.target.value)}
              placeholder="BKS9K7M2P4Q1"
              className="w-full h-10 px-3 text-xs font-mono uppercase border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Sender bKash / Bank Name *
            </label>
            <input
              required
              value={senderInfo}
              onChange={(e) => setSenderInfo(e.target.value)}
              placeholder="BRAC Bank / 017XX-XXXXXX"
              className="w-full h-10 px-3 text-xs border border-slate-300 rounded-md"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <input
            required
            value={purpose}
            onChange={(e) => setPurpose(e.target.value)}
            placeholder="Payment Purpose (e.g. Germany File Opening & Blocked Account Support) *"
            className="h-10 px-3 text-xs border border-slate-300 rounded-md"
          />
          <input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Verification notes (optional)"
            className="h-10 px-3 text-xs border border-slate-300 rounded-md"
          />
        </div>

        <button
          type="submit"
          className="px-5 py-2.5 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md cursor-pointer"
        >
          Save Payment & Issue Receipt
        </button>
      </form>

      {/* Payments Ledger Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-[#F8F9FA] border-b border-slate-200 text-slate-500">
              <tr>
                <th className="text-left px-4 py-3 font-medium">Receipt</th>
                <th className="text-left px-4 py-3 font-medium">Student & Purpose</th>
                <th className="text-left px-4 py-3 font-medium">Channel & TrxID</th>
                <th className="text-right px-4 py-3 font-medium">Amount (BDT)</th>
                <th className="text-right px-4 py-3 font-medium">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payments.map((p) => (
                <tr key={p.receipt_no} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 font-mono">
                    <p className="font-semibold text-[#0B1F3A]">{p.receipt_no}</p>
                    <p className="text-[11px] text-slate-500">{p.payment_date}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-[#0B1F3A]">{p.student_name}</p>
                    <p className="text-slate-500">{p.purpose}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-[#16A34A]">{p.payment_method}</p>
                    <p className="font-mono text-[11px] text-slate-500">{p.transaction_id}</p>
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-[#0B1F3A]">
                    ৳ {Number(p.amount_bdt).toLocaleString('en-US')}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => onOpenReceipt(p)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-[#1D4ED8] hover:bg-slate-100 rounded-sm cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                      Receipt
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
