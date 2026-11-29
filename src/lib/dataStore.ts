import {
  DEFAULT_SETTINGS,
  SEED_ATTENDANCE,
  SEED_AUTOMATION_LOGS,
  SEED_BLOGS,
  SEED_COUNTRIES,
  SEED_EMPLOYEES,
  SEED_LEADS,
  SEED_MARKETING,
  SEED_NOTICES,
  SEED_PAYMENTS,
  SEED_STUDENTS,
  SEED_SUCCESS_STORIES,
} from './seedData';
import { isAllowedPaymentMethod, isSafeWebhookUrl, maskApplicantName, normalizeDigits } from './security';
import type {
  AttendanceLog,
  AutomationLog,
  BlogPost,
  CountryProgram,
  CrmStage,
  Employee,
  Lead,
  MarketingPost,
  NoticeItem,
  PaymentRecord,
  PublicTrackingResult,
  SiteSettings,
  StudentDocument,
  StudentFile,
  SuccessStory,
} from './types';

interface MemoryDatabase {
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
  successStories: SuccessStory[];
  automationLogs: AutomationLog[];
}

const globalForDb = globalThis as unknown as { __gvcDb?: MemoryDatabase };

function getMemoryDb(): MemoryDatabase {
  if (!globalForDb.__gvcDb) {
    globalForDb.__gvcDb = {
      settings: structuredClone(DEFAULT_SETTINGS),
      countries: structuredClone(SEED_COUNTRIES),
      leads: structuredClone(SEED_LEADS),
      students: structuredClone(SEED_STUDENTS),
      payments: structuredClone(SEED_PAYMENTS),
      notices: structuredClone(SEED_NOTICES),
      blogs: structuredClone(SEED_BLOGS),
      employees: structuredClone(SEED_EMPLOYEES),
      attendance: structuredClone(SEED_ATTENDANCE),
      marketing: structuredClone(SEED_MARKETING),
      successStories: structuredClone(SEED_SUCCESS_STORIES),
      automationLogs: structuredClone(SEED_AUTOMATION_LOGS),
    };
  }
  return globalForDb.__gvcDb;
}

export function isAppsScriptConnected(): boolean {
  return Boolean(process.env.APPS_SCRIPT_URL && process.env.APPS_SCRIPT_SECRET);
}

async function callAppsScriptGet<T>(resource: string, extraParams?: Record<string, string>): Promise<T | null> {
  if (!isAppsScriptConnected()) return null;
  const baseUrl = process.env.APPS_SCRIPT_URL!;
  const secret = process.env.APPS_SCRIPT_SECRET!;
  const url = new URL(baseUrl);
  url.searchParams.set('resource', resource);
  url.searchParams.set('secret', secret);
  if (extraParams) {
    Object.entries(extraParams).forEach(([k, v]) => url.searchParams.set(k, v));
  }

  try {
    const res = await fetch(url.toString(), {
      method: 'GET',
      next: { revalidate: 60, tags: ['cms-data', resource] },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { ok: boolean; data?: T };
    return json.ok ? (json.data ?? null) : null;
  } catch {
    return null;
  }
}

async function callAppsScriptPost<T>(action: string, data: unknown): Promise<T | null> {
  if (!isAppsScriptConnected()) return null;
  try {
    const res = await fetch(process.env.APPS_SCRIPT_URL!, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        secret: process.env.APPS_SCRIPT_SECRET!,
        action,
        data,
      }),
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const json = (await res.json()) as { ok: boolean; data?: T; error?: string };
    if (!json.ok) {
      throw new Error(json.error || 'Apps Script request failed');
    }
    return json.data ?? null;
  } catch (err) {
    console.error('[AppsScript POST error]', action, err);
    return null;
  }
}

function parseSettingsRows(rows: Array<Record<string, string>>): SiteSettings {
  const merged: SiteSettings = { ...DEFAULT_SETTINGS };
  const record = merged as unknown as Record<string, string>;
  for (const row of rows) {
    const key = String(row.key || '').trim();
    if (!key) continue;
    if (key in record && row.value !== undefined && row.value !== '') {
      record[key] = String(row.value);
    }
    const bnKey = `${key}_bn`;
    if (bnKey in record && row.value_bn !== undefined && row.value_bn !== '') {
      record[bnKey] = String(row.value_bn);
    }
  }
  return merged;
}

function parseJsonSafe<T>(val: unknown, fallback: T): T {
  if (Array.isArray(val) || (typeof val === 'object' && val !== null)) return val as T;
  if (typeof val !== 'string' || !val.trim()) return fallback;
  try {
    return JSON.parse(val) as T;
  } catch {
    return fallback;
  }
}

export async function dispatchAutomationEvent(
  event: AutomationLog['event'],
  recipient: string,
  summary: string,
  payload: Record<string, unknown>
): Promise<AutomationLog> {
  const db = getMemoryDb();
  const webhookUrl = process.env.AUTOMATION_WEBHOOK_URL?.trim();
  let channel = 'Internal Log + Apps Script Email';

  if (webhookUrl && isSafeWebhookUrl(webhookUrl)) {
    try {
      await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(process.env.AUTOMATION_WEBHOOK_SECRET
            ? { 'x-webhook-secret': process.env.AUTOMATION_WEBHOOK_SECRET }
            : {}),
        },
        body: JSON.stringify({
          event,
          timestamp: new Date().toISOString(),
          recipient,
          summary,
          data: payload,
        }),
        cache: 'no-store',
      });
      channel = 'Webhook Dispatched + Email Ready';
    } catch {
      channel = 'Webhook Failed (Fallback Logged)';
    }
  }

  const log: AutomationLog = {
    id: `AUTO-${Date.now().toString().slice(-5)}`,
    event,
    channel,
    recipient,
    summary,
    created_at: new Date().toISOString(),
  };
  db.automationLogs.unshift(log);
  return log;
}

