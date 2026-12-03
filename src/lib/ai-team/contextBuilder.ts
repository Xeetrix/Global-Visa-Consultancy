import type {
  AiTaskRecord,
  AttendanceLog,
  CallingQueueItem,
  CountryProgram,
  Employee,
  Lead,
  PartnerLedgerEntry,
  PaymentRecord,
  StudentFile,
} from '../types';
import type { AiAgentDefinition } from './registry';

export interface OperationalDataSnapshot {
  countries: CountryProgram[];
  leads: Lead[];
  students: StudentFile[];
  payments: PaymentRecord[];
  partnerLedger: PartnerLedgerEntry[];
  employees: Employee[];
  attendance: AttendanceLog[];
  aiTasks: AiTaskRecord[];
  callingQueue: CallingQueueItem[];
}

export interface PassportExpiryAudit {
  passportNo: string;
  expiryDate: string | null;
  monthsRemaining: number | null;
  isUnderSixMonths: boolean;
  isExpired: boolean;
  summaryBn: string;
}

export function inspectPassportExpiry(
  passportNo: string,
  extraText = '',
  explicitExpiry?: string,
  referenceDate: Date = new Date()
): PassportExpiryAudit {
  const cleanPassport = (passportNo || '').trim().toUpperCase();
  let expiryRaw = (explicitExpiry || '').trim();

  if (!expiryRaw && extraText) {
    // Match ISO YYYY-MM-DD or DD/MM/YYYY or DD-MM-YYYY near expiry keywords
    const isoNearExpiry = extraText.match(
      /(?:exp(?:iry|ires)?|মেয়াদ|valid\s*(?:until|till))[^\d]{0,16}(\d{4}-\d{2}-\d{2})/i
    );
    const dmyNearExpiry = extraText.match(
      /(?:exp(?:iry|ires)?|মেয়াদ|valid\s*(?:until|till))[^\d]{0,16}(\d{1,2})[/-](\d{1,2})[/-](\d{4})/i
    );
    const ymNearExpiry = extraText.match(
      /(?:exp(?:iry|ires)?|মেয়াদ)[^\d]{0,16}(\d{2})[/-](\d{4})/i
    );

    if (isoNearExpiry?.[1]) {
      expiryRaw = isoNearExpiry[1];
    } else if (dmyNearExpiry) {
      const dd = dmyNearExpiry[1].padStart(2, '0');
      const mm = dmyNearExpiry[2].padStart(2, '0');
      const yyyy = dmyNearExpiry[3];
      expiryRaw = `${yyyy}-${mm}-${dd}`;
    } else if (ymNearExpiry) {
      const mm = ymNearExpiry[1].padStart(2, '0');
      const yyyy = ymNearExpiry[2];
      expiryRaw = `${yyyy}-${mm}-28`;
    }
  }

  if (!expiryRaw) {
    return {
      passportNo: cleanPassport || 'উল্লেখ নেই',
      expiryDate: null,
      monthsRemaining: null,
      isUnderSixMonths: false,
      isExpired: false,
      summaryBn: cleanPassport
        ? `পাসপোর্ট নম্বর: ${cleanPassport} (এক্সপায়ারি ডেট রেকর্ডে উল্লেখ নেই — ফিজিক্যাল পাসপোর্ট কপি থেকে ৬+ মাসের মেয়াদ যাচাই জরুরি)`
        : 'পাসপোর্ট নম্বর ও মেয়াদ এখনো রেকর্ডে নেই — ফাইল প্রসেসিংয়ের আগে পাসপোর্ট স্ক্যান সংগ্রহ আবশ্যক।',
    };
  }

  const parsed = new Date(expiryRaw);
  if (Number.isNaN(parsed.getTime())) {
    return {
      passportNo: cleanPassport || 'উল্লেখ নেই',
      expiryDate: expiryRaw,
      monthsRemaining: null,
      isUnderSixMonths: false,
      isExpired: false,
      summaryBn: `পাসপোর্ট নম্বর: ${cleanPassport || 'নেই'} · এক্সপায়ারি: ${expiryRaw} (তারিখ ফরম্যাট যাচাই প্রয়োজন)`,
    };
  }

  const diffDays = Math.floor((parsed.getTime() - referenceDate.getTime()) / (1000 * 60 * 60 * 24));
  const monthsRemaining = Number((diffDays / 30.4375).toFixed(1));
  const isExpired = diffDays < 0;
  const isUnderSixMonths = !isExpired && monthsRemaining < 6;

  let summaryBn = `পাসপোর্ট নম্বর: ${cleanPassport || 'নেই'} · মেয়াদ: ${expiryRaw} (বাকি ~${monthsRemaining} মাস)`;
  if (isExpired) {
    summaryBn += ' — [সতর্কতা: পাসপোর্টের মেয়াদ উত্তীর্ণ! রিনিউ ছাড়া আবেদন সম্ভব নয়]';
  } else if (isUnderSixMonths) {
    summaryBn += ' — [হাই রিস্ক: মেয়াদ ৬ মাসের কম! অ্যাম্বাসি নিয়ম অনুযায়ী আগে পাসপোর্ট রিনিউ প্রয়োজন]';
  } else {
    summaryBn += ' — মেয়াদ ৬+ মাস আছে (প্রাথমিকভাবে গ্রহণযোগ্য)।';
  }

  return {
    passportNo: cleanPassport || 'উল্লেখ নেই',
    expiryDate: expiryRaw,
    monthsRemaining,
    isUnderSixMonths,
    isExpired,
    summaryBn,
  };
}

