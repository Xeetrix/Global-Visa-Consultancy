'use client';

import { FormEvent, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  ExternalLink,
  FileText,
  FolderOpen,
  MessageSquarePlus,
  Pencil,
  Plus,
  Trash2,
  Upload,
  UserCheck,
  X,
} from 'lucide-react';
import { calculateStudentBalance } from '@/lib/finance';
import { hasPermission } from '@/lib/permissions';
import { sanitizeExternalUrl } from '@/lib/security';
import {
  CRM_STAGES,
  type ChecklistItem,
  type CrmStage,
  type Employee,
  type Lead,
  type Partner,
  type PaymentRecord,
  type PermissionKey,
  type StudentDocument,
  type StudentFile,
} from '@/lib/types';

type ActionHandler = (
  action: string,
  payload: Record<string, unknown>,
  successMsg: string
) => Promise<boolean>;

interface Client360DrawerProps {
  mode: 'lead' | 'student';
  lead?: Lead;
  student?: StudentFile;
  partners: Partner[];
  employees: Employee[];
  payments: PaymentRecord[];
  permissions: PermissionKey[];
  onClose: () => void;
  onAction: ActionHandler;
  onOpenReceipt: (payment: PaymentRecord) => void;
}

export function Client360Drawer({
  mode,
  lead,
  student,
  partners,
  employees,
  payments,
  permissions,
  onClose,
  onAction,
  onOpenReceipt,
}: Client360DrawerProps) {
  const [section, setSection] = useState<'overview' | 'finance' | 'docs' | 'notes'>('overview');

  // Editable Profile State
  const [fullName, setFullName] = useState(student?.full_name || lead?.full_name || '');
  const [phone, setPhone] = useState(student?.phone || lead?.phone || '');
  const [email, setEmail] = useState(student?.email || lead?.email || '');
  const [passportNo, setPassportNo] = useState(student?.passport_no || lead?.passport_no || '');
  const [targetCountry, setTargetCountry] = useState(
    student?.target_country || lead?.target_country || ''
  );
  const [visaType, setVisaType] = useState(student?.visa_type || lead?.visa_category || '');
  const [institution, setInstitution] = useState(
    student?.university_or_employer || lead?.education_or_profile || ''
  );
  const [stage, setStage] = useState<CrmStage>(
    student?.current_stage || lead?.stage || 'New Lead'
  );
  const [publicNote, setPublicNote] = useState(student?.status_note_public || '');
  const [assignedTo, setAssignedTo] = useState(student?.counselor_email || lead?.assigned_to || '');
  const [followupDate, setFollowupDate] = useState(lead?.next_followup_date || '');
  const [b2bPartnerId, setB2bPartnerId] = useState(student?.partner_id || lead?.partner_id || '');
  const [servicePartnerId, setServicePartnerId] = useState(student?.service_partner_id || '');
  const [uniPartnerId, setUniPartnerId] = useState(student?.university_partner_id || '');
  const [contractFee, setContractFee] = useState(
    String(student?.contract_fee_bdt ?? lead?.contract_fee_bdt ?? 0)
  );

  // Notes state
  const [noteInput, setNoteInput] = useState('');

  // Checklist state
  const [newCheckItem, setNewCheckItem] = useState('');

  // Doc upload & edit state
  const [docTitle, setDocTitle] = useState('');
  const [docUrl, setDocUrl] = useState('');
  const [docFileName, setDocFileName] = useState('');
  const [docBase64, setDocBase64] = useState('');
  const [docMime, setDocMime] = useState('');
  const [editingDoc, setEditingDoc] = useState<StudentDocument | null>(null);

  useEffect(() => {
    setFullName(student?.full_name || lead?.full_name || '');
    setPhone(student?.phone || lead?.phone || '');
    setEmail(student?.email || lead?.email || '');
    setPassportNo(student?.passport_no || lead?.passport_no || '');
    setTargetCountry(student?.target_country || lead?.target_country || '');
    setVisaType(student?.visa_type || lead?.visa_category || '');
    setInstitution(student?.university_or_employer || lead?.education_or_profile || '');
    setStage(student?.current_stage || lead?.stage || 'New Lead');
    setPublicNote(student?.status_note_public || '');
    setAssignedTo(student?.counselor_email || lead?.assigned_to || '');
    setFollowupDate(lead?.next_followup_date || '');
    setB2bPartnerId(student?.partner_id || lead?.partner_id || '');
    setServicePartnerId(student?.service_partner_id || '');
    setUniPartnerId(student?.university_partner_id || '');
    setContractFee(String(student?.contract_fee_bdt ?? lead?.contract_fee_bdt ?? 0));
  }, [lead, student]);

  const b2bPartners = useMemo(
    () => partners.filter((p) => p.partner_type === 'B2B Agent'),
    [partners]
  );
  const servicePartners = useMemo(
    () => partners.filter((p) => p.partner_type === 'Service Partner'),
    [partners]
  );
  const uniPartners = useMemo(
    () => partners.filter((p) => p.partner_type === 'University'),
    [partners]
  );

  const clientPayments = useMemo(() => {
    if (student) {
      return payments.filter(
        (p) =>
          p.student_id === student.student_id ||
          (p.phone && p.phone === student.phone)
      );
    }
    if (lead) {
      return payments.filter((p) => p.phone && p.phone === lead.phone);
    }
    return [];
  }, [payments, student, lead]);

  const balance = useMemo(
    () =>
      calculateStudentBalance(
        {
          student_id: student?.student_id || '__lead__',
          contract_fee_bdt: Number(contractFee) || 0,
        },
        student
          ? clientPayments
          : clientPayments.map((p) => ({ ...p, student_id: '__lead__' }))
      ),
    [contractFee, clientPayments, student]
  );

  const canEditProfile =
    mode === 'student'
      ? hasPermission(permissions, ['students.edit_profile', 'students.update_stage'])
      : hasPermission(permissions, ['crm.edit_details', 'crm.update_notes']);
  const canConvert = hasPermission(permissions, ['crm.convert_student', 'students.create']);
  const canEditChecklist = hasPermission(permissions, 'students.checklist_edit');
  const canViewDocs = hasPermission(permissions, 'students.docs_view');
  const canUploadDocs = hasPermission(permissions, 'students.docs_upload');
  const canEditDeleteDocs = hasPermission(permissions, 'students.docs_edit_delete');
  const canAddNotes =
    mode === 'student'
      ? hasPermission(permissions, ['students.edit_profile', 'students.update_stage'])
      : hasPermission(permissions, 'crm.update_notes');
  const canPrintReceipt = hasPermission(permissions, 'finance.receipt_print');

  const notesLog = useMemo(() => {
    const merged = [
      ...(student?.notes_log || []),
      ...(lead?.notes_log || []),
    ];
    return merged.sort((a, b) => b.created_at.localeCompare(a.created_at));
  }, [student, lead]);

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    const matchedPartner = partners.find((p) => p.partner_id === b2bPartnerId);
    if (mode === 'student' && student) {
      await onAction(
        'upsert_student',
        {
          ...student,
          full_name: fullName,
          phone,
          email,
          passport_no: passportNo,
          target_country: targetCountry,
          visa_type: visaType,
          university_or_employer: institution,
          current_stage: stage,
          status_note_public: publicNote,
          counselor_email: assignedTo,
          partner_id: b2bPartnerId,
          partner_name: matchedPartner?.organization_name || '',
          service_partner_id: servicePartnerId,
          university_partner_id: uniPartnerId,
          contract_fee_bdt: Number(contractFee) || 0,
        },
        `Updated 360° student profile for ${fullName}.`
      );
    } else if (lead) {
      await onAction(
        'update_lead',
        {
          lead_id: lead.lead_id,
          full_name: fullName,
          phone,
          email,
          passport_no: passportNo,
          target_country: targetCountry,
          visa_category: visaType,
          education_or_profile: institution,
          stage,
          assigned_to: assignedTo,
          next_followup_date: followupDate,
          partner_id: b2bPartnerId,
          partner_name: matchedPartner?.organization_name || '',
          contract_fee_bdt: Number(contractFee) || 0,
        },
        `Updated 360° lead profile for ${fullName}.`
      );
    }
  };

  const handleConvertToStudent = async () => {
    if (!lead) return;
    const matchedPartner = partners.find((p) => p.partner_id === b2bPartnerId);
    await onAction(
      'convert_lead_to_student',
      {
        lead_id: lead.lead_id,
        full_name: fullName,
        phone,
        email,
        passport_no: passportNo,
        target_country: targetCountry,
        visa_type: visaType,
        university_or_employer: institution,
        current_stage: stage === 'New Lead' ? 'Documents Collected' : stage,
        counselor_email: assignedTo,
        partner_id: b2bPartnerId,
        partner_name: matchedPartner?.organization_name || '',
        contract_fee_bdt: Number(contractFee) || 0,
      },
      `Converted ${fullName} into an active Student File.`
    );
  };

  const handleAddNote = async (e: FormEvent) => {
    e.preventDefault();
    if (!noteInput.trim()) return;
    const actionName = mode === 'student' && student ? 'add_student_note' : 'add_lead_note';
    const payload =
      mode === 'student' && student
        ? { student_id: student.student_id, text: noteInput.trim() }
        : { lead_id: lead?.lead_id, text: noteInput.trim() };
    const ok = await onAction(actionName, payload, 'Follow-up note added to timeline.');
    if (ok) setNoteInput('');
  };

  const cycleChecklistStatus = async (itemId: string) => {
    if (!student || !canEditChecklist) return;
    const nextOrder: Record<ChecklistItem['status'], ChecklistItem['status']> = {
      Pending: 'Submitted',
      Submitted: 'Verified',
      Verified: 'Pending',
    };
    const nextList = (student.checklist || []).map((c) =>
      c.item_id === itemId ? { ...c, status: nextOrder[c.status] } : c
    );
    await onAction(
      'upsert_student',
      { student_id: student.student_id, checklist: nextList },
      'Document checklist updated.'
    );
  };

  const addChecklistItem = async (e: FormEvent) => {
    e.preventDefault();
    if (!student || !newCheckItem.trim()) return;
    const nextList: ChecklistItem[] = [
      ...(student.checklist || []),
      {
        item_id: `CHK-${Date.now().toString().slice(-5)}`,
        label: newCheckItem.trim(),
        status: 'Pending',
      },
    ];
    const ok = await onAction(
      'upsert_student',
      { student_id: student.student_id, checklist: nextList },
      'Added item to checklist.'
    );
    if (ok) setNewCheckItem('');
  };

  const handleFileInput = (file: File | undefined) => {
    if (!file) return;
    setDocFileName(file.name);
    setDocMime(file.type || 'application/octet-stream');
    if (!docTitle) setDocTitle(file.name.replace(/\.[^.]+$/, ''));
    const reader = new FileReader();
    reader.onload = () => {
      const str = typeof reader.result === 'string' ? reader.result : '';
      const base64 = str.includes(',') ? str.split(',')[1] : '';
      setDocBase64(base64);
    };
    reader.readAsDataURL(file);
  };

  const handleUploadDoc = async (e: FormEvent) => {
    e.preventDefault();
    if (!student || !docTitle.trim()) return;
    const ok = await onAction(
      'upload_student_doc',
      {
        student_id: student.student_id,
        title: docTitle.trim(),
        file_name: docFileName || `${docTitle.trim()}.pdf`,
        url: docUrl.trim() || student.drive_folder_url || 'https://drive.google.com',
        base64Content: docBase64 || undefined,
        mimeType: docMime || undefined,
      },
      'Document attached to client vault.'
    );
    if (ok) {
      setDocTitle('');
      setDocUrl('');
      setDocFileName('');
      setDocBase64('');
      setDocMime('');
    }
  };

  const handleSaveDocEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!student || !editingDoc) return;
    const ok = await onAction(
      'update_student_doc',
      {
        student_id: student.student_id,
        doc_id: editingDoc.doc_id,
        title: editingDoc.title,
        url: editingDoc.url,
      },
      'Document metadata updated.'
    );
    if (ok) setEditingDoc(null);
  };

  const handleDeleteDoc = async (docId: string) => {
    if (!student) return;
    await onAction(
      'delete_student_doc',
      { student_id: student.student_id, doc_id: docId },
      'Document removed from client vault.'
    );
  };

  const refId = student?.student_id || lead?.lead_id || '';
  const driveFolderHref = sanitizeExternalUrl(student?.drive_folder_url);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Client 360 Profile for ${fullName}`}
      className="fixed inset-0 z-50 bg-[#091324]/55 flex justify-end"
    >
      <div className="bg-white w-full max-w-3xl h-full flex flex-col border-l border-slate-200 shadow-2xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 bg-[#F8FAFC] flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="font-mono text-[11px] text-slate-500">
              {refId} · {student ? 'Active Student File' : 'CRM Lead'} · {targetCountry}
            </p>
            <h2 className="text-lg font-semibold text-[#0F1E36] truncate">{fullName}</h2>
            <p className="text-xs text-slate-600 mt-0.5">
              {phone} {email ? `· ${email}` : ''} {passportNo ? `· Passport: ${passportNo}` : ''}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {!student && lead && canConvert && (
              <button
                type="button"
                onClick={handleConvertToStudent}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#16A34A] hover:bg-[#15803D] rounded-md cursor-pointer"
              >
                <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                Convert to Student File
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close client 360 profile"
              className="p-1.5 text-slate-500 hover:text-[#0F1E36] rounded-md cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Sub-nav Tabs */}
        <div className="px-6 border-b border-slate-200 bg-white flex items-center gap-6 text-xs font-medium overflow-x-auto">
          {(
            [
              ['overview', 'Profile & Partners'],
              ['finance', `Finance (Due ৳${balance.dueBdt.toLocaleString('en-US')})`],
              ['docs', `Checklist & Docs (${student?.documents.length || 0})`],
              ['notes', `Notes Log (${notesLog.length})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSection(id)}
              className={`py-3 border-b-2 whitespace-nowrap cursor-pointer ${
                section === id
                  ? 'border-[#D49B2A] text-[#0F1E36] font-semibold'
                  : 'border-transparent text-slate-500 hover:text-[#0F1E36]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {section === 'overview' && (
            <form onSubmit={handleSaveProfile} className="space-y-5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="c360-name" className="block font-medium text-[#0F1E36] mb-1">
                    Full Name
                  </label>
                  <input
                    id="c360-name"
                    disabled={!canEditProfile}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full h-10 px-3 bg-[#F8FAFC] border border-slate-300 rounded-md focus:bg-white focus:border-[#D49B2A] focus:outline-none disabled:opacity-60"
                  />
                </div>
                <div>
                  <label htmlFor="c360-phone" className="block font-medium text-[#0F1E36] mb-1">
                    Phone / WhatsApp
                  </label>
                  <input
                    id="c360-phone"
                    disabled={!canEditProfile}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full h-10 px-3 font-mono bg-[#F8FAFC] border border-slate-300 rounded-md focus:bg-white focus:border-[#D49B2A] focus:outline-none disabled:opacity-60"
                  />
                </div>
                <div>
                  <label htmlFor="c360-email" className="block font-medium text-[#0F1E36] mb-1">
                    Email Address
                  </label>
                  <input
                    id="c360-email"
                    type="email"
                    disabled={!canEditProfile}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full h-10 px-3 bg-[#F8FAFC] border border-slate-300 rounded-md focus:bg-white focus:border-[#D49B2A] focus:outline-none disabled:opacity-60"
                  />
                </div>
                <div>
                  <label htmlFor="c360-passport" className="block font-medium text-[#0F1E36] mb-1">
                    Passport Number
                  </label>
                  <input
                    id="c360-passport"
                    disabled={!canEditProfile}
                    value={passportNo}
                    onChange={(e) => setPassportNo(e.target.value)}
                    className="w-full h-10 px-3 font-mono bg-[#F8FAFC] border border-slate-300 rounded-md focus:bg-white focus:border-[#D49B2A] focus:outline-none disabled:opacity-60"
                  />
                </div>
                <div>
                  <label htmlFor="c360-country" className="block font-medium text-[#0F1E36] mb-1">
                    Target Country
                  </label>
                  <input
                    id="c360-country"
                    disabled={!canEditProfile}
                    value={targetCountry}
                    onChange={(e) => setTargetCountry(e.target.value)}
                    className="w-full h-10 px-3 bg-[#F8FAFC] border border-slate-300 rounded-md focus:bg-white focus:border-[#D49B2A] focus:outline-none disabled:opacity-60"
                  />
                </div>
                <div>
                  <label htmlFor="c360-visa" className="block font-medium text-[#0F1E36] mb-1">
                    Visa Category / Track
                  </label>
                  <input
                    id="c360-visa"
                    disabled={!canEditProfile}
                    value={visaType}
                    onChange={(e) => setVisaType(e.target.value)}
                    className="w-full h-10 px-3 bg-[#F8FAFC] border border-slate-300 rounded-md focus:bg-white focus:border-[#D49B2A] focus:outline-none disabled:opacity-60"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="c360-inst" className="block font-medium text-[#0F1E36] mb-1">
                    Academic Profile / University or Employer
                  </label>
                  <input
                    id="c360-inst"
                    disabled={!canEditProfile}
                    value={institution}
                    onChange={(e) => setInstitution(e.target.value)}
                    className="w-full h-10 px-3 bg-[#F8FAFC] border border-slate-300 rounded-md focus:bg-white focus:border-[#D49B2A] focus:outline-none disabled:opacity-60"
                  />
                </div>

                <div>
                  <label htmlFor="c360-stage" className="block font-medium text-[#0F1E36] mb-1">
                    10-Step Pipeline Stage
                  </label>
                  <select
                    id="c360-stage"
                    disabled={!canEditProfile}
                    value={stage}
                    onChange={(e) => setStage(e.target.value as CrmStage)}
                    className="w-full h-10 px-3 bg-[#F8FAFC] border border-slate-300 rounded-md focus:bg-white focus:border-[#D49B2A] focus:outline-none disabled:opacity-60"
                  >
                    {CRM_STAGES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="c360-staff" className="block font-medium text-[#0F1E36] mb-1">
                    Assigned Counsellor
                  </label>
                  <select
                    id="c360-staff"
                    disabled={!hasPermission(permissions, ['crm.assign_staff', 'students.edit_profile'])}
                    value={assignedTo}
                    onChange={(e) => setAssignedTo(e.target.value)}
                    className="w-full h-10 px-3 bg-[#F8FAFC] border border-slate-300 rounded-md focus:bg-white focus:border-[#D49B2A] focus:outline-none disabled:opacity-60"
                  >
                    <option value="">Unassigned</option>
                    {employees.map((emp) => (
                      <option key={emp.employee_id} value={emp.email}>
                        {emp.full_name} ({emp.role})
                      </option>
                    ))}
                  </select>
                </div>

                {mode === 'lead' && (
                  <div>
                    <label htmlFor="c360-follow" className="block font-medium text-[#0F1E36] mb-1">
                      Next Follow-Up Date
                    </label>
                    <input
                      id="c360-follow"
                      type="date"
                      disabled={!canEditProfile}
                      value={followupDate}
                      onChange={(e) => setFollowupDate(e.target.value)}
                      className="w-full h-10 px-3 font-mono bg-[#F8FAFC] border border-slate-300 rounded-md focus:bg-white focus:border-[#D49B2A] focus:outline-none disabled:opacity-60"
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="c360-fee" className="block font-medium text-[#0F1E36] mb-1">
                    Agreed Consultancy Contract Fee (BDT)
                  </label>
                  <input
                    id="c360-fee"
                    type="number"
                    min={0}
                    disabled={!canEditProfile}
                    value={contractFee}
                    onChange={(e) => setContractFee(e.target.value)}
                    className="w-full h-10 px-3 font-mono tabular-nums bg-[#F8FAFC] border border-slate-300 rounded-md focus:bg-white focus:border-[#D49B2A] focus:outline-none disabled:opacity-60"
                  />
                </div>
              </div>

              {/* Partner Linkages */}
              <div className="pt-4 border-t border-slate-200 space-y-3">
                <h3 className="text-xs font-semibold text-[#0F1E36]">
                  Partner &amp; Institutional Linkages
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="c360-b2b" className="block font-medium text-slate-600 mb-1">
                      B2B Agent Partner
                    </label>
                    <select
                      id="c360-b2b"
                      disabled={!canEditProfile}
                      value={b2bPartnerId}
                      onChange={(e) => setB2bPartnerId(e.target.value)}
                      className="w-full h-9 px-2.5 bg-[#F8FAFC] border border-slate-300 rounded-md focus:bg-white focus:border-[#D49B2A] focus:outline-none"
                    >
                      <option value="">Direct Client (No B2B)</option>
                      {b2bPartners.map((p) => (
                        <option key={p.partner_id} value={p.partner_id}>
                          {p.organization_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {student && (
                    <>
                      <div>
                        <label htmlFor="c360-srv" className="block font-medium text-slate-600 mb-1">
                          Service Partner
                        </label>
                        <select
                          id="c360-srv"
                          disabled={!canEditProfile}
                          value={servicePartnerId}
                          onChange={(e) => setServicePartnerId(e.target.value)}
                          className="w-full h-9 px-2.5 bg-[#F8FAFC] border border-slate-300 rounded-md focus:bg-white focus:border-[#D49B2A] focus:outline-none"
                        >
                          <option value="">None</option>
                          {servicePartners.map((p) => (
                            <option key={p.partner_id} value={p.partner_id}>
                              {p.organization_name}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label htmlFor="c360-uni" className="block font-medium text-slate-600 mb-1">
                          University Partner
                        </label>
                        <select
                          id="c360-uni"
                          disabled={!canEditProfile}
                          value={uniPartnerId}
                          onChange={(e) => setUniPartnerId(e.target.value)}
                          className="w-full h-9 px-2.5 bg-[#F8FAFC] border border-slate-300 rounded-md focus:bg-white focus:border-[#D49B2A] focus:outline-none"
                        >
                          <option value="">None</option>
                          {uniPartners.map((p) => (
                            <option key={p.partner_id} value={p.partner_id}>
                              {p.organization_name}
                            </option>
                          ))}
                        </select>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {student && (
                <div className="pt-4 border-t border-slate-200">
                  <label htmlFor="c360-pubnote" className="block font-medium text-[#0F1E36] mb-1">
                    Public Client Tracker Status Message (Visible at /track)
                  </label>
                  <textarea
                    id="c360-pubnote"
                    rows={2}
                    disabled={!canEditProfile}
                    value={publicNote}
                    onChange={(e) => setPublicNote(e.target.value)}
                    className="w-full p-3 bg-[#F8FAFC] border border-slate-300 rounded-md focus:bg-white focus:border-[#D49B2A] focus:outline-none disabled:opacity-60"
                  />
                </div>
              )}

              {canEditProfile && (
                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    className="px-5 py-2.5 text-xs font-semibold text-[#091324] bg-[#D49B2A] hover:bg-[#BC8720] rounded-md transition-colors cursor-pointer"
                  >
                    Save 360° Profile Changes
                  </button>
                </div>
              )}
            </form>
          )}

          {section === 'finance' && (
            <div className="space-y-5">
              <div className="grid grid-cols-3 gap-4">
                <div className="p-4 border border-slate-200 rounded-lg bg-[#F8FAFC]">
                  <p className="text-[11px] text-slate-500">Contract Fee</p>
                  <p className="font-mono tabular-nums text-lg font-semibold text-[#0F1E36] mt-1">
                    ৳ {balance.contractFeeBdt.toLocaleString('en-US')}
                  </p>
                </div>
                <div className="p-4 border border-slate-200 rounded-lg bg-[#F8FAFC]">
                  <p className="text-[11px] text-slate-500">Verified Paid</p>
                  <p className="font-mono tabular-nums text-lg font-semibold text-[#16A34A] mt-1">
                    ৳ {balance.paidBdt.toLocaleString('en-US')}
                  </p>
                </div>
                <div className="p-4 border border-slate-200 rounded-lg bg-[#F8FAFC]">
                  <p className="text-[11px] text-slate-500">Remaining Due</p>
                  <p className="font-mono tabular-nums text-lg font-semibold text-[#9A6D14] mt-1">
                    ৳ {balance.dueBdt.toLocaleString('en-US')}
                  </p>
                </div>
              </div>

              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <div className="px-4 py-2.5 bg-[#F8FAFC] border-b border-slate-200 text-xs font-semibold text-[#0F1E36] flex items-center gap-2">
                  <CreditCard className="w-3.5 h-3.5 text-[#9A6D14]" aria-hidden="true" />
                  Cash-Free Payment History ({clientPayments.length})
                </div>
                {clientPayments.length === 0 ? (
                  <p className="p-6 text-xs text-slate-500 text-center">
                    No verified bKash or Bank Transfer payments recorded for this client yet.
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 text-xs">
                    {clientPayments.map((p) => (
                      <div key={p.receipt_no} className="px-4 py-3 flex items-center justify-between gap-3">
                        <div>
                          <p className="font-semibold text-[#0F1E36]">{p.purpose}</p>
                          <p className="font-mono text-[11px] text-slate-500">
                            {p.receipt_no} · {p.payment_date} · {p.payment_method} ({p.transaction_id})
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-mono tabular-nums font-semibold text-[#0F1E36]">
                            ৳ {p.amount_bdt.toLocaleString('en-US')}
                          </span>
                          {canPrintReceipt && (
                            <button
                              type="button"
                              onClick={() => onOpenReceipt(p)}
                              className="text-[#9A6D14] hover:underline font-semibold cursor-pointer"
                            >
                              Receipt
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {section === 'docs' && (
            <div className="space-y-6 text-xs">
              {!student ? (
                <div className="p-6 border border-slate-200 rounded-lg text-center space-y-3 bg-[#F8FAFC]">
                  <p className="text-slate-600">
                    Convert this lead to an active Student File to unlock the Document Checklist and
                    Google Drive Vault.
                  </p>
                  {canConvert && (
                    <button
                      type="button"
                      onClick={handleConvertToStudent}
                      className="px-4 py-2 text-xs font-medium text-white bg-[#16A34A] hover:bg-[#15803D] rounded-md cursor-pointer"
                    >
                      Convert to Student File Now
                    </button>
                  )}
                </div>
              ) : (
                <>
                  {/* Document Checklist */}
                  <div className="border border-slate-200 rounded-lg overflow-hidden">
                    <div className="px-4 py-2.5 bg-[#F8FAFC] border-b border-slate-200 flex items-center justify-between">
                      <span className="font-semibold text-[#0F1E36] flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#16A34A]" aria-hidden="true" />
                        Document Verification Checklist
                      </span>
                      <span className="text-[11px] text-slate-500">Click status to cycle</span>
                    </div>
                    <div className="divide-y divide-slate-100">
                      {(student.checklist || []).map((item) => (
                        <div
                          key={item.item_id}
                          className="px-4 py-2.5 flex items-center justify-between gap-2"
                        >
                          <span className="text-[#0F1E36]">{item.label}</span>
                          <button
                            type="button"
                            disabled={!canEditChecklist}
                            onClick={() => cycleChecklistStatus(item.item_id)}
                            className={`px-2.5 py-1 text-[11px] font-medium rounded border cursor-pointer disabled:opacity-60 ${
                              item.status === 'Verified'
                                ? 'border-[#16A34A]/40 text-[#16A34A] bg-green-50'
                                : item.status === 'Submitted'
                                ? 'border-[#D49B2A] text-[#9A6D14] bg-[#F3E5C2]/40'
                                : 'border-slate-300 text-slate-600 bg-white'
                            }`}
                          >
                            {item.status}
                          </button>
                        </div>
                      ))}
                    </div>
                    {canEditChecklist && (
                      <form
                        onSubmit={addChecklistItem}
                        className="p-3 bg-[#F8FAFC] border-t border-slate-200 flex gap-2"
                      >
                        <input
                          value={newCheckItem}
                          onChange={(e) => setNewCheckItem(e.target.value)}
                          placeholder="Add checklist requirement (e.g., Police Clearance)..."
                          className="flex-1 h-9 px-3 bg-white border border-slate-300 rounded-md focus:border-[#D49B2A] focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1 px-3 h-9 font-semibold text-[#F3E5C2] bg-[#0F1E36] hover:bg-[#193052] rounded-md cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                          Add
                        </button>
                      </form>
                    )}
                  </div>

                  {/* Google Drive Document Vault */}
                  <div className="border border-slate-200 rounded-lg overflow-hidden">
                    <div className="px-4 py-2.5 bg-[#F8FAFC] border-b border-slate-200 flex items-center justify-between">
                      <span className="font-semibold text-[#0F1E36] flex items-center gap-1.5">
                        <FolderOpen className="w-3.5 h-3.5 text-[#9A6D14]" aria-hidden="true" />
                        Google Drive Document Vault
                      </span>
                      {canViewDocs && driveFolderHref && (
                        <a
                          href={driveFolderHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-[#9A6D14] hover:underline"
                        >
                          Open Drive Folder
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      )}
                    </div>

                    {!canViewDocs ? (
                      <p className="p-5 text-slate-500 text-center">
                        Document viewing is restricted (`students.docs_view` permission required).
                      </p>
                    ) : (
                      <div className="divide-y divide-slate-100">
                        {student.documents.length === 0 ? (
                          <p className="p-5 text-slate-500 text-center">
                            No documents uploaded for this file yet.
                          </p>
                        ) : (
                          student.documents.map((doc) => {
                            const href = sanitizeExternalUrl(doc.url);
                            return (
                              <div
                                key={doc.doc_id}
                                className="px-4 py-3 flex items-center justify-between gap-3"
                              >
                                <div className="min-w-0">
                                  <p className="font-medium text-[#0F1E36] flex items-center gap-1.5 truncate">
                                    <FileText className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
                                    {doc.title}
                                  </p>
                                  <p className="text-[11px] text-slate-500">
                                    {doc.file_name} · Uploaded by {doc.uploaded_by} ({doc.uploaded_at})
                                  </p>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  {href && (
                                    <a
                                      href={href}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="text-[#9A6D14] hover:underline font-semibold"
                                    >
                                      View
                                    </a>
                                  )}
                                  {canEditDeleteDocs && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => setEditingDoc(doc)}
                                        aria-label={`Edit document ${doc.title}`}
                                        className="p-1 text-slate-500 hover:text-[#0F1E36] cursor-pointer"
                                      >
                                        <Pencil className="w-3.5 h-3.5" />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteDoc(doc.doc_id)}
                                        aria-label={`Remove document ${doc.title}`}
                                        className="p-1 text-slate-500 hover:text-red-700 cursor-pointer"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                      </button>
                                    </>
                                  )}
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    )}

                    {editingDoc && canEditDeleteDocs && (
                      <form
                        onSubmit={handleSaveDocEdit}
                        className="p-4 bg-[#F3E5C2]/25 border-t border-[#F3E5C2] space-y-2.5"
                      >
                        <p className="font-semibold text-[#0F1E36]">Edit Document Details</p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            value={editingDoc.title}
                            onChange={(e) =>
                              setEditingDoc({ ...editingDoc, title: e.target.value })
                            }
                            placeholder="Document title"
                            className="h-9 px-3 bg-white border border-slate-300 rounded-md focus:border-[#D49B2A] focus:outline-none"
                          />
                          <input
                            value={editingDoc.url}
                            onChange={(e) => setEditingDoc({ ...editingDoc, url: e.target.value })}
                            placeholder="Google Drive URL"
                            className="h-9 px-3 bg-white border border-slate-300 rounded-md focus:border-[#D49B2A] focus:outline-none"
                          />
                        </div>
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingDoc(null)}
                            className="px-3 py-1.5 border border-slate-300 bg-white rounded cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="px-3 py-1.5 font-semibold bg-[#D49B2A] hover:bg-[#BC8720] text-[#091324] rounded cursor-pointer"
                          >
                            Update Document
                          </button>
                        </div>
                      </form>
                    )}

                    {canUploadDocs && (
                      <form
                        onSubmit={handleUploadDoc}
                        className="p-4 bg-[#F8FAFC] border-t border-slate-200 space-y-3"
                      >
                        <p className="font-semibold text-[#0F1E36] flex items-center gap-1.5">
                          <Upload className="w-3.5 h-3.5 text-[#9A6D14]" aria-hidden="true" />
                          Attach / Upload Document to Drive Vault
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <input
                            required
                            value={docTitle}
                            onChange={(e) => setDocTitle(e.target.value)}
                            placeholder="Document Title (e.g., IELTS TRF)"
                            className="h-9 px-3 bg-white border border-slate-300 rounded-md focus:border-[#D49B2A] focus:outline-none"
                          />
                          <input
                            value={docUrl}
                            onChange={(e) => setDocUrl(e.target.value)}
                            placeholder="Drive URL (optional if uploading file)"
                            className="h-9 px-3 bg-white border border-slate-300 rounded-md focus:border-[#D49B2A] focus:outline-none"
                          />
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <input
                            type="file"
                            aria-label="Upload file to Google Drive"
                            onChange={(e) => handleFileInput(e.target.files?.[0])}
                            className="text-[11px] text-slate-600"
                          />
                          <button
                            type="submit"
                            className="px-4 py-1.5 font-semibold text-[#F3E5C2] bg-[#0F1E36] hover:bg-[#193052] rounded-md cursor-pointer"
                          >
                            Upload &amp; Attach
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                </>
              )}
            </div>
          )}

          {section === 'notes' && (
            <div className="space-y-4 text-xs">
              {canAddNotes && (
                <form onSubmit={handleAddNote} className="space-y-2.5">
                  <label htmlFor="c360-newnote" className="block font-semibold text-[#0F1E36]">
                    Add Timestamped Counsellor Call / Follow-Up Note
                  </label>
                  <textarea
                    id="c360-newnote"
                    rows={3}
                    value={noteInput}
                    onChange={(e) => setNoteInput(e.target.value)}
                    placeholder="Record call outcome, missing docs, university reply, or visa appointment date..."
                    className="w-full p-3 bg-[#F8FAFC] border border-slate-300 rounded-md focus:bg-white focus:outline-none focus:border-[#D49B2A]"
                  />
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-4 py-2 font-semibold text-[#091324] bg-[#D49B2A] hover:bg-[#BC8720] rounded-md transition-colors cursor-pointer"
                    >
                      <MessageSquarePlus className="w-3.5 h-3.5" aria-hidden="true" />
                      Save Note to Timeline
                    </button>
                  </div>
                </form>
              )}

              <div className="border border-slate-200 rounded-lg divide-y divide-slate-100">
                {notesLog.length === 0 ? (
                  <p className="p-6 text-center text-slate-500">
                    No timestamped follow-up notes yet.
                  </p>
                ) : (
                  notesLog.map((n) => (
                    <div key={n.note_id} className="p-4 space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-slate-500">
                        <span className="font-semibold text-[#0F1E36]">{n.author}</span>
                        <span className="font-mono">
                          {new Date(n.created_at).toLocaleString()}
                        </span>
                      </div>
                      <p className="text-slate-700 leading-relaxed">{n.text}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