export async function getPublicBundle(): Promise<{
  settings: SiteSettings;
  countries: CountryProgram[];
  notices: NoticeItem[];
  blogs: BlogPost[];
  successStories: SuccessStory[];
  connected: boolean;
}> {
  const db = getMemoryDb();

  if (isAppsScriptConnected()) {
    const remote = await callAppsScriptGet<{
      settings?: Array<Record<string, string>>;
      countries?: Array<Record<string, unknown>>;
      notices?: Array<Record<string, unknown>>;
      blogs?: Array<Record<string, unknown>>;
    }>('public_bundle');

    if (remote) {
      const settings =
        remote.settings && remote.settings.length > 0
          ? parseSettingsRows(remote.settings)
          : db.settings;

      const countries: CountryProgram[] =
        remote.countries && remote.countries.length > 0
          ? remote.countries.map((c) => ({
              slug: String(c.slug || ''),
              name_en: String(c.name_en || ''),
              name_bn: String(c.name_bn || c.name_en || ''),
              region: String(c.region || ''),
              visa_types: String(c.visa_types || ''),
              processing_time: String(c.processing_time || ''),
              tuition_or_fee_range: String(c.tuition_or_fee_range || ''),
              intake_months: String(c.intake_months || ''),
              short_summary_en: String(c.short_summary_en || ''),
              short_summary_bn: String(c.short_summary_bn || c.short_summary_en || ''),
              requirements: parseJsonSafe<string[]>(c.requirements_json, []),
              faqs: parseJsonSafe(c.faqs_json, []),
              cover_image_url: String(c.cover_image_url || '/images/hero-consultancy.jpg'),
              featured: String(c.featured).toLowerCase() === 'true',
              status: c.status === 'Draft' ? 'Draft' : 'Active',
              updated_at: String(c.updated_at || new Date().toISOString()),
            }))
          : db.countries;

      const notices: NoticeItem[] =
        remote.notices && remote.notices.length > 0
          ? (remote.notices as unknown as NoticeItem[])
          : db.notices;

      const blogs: BlogPost[] =
        remote.blogs && remote.blogs.length > 0
          ? (remote.blogs as unknown as BlogPost[])
          : db.blogs;

      return {
        settings,
        countries: countries.filter((c) => c.status === 'Active'),
        notices: notices.filter((n) => n.status === 'Published'),
        blogs: blogs.filter((b) => b.status === 'Published'),
        successStories: db.successStories,
        connected: true,
      };
    }
  }

  return {
    settings: db.settings,
    countries: db.countries.filter((c) => c.status === 'Active'),
    notices: db.notices.filter((n) => n.status === 'Published'),
    blogs: db.blogs.filter((b) => b.status === 'Published'),
    successStories: db.successStories,
    connected: isAppsScriptConnected(),
  };
}