export function resolveRegionSubRoleForCountry(countryName?: string): string {
  const c = (countryName || '').trim().toLowerCase();
  if (!c) return 'europe_expert';
  if (
    /saudi|uae|dubai|abu dhabi|qatar|oman|kuwait|bahrain|gulf|middle east|সৌদি|দুবাই|কাতার|ওমান|কুয়েত/.test(
      c
    )
  ) {
    return 'gulf_expert';
  }
  if (/canada|কানাডা/.test(c)) return 'canada_expert';
  if (/\buk\b|united kingdom|england|britain|london|যুক্তরাজ্য|ইউকে/.test(c)) return 'uk_expert';
  if (/\busa\b|\bu\.s\b|united states|america|যুক্তরাষ্ট্র|আমেরিকা/.test(c)) return 'usa_expert';
  if (
    /korea|japan|malaysia|singapore|china|thailand|vietnam|asia|কোরিয়া|জাপান|মালয়েশিয়া|সিঙ্গাপুর|চীন/.test(
      c
    )
  ) {
    return 'asia_expert';
  }
  return 'europe_expert';
}

function formatBdt(amount: number): string {
  return `৳${Math.round(amount).toLocaleString('en-US')}`;
}

function countByKey<T>(items: readonly T[], getter: (item: T) => string): string {
  const map = new Map<string, number>();
  for (const item of items) {
    const k = getter(item) || 'অনির্ধারিত';
    map.set(k, (map.get(k) || 0) + 1);
  }
  return [...map.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([k, v]) => `${k}: ${v}`)
    .join(', ');
}

export interface LiveContextOptions {
  studentId?: string;
  leadId?: string;
  country?: string;
  visaType?: string;
  todayIso?: string;
}

export interface BuiltLiveContext {
  text: string;
  matchedStudent?: StudentFile;
  matchedLead?: Lead;
  passportAudit?: PassportExpiryAudit;
  summaryStats: {
    leadsCount: number;
    studentsCount: number;
    paymentsCount: number;
    pendingApprovals: number;
    callingPending: number;
  };
}