export async function getAdminBundle() {
  const db = getMemoryDb();

  if (isAppsScriptConnected()) {
    const remote = await callAppsScriptGet<Record<string, unknown[]>>('admin_bundle');
    if (remote) {
      return {
        connected: true,
        settings:
          remote.settings && remote.settings.length > 0
            ? parseSettingsRows(remote.settings as Array<Record<string, string>>)
            : db.settings,
        countries:
          remote.countries && remote.countries.length > 0
            ? (remote.countries as Array<Record<string, unknown>>).map((c) => ({
                slug: String(c.slug || ''),
                name_en: String(c.name_en || ''),
                name_bn: String(c.name_bn || c.name_en || ''),
                region: String(c.region || ''),
                visa_types: String(c.visa_types || ''),
                processing_time: String(c.processing_time || ''),
                tuition_or_fee_range: String(c.tuition_or_fee_range || ''),
                intake_months: String(c.intake_months || ''),
                short_summary_en: String(c.short_summary_en || ''),
                short_summary_bn: String(c.short_summary_bn || ''),
                requirements: parseJsonSafe<string[]>(c.requirements_json, []),
                faqs: parseJsonSafe(c.faqs_json, []),
                cover_image_url: String(c.cover_image_url || '/images/hero-consultancy.jpg'),
                featured: String(c.featured).toLowerCase() === 'true',
                status: c.status === 'Draft' ? 'Draft' : 'Active',
                updated_at: String(c.updated_at || new Date().toISOString()),
              }))
            : db.countries,
        leads: (remote.leads as Lead[])?.length ? (remote.leads as Lead[]) : db.leads,
        students: (remote.students as Array<Record<string, unknown>>)?.length
          ? (remote.students as Array<Record<string, unknown>>).map((s) => ({
              ...(s as unknown as StudentFile),
              documents: parseJsonSafe<StudentDocument[]>(s.documents_json, []),
            }))
          : db.students,
        payments: (remote.payments as PaymentRecord[])?.length
          ? (remote.payments as PaymentRecord[])
          : db.payments,
        notices: (remote.notices as NoticeItem[])?.length ? (remote.notices as NoticeItem[]) : db.notices,
        blogs: (remote.blogs as BlogPost[])?.length ? (remote.blogs as BlogPost[]) : db.blogs,
        employees: (remote.employees as Array<Record<string, unknown>>)?.length
          ? (remote.employees as Array<Record<string, unknown>>).map((e) => ({
              ...(e as unknown as Employee),
              assigned_tasks: parseJsonSafe(e.assigned_tasks_json, []),
            }))
          : db.employees,
        attendance: (remote.attendance as AttendanceLog[])?.length
          ? (remote.attendance as AttendanceLog[])
          : db.attendance,
        marketing: (remote.marketing as MarketingPost[])?.length
          ? (remote.marketing as MarketingPost[])
          : db.marketing,
        automationLogs: db.automationLogs,
      };
    }
  }

  return {
    connected: false,
    ...db,
  };
}

export async function trackApplicationByQuery(rawQuery: string): Promise<PublicTrackingResult | null> {
  const cleaned = rawQuery.trim();
  if (!cleaned) return null;
  const lower = cleaned.toLowerCase();
  const digits = normalizeDigits(cleaned);

  const db = getMemoryDb();

  if (isAppsScriptConnected()) {
    const remote = await callAppsScriptGet<Record<string, string>>('track', { query: cleaned });
    if (remote) {
      return {
        reference_id: remote.student_id || remote.lead_id || 'FILE',
        applicant_masked: maskApplicantName(remote.full_name || 'Applicant'),
        target_country: remote.target_country || '',
        visa_type: remote.visa_type || remote.visa_category || '',
        institution_or_track: remote.university_or_employer || remote.visa_category || 'Counselling File',
        current_stage: (remote.current_stage || remote.stage || 'New Lead') as CrmStage,
        status_note_public:
          remote.status_note_public || 'Your file is actively being processed by your assigned counsellor.',
        updated_at: remote.updated_at || new Date().toISOString(),
      };
    }
  }

  const matchedStudent = db.students.find((s) => {
    const passportMatch = s.passport_no && s.passport_no.trim().toLowerCase() === lower;
    const phoneMatch = digits.length >= 6 && normalizeDigits(s.phone).endsWith(digits);
    const idMatch = s.student_id.toLowerCase() === lower;
    return passportMatch || phoneMatch || idMatch;
  });

  if (matchedStudent) {
    return {
      reference_id: matchedStudent.student_id,
      applicant_masked: maskApplicantName(matchedStudent.full_name),
      target_country: matchedStudent.target_country,
      visa_type: matchedStudent.visa_type,
      institution_or_track: matchedStudent.university_or_employer,
      current_stage: matchedStudent.current_stage,
      status_note_public: matchedStudent.status_note_public,
      updated_at: matchedStudent.updated_at,
    };
  }

  const matchedLead = db.leads.find((l) => {
    const passportMatch = l.passport_no && l.passport_no.trim().toLowerCase() === lower;
    const phoneMatch = digits.length >= 6 && normalizeDigits(l.phone).endsWith(digits);
    const idMatch = l.lead_id.toLowerCase() === lower;
    return passportMatch || phoneMatch || idMatch;
  });

  if (matchedLead) {
    return {
      reference_id: matchedLead.lead_id,
      applicant_masked: maskApplicantName(matchedLead.full_name),
      target_country: matchedLead.target_country,
      visa_type: matchedLead.visa_category,
      institution_or_track: matchedLead.visa_category,
      current_stage: matchedLead.stage,
      status_note_public: `Your assessment dossier is currently in the "${matchedLead.stage}" stage with our ${matchedLead.target_country} desk.`,
      updated_at: matchedLead.updated_at,
    };
  }

  return null;
}