export function buildClientDossierContext(
  snapshot: OperationalDataSnapshot,
  options: { studentId?: string; leadId?: string; todayIso?: string }
): {
  lines: string[];
  matchedStudent?: StudentFile;
  matchedLead?: Lead;
  passportAudit?: PassportExpiryAudit;
} {
  const matchedStudent = options.studentId
    ? snapshot.students.find((s) => s.student_id === options.studentId)
    : undefined;
  const matchedLead = options.leadId
    ? snapshot.leads.find((l) => l.lead_id === options.leadId)
    : matchedStudent?.lead_id
    ? snapshot.leads.find((l) => l.lead_id === matchedStudent.lead_id)
    : undefined;

  const lines: string[] = [];
  const refDate = options.todayIso ? new Date(options.todayIso) : new Date();

  if (matchedStudent) {
    const studentPayments = snapshot.payments.filter(
      (p) => p.student_id === matchedStudent.student_id
    );
    const verifiedPaid = studentPayments
      .filter((p) => p.status === 'Verified')
      .reduce((sum, p) => sum + Number(p.amount_bdt || 0), 0);
    const contractFee = Number(matchedStudent.contract_fee_bdt || 0);
    const due = Math.max(0, contractFee - verifiedPaid);

    const notesText = [
      matchedStudent.status_note_public,
      ...(matchedStudent.notes_log || []).map((n) => n.text),
      matchedLead?.notes || '',
    ].join(' ');
    const passportAudit = inspectPassportExpiry(
      matchedStudent.passport_no,
      notesText,
      matchedStudent.passport_expiry,
      refDate
    );

    const checklist = matchedStudent.checklist || [];
    const verifiedDocs = checklist.filter((c) => c.status === 'Verified').length;
    const pendingChecklist = checklist
      .filter((c) => c.status !== 'Verified')
      .map((c) => `${c.label} (${c.status})`)
      .join(', ');
    const uploadedDocTitles =
      matchedStudent.documents.length > 0
        ? matchedStudent.documents.map((d) => `${d.title} [${d.file_name}]`).join(', ')
        : 'কোনো ডিজিটাল ডকুমেন্ট এখনো আপলোড হয়নি';

    lines.push('=== নির্বাচিত ক্লায়েন্ট ভিসা ফাইল (লাইভ রেকর্ড) ===');
    lines.push(
      `ফাইল আইডি: ${matchedStudent.student_id} | নাম: ${matchedStudent.full_name} | ফোন: ${matchedStudent.phone} | ইমেইল: ${matchedStudent.email || 'নেই'}`
    );
    lines.push(
      `লক্ষ্য দেশ: ${matchedStudent.target_country} | ভিসা ক্যাটাগরি: ${matchedStudent.visa_type} | প্রতিষ্ঠান/নিয়োগকর্তা: ${matchedStudent.university_or_employer || 'অনির্ধারিত'}`
    );
    lines.push(
      `বর্তমান স্টেজ: ${matchedStudent.current_stage} | কাউন্সেলর: ${matchedStudent.counselor_email || 'অনির্ধারিত'} | সর্বশেষ আপডেট: ${matchedStudent.updated_at.slice(0, 10)}`
    );
    lines.push(`পাসপোর্ট অডিট: ${passportAudit.summaryBn}`);
    lines.push(
      `চেকলিস্ট অগ্রগতি: ${verifiedDocs}/${checklist.length} ভেরিফায়েড | বাকি/পেন্ডিং আইটেম: ${pendingChecklist || 'সব ভেরিফায়েড'}`
    );
    lines.push(`আপলোডকৃত ডকুমেন্ট (${matchedStudent.documents.length}টি): ${uploadedDocTitles}`);
    lines.push(
      `আর্থিক অবস্থা: চুক্তি ফি ${formatBdt(contractFee)} | পরিশোধিত (Verified) ${formatBdt(verifiedPaid)} | বকেয়া ${formatBdt(due)}`
    );
    lines.push(`পাবলিক ট্র্যাকার নোট: ${matchedStudent.status_note_public || 'নেই'}`);
    if (matchedStudent.notes_log && matchedStudent.notes_log.length > 0) {
      const recentNotes = matchedStudent.notes_log
        .slice(0, 4)
        .map((n) => `[${n.created_at.slice(0, 10)} - ${n.author}] ${n.text}`)
        .join(' | ');
      lines.push(`সাম্প্রতিক ইন্টারনাল নোট: ${recentNotes}`);
    }

    return { lines, matchedStudent, matchedLead, passportAudit };
  }

  if (matchedLead) {
    const notesText = [
      matchedLead.notes,
      matchedLead.education_or_profile,
      ...(matchedLead.notes_log || []).map((n) => n.text),
    ].join(' ');
    const passportAudit = inspectPassportExpiry(
      matchedLead.passport_no,
      notesText,
      matchedLead.passport_expiry,
      refDate
    );

    lines.push('=== নির্বাচিত CRM লিড প্রোফাইল (লাইভ রেকর্ড) ===');
    lines.push(
      `লিড আইডি: ${matchedLead.lead_id} | নাম: ${matchedLead.full_name} | ফোন: ${matchedLead.phone} | ইমেইল: ${matchedLead.email || 'নেই'}`
    );
    lines.push(
      `লক্ষ্য দেশ: ${matchedLead.target_country} | ভিসার ধরন: ${matchedLead.visa_category} | সোর্স: ${matchedLead.source}`
    );
    lines.push(
      `বর্তমান স্টেজ: ${matchedLead.stage} | অ্যাসাইনকৃত স্টাফ: ${matchedLead.assigned_to || 'Unassigned'} | পরবর্তী ফলো-আপ: ${matchedLead.next_followup_date || 'নির্ধারিত নয়'}`
    );
    lines.push(`শিক্ষা/কাজের প্রোফাইল: ${matchedLead.education_or_profile || 'উল্লেখ নেই'}`);
    lines.push(`পাসপোর্ট অডিট: ${passportAudit.summaryBn}`);
    lines.push(`কাউন্সেলর নোট: ${matchedLead.notes || 'নেই'}`);

    return { lines, matchedLead, passportAudit };
  }

  return { lines };
}