export async function createLeadRecord(input: {
  full_name: string;
  phone: string;
  email: string;
  passport_no?: string;
  target_country: string;
  visa_category: string;
  education_or_profile: string;
  source?: string;
  notes?: string;
}): Promise<Lead> {
  const db = getMemoryDb();
  const now = new Date().toISOString();
  const newLead: Lead = {
    lead_id: `LD-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
    created_at: now,
    full_name: input.full_name.trim(),
    phone: input.phone.trim(),
    email: input.email.trim(),
    passport_no: (input.passport_no || '').trim().toUpperCase(),
    target_country: input.target_country.trim(),
    visa_category: input.visa_category.trim(),
    education_or_profile: input.education_or_profile.trim(),
    source: input.source || 'Website Assessment',
    stage: 'New Lead',
    assigned_to: db.employees[0]?.email || 'Unassigned',
    next_followup_date: now.slice(0, 10),
    notes: (input.notes || '').trim(),
    updated_at: now,
  };

  db.leads.unshift(newLead);
  await callAppsScriptPost('create_lead', newLead);
  await dispatchAutomationEvent(
    'lead.created',
    db.settings.email,
    `New lead ${newLead.lead_id} (${newLead.full_name}) for ${newLead.target_country} — ${newLead.visa_category}.`,
    newLead as unknown as Record<string, unknown>
  );
  return newLead;
}

export async function updateLeadRecord(updated: Partial<Lead> & { lead_id: string }): Promise<Lead | null> {
  const db = getMemoryDb();
  const idx = db.leads.findIndex((l) => l.lead_id === updated.lead_id);
  if (idx === -1) return null;

  const prevStage = db.leads[idx].stage;
  const nextLead: Lead = {
    ...db.leads[idx],
    ...updated,
    updated_at: new Date().toISOString(),
  };
  db.leads[idx] = nextLead;

  // Keep linked student stage synchronized
  const linkedStudent = db.students.find((s) => s.lead_id === nextLead.lead_id);
  if (linkedStudent && updated.stage) {
    linkedStudent.current_stage = updated.stage;
    linkedStudent.updated_at = nextLead.updated_at;
  }

  await callAppsScriptPost('upsert_lead', nextLead);

  if (nextLead.stage === 'Visa Approved' && prevStage !== 'Visa Approved') {
    await dispatchAutomationEvent(
      'visa.approved',
      nextLead.email || nextLead.phone,
      `Congratulations notification triggered for ${nextLead.full_name} (${nextLead.target_country}) — Visa Approved.`,
      nextLead as unknown as Record<string, unknown>
    );
  }
  return nextLead;
}

export async function upsertStudentRecord(
  input: Partial<StudentFile> & { full_name: string; phone: string; target_country: string }
): Promise<StudentFile> {
  const db = getMemoryDb();
  const now = new Date().toISOString();
  const existingIdx = input.student_id
    ? db.students.findIndex((s) => s.student_id === input.student_id)
    : -1;

  const prevStage = existingIdx >= 0 ? db.students[existingIdx].current_stage : null;

  const record: StudentFile =
    existingIdx >= 0
      ? {
          ...db.students[existingIdx],
          ...input,
          updated_at: now,
        }
      : {
          student_id: `STD-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
          lead_id: input.lead_id || '',
          full_name: input.full_name.trim(),
          phone: input.phone.trim(),
          email: (input.email || '').trim(),
          passport_no: (input.passport_no || '').trim().toUpperCase(),
          target_country: input.target_country.trim(),
          university_or_employer: input.university_or_employer || 'Pending Allocation',
          visa_type: input.visa_type || 'Student / Work Visa',
          current_stage: input.current_stage || 'Documents Collected',
          status_note_public:
            input.status_note_public ||
            'Your student dossier has been registered and is undergoing document audit.',
          drive_folder_id: input.drive_folder_id || `folder-${Date.now()}`,
          drive_folder_url: input.drive_folder_url || 'https://drive.google.com',
          documents: input.documents || [],
          counselor_email: input.counselor_email || db.employees[0]?.email || '',
          created_at: now,
          updated_at: now,
        };

  if (existingIdx >= 0) {
    db.students[existingIdx] = record;
  } else {
    db.students.unshift(record);
  }

  await callAppsScriptPost('upsert_student', {
    ...record,
    documents_json: JSON.stringify(record.documents),
  });

  if (record.current_stage === 'Visa Approved' && prevStage !== 'Visa Approved') {
    await dispatchAutomationEvent(
      'visa.approved',
      record.email || record.phone,
      `Congratulations message triggered for ${record.full_name} (${record.student_id}) — Visa Approved.`,
      record as unknown as Record<string, unknown>
    );
  }

  return record;
}

export async function attachStudentDocument(
  studentId: string,
  doc: Omit<StudentDocument, 'doc_id' | 'uploaded_at'>,
  base64Content?: string,
  mimeType?: string
): Promise<StudentFile | null> {
  const db = getMemoryDb();
  const student = db.students.find((s) => s.student_id === studentId);
  if (!student) return null;

  let finalUrl = doc.url || 'https://drive.google.com';

  if (base64Content && isAppsScriptConnected()) {
    const uploaded = await callAppsScriptPost<{ url: string }>('upload_file', {
      bucket: 'students',
      subfolder: studentId,
      fileName: doc.file_name,
      mimeType: mimeType || 'application/pdf',
      base64Content,
    });
    if (uploaded?.url) {
      finalUrl = uploaded.url;
    }
  }

  const entry: StudentDocument = {
    doc_id: `DOC-${Date.now().toString().slice(-5)}`,
    title: doc.title,
    file_name: doc.file_name,
    url: finalUrl,
    uploaded_at: new Date().toISOString().slice(0, 10),
    uploaded_by: doc.uploaded_by,
  };

  student.documents = [entry, ...student.documents];
  student.updated_at = new Date().toISOString();

  await callAppsScriptPost('upsert_student', {
    ...student,
    documents_json: JSON.stringify(student.documents),
  });

  return student;
}

export async function createPaymentRecord(input: {
  student_id: string;
  student_name: string;
  phone: string;
  purpose: string;
  amount_bdt: number;
  payment_method: unknown;
  transaction_id: string;
  sender_account_or_bank: string;
  slip_drive_url?: string;
  verified_by: string;
  notes?: string;
}): Promise<PaymentRecord> {
  if (!isAllowedPaymentMethod(input.payment_method)) {
    throw new Error('Cash payments are strictly disabled. Only bKash or Bank Transfer is allowed.');
  }
  if (!input.transaction_id || input.transaction_id.trim().length < 4) {
    throw new Error('A verified bKash TrxID or Bank Reference Number is required.');
  }
  if (!Number.isFinite(input.amount_bdt) || input.amount_bdt <= 0) {
    throw new Error('Payment amount must be greater than zero.');
  }

  const db = getMemoryDb();
  const now = new Date().toISOString();
  const record: PaymentRecord = {
    receipt_no: `REC-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
    payment_date: now.slice(0, 10),
    student_id: input.student_id.trim(),
    student_name: input.student_name.trim(),
    phone: input.phone.trim(),
    purpose: input.purpose.trim(),
    amount_bdt: Math.round(input.amount_bdt),
    payment_method: input.payment_method,
    transaction_id: input.transaction_id.trim().toUpperCase(),
    sender_account_or_bank: input.sender_account_or_bank.trim(),
    slip_drive_url: (input.slip_drive_url || '').trim(),
    verified_by: input.verified_by,
    status: 'Verified',
    notes: (input.notes || '').trim(),
    created_at: now,
  };

  db.payments.unshift(record);
  await callAppsScriptPost('create_payment', record);
  return record;
}

export async function saveSiteSettings(partial: Partial<SiteSettings>): Promise<SiteSettings> {
  const db = getMemoryDb();
  db.settings = { ...db.settings, ...partial };

  const baseKeys = [
    'company_name',
    'tagline',
    'logo_url',
    'phone',
    'whatsapp_number',
    'email',
    'address',
    'office_hours',
    'facebook_url',
    'youtube_url',
    'linkedin_url',
    'hero_title',
    'hero_subtitle',
    'whatsapp_menu_intro',
    'footer_disclaimer',
  ];
  const record = db.settings as unknown as Record<string, string>;
  const rows = baseKeys.map((key) => ({
    key,
    value: record[key] ?? '',
    value_bn: record[`${key}_bn`] ?? record[key] ?? '',
    category: 'general',
  }));

  await callAppsScriptPost('save_settings', rows);
  return db.settings;
}

export async function upsertCountryProgram(country: CountryProgram): Promise<CountryProgram> {
  const db = getMemoryDb();
  const normalized: CountryProgram = {
    ...country,
    slug: country.slug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-'),
    updated_at: new Date().toISOString(),
  };
  const idx = db.countries.findIndex((c) => c.slug === normalized.slug);
  if (idx >= 0) {
    db.countries[idx] = normalized;
  } else {
    db.countries.push(normalized);
  }
  await callAppsScriptPost('upsert_country', {
    ...normalized,
    requirements_json: JSON.stringify(normalized.requirements),
    faqs_json: JSON.stringify(normalized.faqs),
  });
  return normalized;
}

export async function upsertNoticeItem(notice: NoticeItem): Promise<NoticeItem> {
  const db = getMemoryDb();
  const entry: NoticeItem = {
    ...notice,
    notice_id: notice.notice_id || `NTC-${new Date().getFullYear()}-${Math.floor(10 + Math.random() * 90)}`,
    publish_date: notice.publish_date || new Date().toISOString().slice(0, 10),
  };
  const idx = db.notices.findIndex((n) => n.notice_id === entry.notice_id);
  if (idx >= 0) db.notices[idx] = entry;
  else db.notices.unshift(entry);
  await callAppsScriptPost('upsert_notice', entry);
  return entry;
}

export async function upsertBlogPost(post: BlogPost): Promise<BlogPost> {
  const db = getMemoryDb();
  const entry: BlogPost = {
    ...post,
    slug: post.slug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-'),
    published_at: post.published_at || new Date().toISOString().slice(0, 10),
  };
  const idx = db.blogs.findIndex((b) => b.slug === entry.slug);
  if (idx >= 0) db.blogs[idx] = entry;
  else db.blogs.unshift(entry);
  await callAppsScriptPost('upsert_blog', entry);
  return entry;
}

export async function upsertEmployeeRecord(emp: Employee): Promise<Employee> {
  const db = getMemoryDb();
  const entry: Employee = {
    ...emp,
    employee_id: emp.employee_id || `EMP-${Math.floor(100 + Math.random() * 900)}`,
    email: emp.email.trim().toLowerCase(),
    joined_at: emp.joined_at || new Date().toISOString().slice(0, 10),
  };
  const idx = db.employees.findIndex((e) => e.employee_id === entry.employee_id);
  if (idx >= 0) db.employees[idx] = entry;
  else db.employees.push(entry);
  await callAppsScriptPost('upsert_employee', {
    ...entry,
    assigned_tasks_json: JSON.stringify(entry.assigned_tasks),
  });
  return entry;
}

export async function recordAttendanceLog(input: {
  employee_id: string;
  employee_name: string;
  email: string;
  status: AttendanceLog['status'];
  note?: string;
}): Promise<AttendanceLog> {
  const db = getMemoryDb();
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const timeStr = now.toTimeString().slice(0, 5);
  const logId = `ATT-${today.replace(/-/g, '')}-${input.employee_id}`;
  const existingIdx = db.attendance.findIndex((a) => a.log_id === logId);

  const entry: AttendanceLog =
    existingIdx >= 0
      ? {
          ...db.attendance[existingIdx],
          check_out_time: timeStr,
          status: input.status,
          note: input.note ?? db.attendance[existingIdx].note,
        }
      : {
          log_id: logId,
          date: today,
          employee_id: input.employee_id,
          employee_name: input.employee_name,
          email: input.email,
          check_in_time: timeStr,
          check_out_time: '',
          status: input.status,
          note: input.note || 'Logged via Admin Portal',
        };

  if (existingIdx >= 0) db.attendance[existingIdx] = entry;
  else db.attendance.unshift(entry);
  await callAppsScriptPost('log_attendance', entry);
  return entry;
}

export async function runMorningAttendanceCheck(): Promise<{
  date: string;
  missingStaff: Array<{ employee_id: string; full_name: string; email: string; department: string }>;
  alertLog: AutomationLog | null;
}> {
  const db = getMemoryDb();
  const today = new Date().toISOString().slice(0, 10);
  const presentEmails = new Set(
    db.attendance.filter((a) => a.date === today).map((a) => a.email.toLowerCase())
  );
  const missingStaff = db.employees
    .filter((e) => e.status === 'Active' && !presentEmails.has(e.email.toLowerCase()))
    .map((e) => ({
      employee_id: e.employee_id,
      full_name: e.full_name,
      email: e.email,
      department: e.department,
    }));

  let alertLog: AutomationLog | null = null;
  if (missingStaff.length > 0) {
    alertLog = await dispatchAutomationEvent(
      'attendance.missing',
      db.settings.email,
      `Morning Attendance Alert (${today}): ${missingStaff.map((m) => m.full_name).join(', ')} not checked in.`,
      { date: today, missingStaff }
    );
  }

  return { date: today, missingStaff, alertLog };
}

export async function upsertMarketingPost(post: MarketingPost): Promise<MarketingPost> {
  const db = getMemoryDb();
  const entry: MarketingPost = {
    ...post,
    post_id: post.post_id || `MKT-${new Date().getFullYear()}-${Math.floor(10 + Math.random() * 90)}`,
  };
  const idx = db.marketing.findIndex((m) => m.post_id === entry.post_id);
  if (idx >= 0) db.marketing[idx] = entry;
  else db.marketing.unshift(entry);
  await callAppsScriptPost('upsert_marketing', entry);
  return entry;
}

export async function getAllEmployeesForAuth(): Promise<Employee[]> {
  const bundle = await getAdminBundle();
  return bundle.employees;
}