export function buildDepartmentLiveContext(
  agent: AiAgentDefinition,
  snapshot: OperationalDataSnapshot,
  options: LiveContextOptions = {}
): BuiltLiveContext {
  const today = options.todayIso || new Date().toISOString().slice(0, 10);
  const todayLeads = snapshot.leads.filter((l) => l.created_at.startsWith(today));
  const verifiedPayments = snapshot.payments.filter((p) => p.status === 'Verified');
  const pendingPayments = snapshot.payments.filter((p) => p.status !== 'Verified');
  const totalVerifiedRevenue = verifiedPayments.reduce((s, p) => s + Number(p.amount_bdt || 0), 0);
  const todayRevenue = verifiedPayments
    .filter((p) => p.payment_date.startsWith(today) || p.created_at.startsWith(today))
    .reduce((s, p) => s + Number(p.amount_bdt || 0), 0);
  const pendingApprovals = snapshot.aiTasks.filter(
    (t) => t.status === 'needs_approval' || t.approval_status === 'pending'
  );
  const callingPending = snapshot.callingQueue.filter(
    (c) => c.call_status === 'pending' || c.call_status === 'follow_up'
  );
  const todayAttendance = snapshot.attendance.filter((a) => a.date === today);

  const lines: string[] = [];

  // 1. General Manager — Complete Executive Real-Time Snapshot
  if (agent.id === 'general_manager') {
    const activeEmployees = snapshot.employees.filter((e) => e.status === 'Active');
    const presentEmails = new Set(todayAttendance.map((a) => a.email.toLowerCase()));
    const missingStaff = activeEmployees
      .filter((e) => !presentEmails.has(e.email.toLowerCase()))
      .map((e) => e.full_name);

    lines.push(`=== Wasia World লাইভ এক্সিকিউটিভ ড্যাশবোর্ড ডেটা (${today}) ===`);
    lines.push(
      `লিডস (Leads): মোট ${snapshot.leads.length}টি | আজকের নতুন লিড: ${todayLeads.length}টি | স্টেজ বণ্টন: ${countByKey(snapshot.leads, (l) => l.stage) || 'নেই'}`
    );
    lines.push(
      `সক্রিয় ভিসা ফাইল (Students/Clients): মোট ${snapshot.students.length}টি | স্টেজ: ${countByKey(snapshot.students, (s) => s.current_stage) || 'নেই'} | জনপ্রিয় দেশ: ${countByKey(snapshot.students, (s) => s.target_country) || 'নেই'}`
    );
    lines.push(
      `ফিন্যান্স (Payments): মোট ভেরিফায়েড আয় ${formatBdt(totalVerifiedRevenue)} | আজকের সংগ্রহ ${formatBdt(todayRevenue)} | পেন্ডিং ভেরিফিকেশন পেমেন্ট: ${pendingPayments.length}টি`
    );
    lines.push(
      `স্টাফ হাজিরা (${today}): অ্যাক্টিভ স্টাফ ${activeEmployees.length} জন | উপস্থিত: ${todayAttendance.filter((a) => a.status === 'Present').length} | লেট: ${todayAttendance.filter((a) => a.status === 'Late').length} | অনুপস্থিত/চেক-ইন বাকি: ${missingStaff.length} (${missingStaff.slice(0, 6).join(', ') || 'কেউ নয়'})`
    );
    lines.push(
      `AI টিম ও অ্যাপ্রুভাল: মোট AI টাস্ক ${snapshot.aiTasks.length}টি | অ্যাডমিন অ্যাপ্রুভাল পেন্ডিং: ${pendingApprovals.length}টি`
    );
    lines.push(
      `হিউম্যান কলিং কিউ: মোট ${snapshot.callingQueue.length}টি | পেন্ডিং/ফলো-আপ: ${callingPending.length}টি | আগ্রহী (Interested): ${snapshot.callingQueue.filter((c) => c.call_status === 'interested').length}টি | ক্লোজারে হস্তান্তর: ${snapshot.callingQueue.filter((c) => c.call_status === 'handed_to_closer').length}টি`
    );
  }

  // 2. Finance Manager — Payments, Due Balances, Partner Ledger & Cash-Free Audit
  if (agent.id === 'finance_manager') {
    const paidByStudent = new Map<string, number>();
    for (const p of verifiedPayments) {
      paidByStudent.set(p.student_id, (paidByStudent.get(p.student_id) || 0) + Number(p.amount_bdt || 0));
    }

    const dueList = snapshot.students
      .map((s) => {
        const contract = Number(s.contract_fee_bdt || 0);
        const paid = paidByStudent.get(s.student_id) || 0;
        return {
          id: s.student_id,
          name: s.full_name,
          country: s.target_country,
          stage: s.current_stage,
          contract,
          paid,
          due: Math.max(0, contract - paid),
        };
      })
      .filter((x) => x.due > 0)
      .sort((a, b) => b.due - a.due);

    const totalDueBdt = dueList.reduce((sum, x) => sum + x.due, 0);
    const bkashTotal = verifiedPayments
      .filter((p) => p.payment_method === 'bKash')
      .reduce((s, p) => s + Number(p.amount_bdt || 0), 0);
    const bankTotal = verifiedPayments
      .filter((p) => p.payment_method === 'Bank Transfer')
      .reduce((s, p) => s + Number(p.amount_bdt || 0), 0);

    const partnerReceivablePending = snapshot.partnerLedger
      .filter((e) => e.direction === 'Receivable from B2B' && e.status === 'Pending')
      .reduce((s, e) => s + Number(e.amount_bdt || 0), 0);
    const partnerPayablePending = snapshot.partnerLedger
      .filter((e) => e.direction !== 'Receivable from B2B' && e.status === 'Pending')
      .reduce((s, e) => s + Number(e.amount_bdt || 0), 0);

    lines.push(`=== লাইভ ফিন্যান্স ও ক্যাশ-ফ্রি রিকনসিলিয়েশন ডেটা (${today}) ===`);
    lines.push(
      `মোট ভেরিফায়েড সংগ্রহ: ${formatBdt(totalVerifiedRevenue)} (bKash: ${formatBdt(bkashTotal)} | Bank Transfer: ${formatBdt(bankTotal)}) | পেন্ডিং ভেরিফিকেশন রিসিট: ${pendingPayments.length}টি`
    );
    lines.push(
      `ক্লায়েন্ট ফাইল বকেয়া (Due): মোট ${dueList.length}টি ফাইলে বকেয়া ${formatBdt(totalDueBdt)}`
    );
    if (dueList.length > 0) {
      lines.push(
        `সর্বোচ্চ বকেয়া ফাইলসমূহ: ${dueList
          .slice(0, 8)
          .map(
            (d) =>
              `${d.id} ${d.name} (${d.country}/${d.stage}): চুক্তি ${formatBdt(d.contract)}, জমা ${formatBdt(d.paid)}, বকেয়া ${formatBdt(d.due)}`
          )
          .join(' | ')}`
      );
    }
    lines.push(
      `পার্টনার লেজার (${snapshot.partnerLedger.length} এন্ট্রি): B2B পাওনা পেন্ডিং ${formatBdt(partnerReceivablePending)} | কমিশন/সার্ভিস ফি প্রদেয় পেন্ডিং ${formatBdt(partnerPayablePending)}`
    );
  }

  // 3. HR Manager — Live Staff, Attendance & Human Calling Agent 1, 2, 3 Performance
  if (agent.id === 'hr_manager') {
    const activeEmployees = snapshot.employees.filter((e) => e.status === 'Active');
    const presentToday = todayAttendance.filter((a) => a.status === 'Present');
    const lateToday = todayAttendance.filter((a) => a.status === 'Late');
    const leaveToday = todayAttendance.filter((a) => a.status === 'Leave');
    const checkedInEmails = new Set(todayAttendance.map((a) => a.email.toLowerCase()));
    const missingCheckIn = activeEmployees.filter(
      (e) => !checkedInEmails.has(e.email.toLowerCase())
    );

    const callingSlots = [
      'Human Calling Agent 1',
      'Human Calling Agent 2',
      'Human Calling Agent 3',
    ];
    const slotStats = callingSlots.map((slot) => {
      const items = snapshot.callingQueue.filter((c) => c.assigned_human_agent === slot);
      const called = items.filter((c) => c.call_status !== 'pending').length;
      const interested = items.filter(
        (c) => c.call_status === 'interested' || c.call_status === 'handed_to_closer'
      ).length;
      return `${slot}: মোট ${items.length}, কল সম্পন্ন ${called}, আগ্রহী/হ্যান্ডওভার ${interested}`;
    });

    lines.push(`=== লাইভ এইচআর, হাজিরা ও টিম পারফরম্যান্স ডেটা (${today}) ===`);
    lines.push(
      `মোট স্টাফ: ${snapshot.employees.length} (সক্রিয়: ${activeEmployees.length}) | রোল বণ্টন: ${countByKey(activeEmployees, (e) => e.role) || 'নেই'}`
    );
    lines.push(
      `আজকের হাজিরা (${today}): উপস্থিত ${presentToday.length}, লেট ${lateToday.length} (${lateToday.map((l) => `${l.employee_name} @${l.check_in_time}`).join(', ') || 'নেই'}), ছুটি ${leaveToday.length}, চেক-ইন মিসিং ${missingCheckIn.length} (${missingCheckIn.map((m) => m.full_name).join(', ') || 'নেই'})`
    );
    lines.push(`হিউম্যান কলিং এজেন্ট পারফরম্যান্স: ${slotStats.join(' | ')}`);
    lines.push(
      `AI টিম আউটপুট সারাংশ: মোট রান ${snapshot.aiTasks.length}টি | অনুমোদিত/সম্পন্ন ${snapshot.aiTasks.filter((t) => t.status === 'completed').length}টি | পেন্ডিং অ্যাপ্রুভাল ${pendingApprovals.length}টি | ব্যর্থ ${snapshot.aiTasks.filter((t) => t.status === 'failed').length}টি`
    );
  }

  // 4. Sales, Marketing & Calling Context
  if (agent.department === 'sales_marketing') {
    const activeCountries = snapshot.countries
      .filter((c) => c.status === 'Active')
      .map((c) => `${c.name_en} (${c.visa_types})`)
      .slice(0, 10);
    lines.push(`=== লাইভ মার্কেটিং, লিড ডিমান্ড ও কলিং কিউ ডেটা (${today}) ===`);
    lines.push(`সক্রিয় দেশ ও ভিসা প্রোগ্রাম: ${activeCountries.join(' | ') || 'কোনো সক্রিয় দেশ নেই'}`);
    lines.push(
      `শীর্ষ লিড চাহিদা (দেশ): ${countByKey(snapshot.leads, (l) => l.target_country) || 'নেই'} | ভিসা ধরন: ${countByKey(snapshot.leads, (l) => l.visa_category) || 'নেই'}`
    );
    lines.push(
      `কলিং কিউ লোড: মোট ${snapshot.callingQueue.length}টি | পেন্ডিং ${callingPending.length}টি | এজেন্ট বণ্টন: ${countByKey(snapshot.callingQueue, (c) => c.assigned_human_agent) || 'নেই'}`
    );
  }

  // 5. Documentation, Visa, Compliance, Tracker & Selected Client Dossier
  const dossier = buildClientDossierContext(snapshot, {
    studentId: options.studentId,
    leadId: options.leadId,
    todayIso: today,
  });

  if (dossier.lines.length > 0) {
    lines.push(...dossier.lines);
  } else if (
    agent.department === 'documentation_visa' ||
    agent.department === 'front_desk' ||
    agent.department === 'tech_qa'
  ) {
    const activeCountries = snapshot.countries
      .filter((c) => c.status === 'Active')
      .map((c) => c.name_en)
      .slice(0, 12)
      .join(', ');
    lines.push(
      `Wasia World সামগ্রিক অপারেশন স্ন্যাপশট (${today}): সক্রিয় দেশ (${activeCountries || 'নেই'}), মোট লিড ${snapshot.leads.length}টি (আজ ${todayLeads.length}টি), সক্রিয় ফাইল ${snapshot.students.length}টি, ভেরিফায়েড পেমেন্ট ${formatBdt(totalVerifiedRevenue)}, পেন্ডিং কলিং কিউ ${callingPending.length}টি।`
    );
  }

  if (options.country) lines.push(`নির্বাচিত লক্ষ্য দেশ / অঞ্চল: ${options.country}`);
  if (options.visaType) lines.push(`নির্বাচিত ভিসার ধরন: ${options.visaType}`);

  return {
    text: lines.join('\n'),
    matchedStudent: dossier.matchedStudent,
    matchedLead: dossier.matchedLead,
    passportAudit: dossier.passportAudit,
    summaryStats: {
      leadsCount: snapshot.leads.length,
      studentsCount: snapshot.students.length,
      paymentsCount: snapshot.payments.length,
      pendingApprovals: pendingApprovals.length,
      callingPending: callingPending.length,
    },
  };
}
