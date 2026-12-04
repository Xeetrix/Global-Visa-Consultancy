import { getAiTeamWorkspaceData, recordAuditLog, upsertAiTaskRecord } from '../dataStore';
import type { AiTaskRecord } from '../types';
import {
  buildDepartmentLiveContext,
  inspectPassportExpiry,
  type OperationalDataSnapshot,
} from './contextBuilder';
import { runGeminiStructuredAgent } from './geminiClient';
import { loadOperationalSnapshot, type PipelineActor } from './pipelines';
import {
  buildAgentSystemInstruction,
  getAgentById,
  selectRelevantKnowledgeEntries,
  type AiStructuredAgentOutput,
} from './registry';

export type DevQaAuditScopeId =
  | 'full_health'
  | 'public_forms_tracker'
  | 'admin_crm_finance'
  | 'meta_ai_pipelines'
  | 'custom_feature';

export interface DevQaScopeDefinition {
  id: DevQaAuditScopeId;
  labelBn: string;
  summaryBn: string;
}

export const DEV_QA_AUDIT_SCOPES: DevQaScopeDefinition[] = [
  {
    id: 'full_health',
    labelBn: 'সম্পূর্ণ সিস্টেম হেলথ ও বাগ অডিট',
    summaryBn: 'পাবলিক পেজ, অ্যাডমিন CRM, ভিসা ট্র্যাকার, পেমেন্ট ও AI পাইপলাইনের সামগ্রিক পর্যালোচনা।',
  },
  {
    id: 'public_forms_tracker',
    labelBn: 'পাবলিক ফর্ম, Eligibility ও ভিসা ট্র্যাকার',
    summaryBn: '/apply, Eligibility Scorer, /countries/[slug] ও /track ফ্লো-এর এজ-কেস ও UX অডিট।',
  },
  {
    id: 'admin_crm_finance',
    labelBn: 'অ্যাডমিন CRM, ফিন্যান্স ও RBAC অডিট',
    summaryBn: 'লিড-টু-ফাইল রূপান্তর, ক্যাশ-ফ্রি পেমেন্ট রিসিট, পার্টনার লেজার ও স্টাফ পারমিশন যাচাই।',
  },
  {
    id: 'meta_ai_pipelines',
    labelBn: 'Meta ওয়েবহুক ও AI Team পাইপলাইন',
    summaryBn: 'Meta Lead Ads, Social Publish, Calling Queue সিঙ্ক ও Gemini এরর হ্যান্ডলিং যাচাই।',
  },
  {
    id: 'custom_feature',
    labelBn: 'নতুন ফিচার স্পেক ও QA প্ল্যান',
    summaryBn: 'আপনার নির্দিষ্ট কোনো নতুন ফিচার বা উন্নতি আইডিয়ার টেকনিক্যাল স্পেক ও QA চেকলিস্ট।',
  },
];

export const SYSTEM_ARCHITECTURE_INVENTORY_BN = `=== Wasia World সিস্টেম আর্কিটেকচার ম্যানিফেস্ট (বাস্তব কোডবেস ইনভেন্টরি) ===
১. ফ্রন্টেন্ড ও ফ্রেমওয়ার্ক: Next.js 15 App Router, React 19, TypeScript, Tailwind CSS v4 (Midnight Navy #0F1E36 + Warm Gold #D49B2A)।
২. পাবলিক রাউটসমূহ:
   - / (HomeClient: হিরো, ৪-ভিসা ক্যাটাগরি, দেশ কার্ড, EligibilityScorer, নোটিশ, সাফল্যের গল্প)
   - /countries এবং /countries/[slug] (ভিসা প্রোগ্রাম ট্যাব, ওয়ার্ক ভিসা বেতন/চুক্তি/থাকা-খাওয়া, FAQ)
   - /apply (পাবলিক ফ্রি অ্যাসেসমেন্ট ফর্ম -> POST /api/leads + ঐচ্ছিক Main Receptionist অটো-ট্রায়াজ)
   - /track (FileTrackerClient: অ্যাডাপ্টিভ ৮-ধাপের লাইভ ভিসা ফাইল ট্র্যাকার -> GET /api/track)
   - /notices, /blog, /blog/[slug], /admin (অ্যাডমিন পোর্টাল)
৩. ব্যাকএন্ড API রাউট ও ওয়েবহুক:
   - Public: POST /api/leads, GET /api/track, GET /api/media/drive (গুগল ড্রাইভ ইমেজ প্রক্সি)
   - Webhook: GET/POST /api/webhooks/meta (X-Hub-Signature-256 HMAC ভেরিফিকেশন + Meta Lead Ads অটো-ইম্পোর্ট + অটো-ট্রায়াজ)
   - Admin (Bearer + RBAC): /api/admin/auth, /api/admin/bootstrap, /api/admin/action, /api/admin/meta, /api/admin/media, /api/admin/ai-team
৪. ডেটা লেয়ার: Google Sheets + Apps Script (১৮টি ট্যাব: Countries, Leads, Students, Payments, Notices, Blogs, Employees, Attendance, Marketing, Stories, Settings, AuditLogs, Partners, PartnerLedger, PushSubscribers, AiTasks, CallingQueue, AiKnowledgeBase)।
৫. AI + Human Hybrid Team (২০ AI এজেন্ট + ৩ হিউম্যান কলিং এজেন্ট):
   - সার্ভার-সাইড @google/genai (gemini-2.5-flash ও gemini-2.5-pro)
   - ৪টি লাইভ পাইপলাইন: Pipeline A (Social Factory -> Meta Publish), Pipeline B (CRM -> Calling Queue -> Sales Closer), Pipeline C (Visa & Fraud/Compliance Audit), Pipeline D (Lead Auto-Triage)
   - Human-in-the-Loop নীতি: ফিন্যান্স, কমপ্লায়েন্স ও পাবলিক সোশ্যাল কনটেন্ট অ্যাডমিন অ্যাপ্রুভাল বাধ্যতামূলক।`;

export interface ExecutiveMetricsDigest {
  dateIso: string;
  totalLeads: number;
  todayLeads: number;
  activeVisaFiles: number;
  callingTotal: number;
  callingPending: number;
  callingInterested: number;
  callingHandedToCloser: number;
  verifiedRevenueBdt: number;
  todayRevenueBdt: number;
  pendingReceiptsCount: number;
  totalClientDueBdt: number;
  dueFilesCount: number;
  partnerPendingPayableBdt: number;
  partnerPendingReceivableBdt: number;
  pendingApprovalsCount: number;
  passportRiskAlerts: string[];
  pendingApprovalSummaries: string[];
  presentStaffCount: number;
  lateStaffCount: number;
  missingStaffNames: string[];
  humanCallingStats: Array<{
    agent: string;
    total: number;
    called: number;
    interestedOrHanded: number;
  }>;
  summaryTextBn: string;
}

export interface DevQaChainedBundle {
  pipeline: 'dev_qa_audit_chain';
  scopeId: DevQaAuditScopeId;
  scopeLabelBn: string;
  focusNote: string;
  developer_output: AiStructuredAgentOutput;
  qa_output: AiStructuredAgentOutput;
}

function formatBdt(amount: number): string {
  return `৳${Math.round(amount || 0).toLocaleString('en-US')}`;
}

/**
 * Pure deterministic aggregator for CEO Daily Executive Brief, Finance, and HR intelligence.
 * Never invents numbers — computes directly from live Google Sheets operational snapshot.
 */
export function buildExecutiveMetricsDigest(
  snapshot: OperationalDataSnapshot,
  todayIso?: string
): ExecutiveMetricsDigest {
  const dateIso = todayIso || new Date().toISOString().slice(0, 10);
  const refDate = new Date(`${dateIso}T12:00:00Z`);

  const todayLeads = snapshot.leads.filter((l) => (l.created_at || '').startsWith(dateIso));
  const verifiedPayments = snapshot.payments.filter((p) => p.status === 'Verified');
  const pendingReceipts = snapshot.payments.filter((p) => p.status !== 'Verified');

  const verifiedRevenueBdt = verifiedPayments.reduce((s, p) => s + Number(p.amount_bdt || 0), 0);
  const todayRevenueBdt = verifiedPayments
    .filter(
      (p) =>
        (p.payment_date || '').startsWith(dateIso) || (p.created_at || '').startsWith(dateIso)
    )
    .reduce((s, p) => s + Number(p.amount_bdt || 0), 0);

  const paidByStudent = new Map<string, number>();
  for (const p of verifiedPayments) {
    paidByStudent.set(p.student_id, (paidByStudent.get(p.student_id) || 0) + Number(p.amount_bdt || 0));
  }

  let totalClientDueBdt = 0;
  let dueFilesCount = 0;
  const passportRiskAlerts: string[] = [];

  for (const student of snapshot.students) {
    const contract = Number(student.contract_fee_bdt || 0);
    const paid = paidByStudent.get(student.student_id) || 0;
    const due = Math.max(0, contract - paid);
    if (due > 0) {
      totalClientDueBdt += due;
      dueFilesCount += 1;
    }

    const extraText = [
      student.status_note_public || '',
      ...(student.notes_log || []).map((n) => n.text),
    ].join(' ');
    const passportCheck = inspectPassportExpiry(
      student.passport_no,
      extraText,
      student.passport_expiry,
      refDate
    );
    if (passportCheck.isExpired || passportCheck.isUnderSixMonths) {
      passportRiskAlerts.push(
        `${student.student_id} ${student.full_name} (${student.target_country}): ${passportCheck.summaryBn}`
      );
    }
  }

  const partnerPendingPayableBdt = snapshot.partnerLedger
    .filter((e) => e.status === 'Pending' && e.direction !== 'Receivable from B2B')
    .reduce((s, e) => s + Number(e.amount_bdt || 0), 0);

  const partnerPendingReceivableBdt = snapshot.partnerLedger
    .filter((e) => e.status === 'Pending' && e.direction === 'Receivable from B2B')
    .reduce((s, e) => s + Number(e.amount_bdt || 0), 0);

  const callingPending = snapshot.callingQueue.filter(
    (c) => c.call_status === 'pending' || c.call_status === 'follow_up'
  ).length;
  const callingInterested = snapshot.callingQueue.filter(
    (c) => c.call_status === 'interested'
  ).length;
  const callingHandedToCloser = snapshot.callingQueue.filter(
    (c) => c.call_status === 'handed_to_closer'
  ).length;

  const humanCallingStats = [
    'Human Calling Agent 1',
    'Human Calling Agent 2',
    'Human Calling Agent 3',
  ].map((agentName) => {
    const items = snapshot.callingQueue.filter((c) => c.assigned_human_agent === agentName);
    const called = items.filter((c) => c.call_status !== 'pending').length;
    const interestedOrHanded = items.filter(
      (c) => c.call_status === 'interested' || c.call_status === 'handed_to_closer'
    ).length;
    return {
      agent: agentName,
      total: items.length,
      called,
      interestedOrHanded,
    };
  });

  const pendingApprovals = snapshot.aiTasks.filter(
    (t) => t.status === 'needs_approval' || t.approval_status === 'pending'
  );
  const pendingApprovalSummaries = pendingApprovals
    .slice(0, 8)
    .map((t) => `${t.id} [${t.assigned_agent}]: ${t.input_summary}`);

  const activeEmployees = snapshot.employees.filter((e) => e.status === 'Active');
  const todayAttendance = snapshot.attendance.filter((a) => a.date === dateIso);
  const presentEmails = new Set(todayAttendance.map((a) => a.email.toLowerCase()));
  const missingStaffNames = activeEmployees
    .filter((e) => !presentEmails.has(e.email.toLowerCase()))
    .map((e) => e.full_name);

  const presentStaffCount = todayAttendance.filter((a) => a.status === 'Present').length;
  const lateStaffCount = todayAttendance.filter((a) => a.status === 'Late').length;

  const lines = [
    `=== Wasia World CEO ডেইলি অপারেশনাল ডাইজেস্ট (${dateIso}) ===`,
    `১. লিড ও কলিং কিউ: মোট CRM লিড ${snapshot.leads.length}টি (আজ নতুন ${todayLeads.length}টি) | কলিং কিউ মোট ${snapshot.callingQueue.length}টি (পেন্ডিং/ফলো-আপ: ${callingPending}, আগ্রহী: ${callingInterested}, ক্লোজারে হস্তান্তর: ${callingHandedToCloser})।`,
    `২. ভিসা ফাইল ও কমপ্লায়েন্স: সক্রিয় ফাইল ${snapshot.students.length}টি | পাসপোর্ট মেয়াদ/কমপ্লায়েন্স ঝুঁকি ফ্ল্যাগ: ${passportRiskAlerts.length}টি${passportRiskAlerts.length > 0 ? ` (${passportRiskAlerts.slice(0, 4).join(' ; ')})` : ' (তাৎক্ষণিক পাসপোর্ট মেয়াদোত্তীর্ণ অ্যালার্ট নেই)'}।`,
    `৩. ফিন্যান্স ও ক্যাশ-ফ্লো: মোট ভেরিফায়েড আয় ${formatBdt(verifiedRevenueBdt)} | আজকের সংগ্রহ ${formatBdt(todayRevenueBdt)} | পেন্ডিং ভেরিফিকেশন রিসিট: ${pendingReceipts.length}টি | ক্লায়েন্ট বকেয়া: ${formatBdt(totalClientDueBdt)} (${dueFilesCount} ফাইল) | পার্টনার প্রদেয় পেন্ডিং: ${formatBdt(partnerPendingPayableBdt)} | B2B পাওনা পেন্ডিং: ${formatBdt(partnerPendingReceivableBdt)}।`,
    `৪. স্টাফ হাজিরা ও কলিং টিম: অ্যাক্টিভ স্টাফ ${activeEmployees.length} জন (উপস্থিত ${presentStaffCount}, লেট ${lateStaffCount}, চেক-ইন বাকি ${missingStaffNames.length}) | ${humanCallingStats.map((h) => `${h.agent}: ${h.called}/${h.total} কল, ${h.interestedOrHanded} আগ্রহী/হ্যান্ডওভার`).join(' | ')}।`,
    `৫. অ্যাডমিন অ্যাপ্রুভাল পেন্ডিং (needs_approval): মোট ${pendingApprovals.length}টি${pendingApprovalSummaries.length > 0 ? ` — ${pendingApprovalSummaries.slice(0, 5).join(' ; ')}` : ' (কোনো পেন্ডিং অ্যাপ্রুভাল নেই)'}।`,
  ];

  return {
    dateIso,
    totalLeads: snapshot.leads.length,
    todayLeads: todayLeads.length,
    activeVisaFiles: snapshot.students.length,
    callingTotal: snapshot.callingQueue.length,
    callingPending,
    callingInterested,
    callingHandedToCloser,
    verifiedRevenueBdt,
    todayRevenueBdt,
    pendingReceiptsCount: pendingReceipts.length,
    totalClientDueBdt,
    dueFilesCount,
    partnerPendingPayableBdt,
    partnerPendingReceivableBdt,
    pendingApprovalsCount: pendingApprovals.length,
    passportRiskAlerts,
    pendingApprovalSummaries,
    presentStaffCount,
    lateStaffCount,
    missingStaffNames,
    humanCallingStats,
    summaryTextBn: lines.join('\n'),
  };
}

/**
 * 1. General Manager — Automated CEO Daily Executive Brief & Action Digest
 */
export async function runCeoDailyExecutiveBrief(params: {
  focusNote?: string;
  actor: PipelineActor;
}): Promise<{
  task: AiTaskRecord;
  output: AiStructuredAgentOutput;
  metrics: ExecutiveMetricsDigest;
}> {
  const [snapshot, aiWorkspace] = await Promise.all([
    loadOperationalSnapshot(),
    getAiTeamWorkspaceData(),
  ]);

  const gmAgent = getAgentById('general_manager')!;
  const metrics = buildExecutiveMetricsDigest(snapshot);
  const gmLiveCtx = buildDepartmentLiveContext(gmAgent, snapshot);
  const kbEntries = selectRelevantKnowledgeEntries(aiWorkspace.aiKnowledgeBase, {
    department: 'executive',
  });

  const userPrompt = `${metrics.summaryTextBn}

${gmLiveCtx.text}

${params.focusNote ? `CEO-এর বিশেষ নির্দেশনা / ফোকাস:\n${params.focusNote}\n` : ''}
উপরের শতভাগ বাস্তব অপারেশনাল ডেটার ভিত্তিতে Wasia World-এর CEO-এর জন্য আজকের (${metrics.dateIso}) পূর্ণাঙ্গ "CEO Daily Executive Brief & Action Digest" বাংলায় প্রস্তুত করো।
deliverable_text-এ নিচের ৫টি স্পষ্ট শিরোনামসহ পরিচ্ছন্ন ফরম্যাটে রিপোর্ট লিখবে:
১) আজকের লিড ও হিউম্যান কলিং টিম অগ্রগতি
২) ভিসা ফাইল প্রোগ্রেস ও কমপ্লায়েন্স/ফ্রড সতর্কতা
৩) ফিন্যান্স, ক্যাশ-ফ্লো ও বকেয়া বিশ্লেষণ
৪) পেন্ডিং অ্যাপ্রুভাল (needs_approval) টাস্ক সারসংক্ষেপ
৫) CEO-এর জন্য আজকের শীর্ষ অগ্রাধিকার ও তাৎক্ষণিক সিদ্ধান্ত তালিকা`;

  const result = await runGeminiStructuredAgent({
    model: 'gemini-2.5-pro',
    systemInstruction: buildAgentSystemInstruction(gmAgent, { knowledgeEntries: kbEntries }),
    userPrompt,
  });

  const enrichedPayload = {
    ...result.output,
    executive_brief_meta: {
      type: 'ceo_daily_brief',
      dateIso: metrics.dateIso,
      metrics,
    },
  };

  const savedTask = await upsertAiTaskRecord({
    assigned_agent: gmAgent.id,
    department: gmAgent.department,
    triggered_by: `${params.actor.name} (${params.actor.email})`,
    input_summary: `[CEO Daily Brief · ${metrics.dateIso}]${params.focusNote ? ` ${params.focusNote.slice(0, 120)}` : ' স্বয়ংক্রিয় এক্সিকিউটিভ ডাইজেস্ট'}`,
    output_json: JSON.stringify(enrichedPayload),
    status: 'completed',
    approval_status: 'auto',
    tokens_or_cost_note: `CEO Daily Brief | ${result.tokensOrCostNote}`,
  });

  await recordAuditLog({
    actor_email: params.actor.email,
    actor_name: params.actor.name,
    action: 'ai_team.executive_ceo_brief',
    target: savedTask.id,
    summary: `Generated CEO Daily Executive Brief for ${metrics.dateIso}.`,
  });

  return { task: savedTask, output: result.output, metrics };
}

/**
 * 2A. Finance Manager Operational Intelligence (Reconciliation, Dues, Partner Ledger & Cash-Free Alert)
 * Always saves with status='needs_approval', approval_status='pending'.
 */
export async function runFinanceOperationalIntelligence(params: {
  focusNote?: string;
  actor: PipelineActor;
}): Promise<{
  task: AiTaskRecord;
  output: AiStructuredAgentOutput;
  metrics: ExecutiveMetricsDigest;
}> {
  const [snapshot, aiWorkspace] = await Promise.all([
    loadOperationalSnapshot(),
    getAiTeamWorkspaceData(),
  ]);

  const financeAgent = getAgentById('finance_manager')!;
  const metrics = buildExecutiveMetricsDigest(snapshot);
  const financeCtx = buildDepartmentLiveContext(financeAgent, snapshot);
  const kbEntries = selectRelevantKnowledgeEntries(aiWorkspace.aiKnowledgeBase, {
    department: 'finance',
  });

  const userPrompt = `${financeCtx.text}

${params.focusNote ? `অতিরিক্ত ফিন্যান্স ফোকাস:\n${params.focusNote}\n` : ''}
Wasia World-এর কঠোর ক্যাশ-ফ্রি নীতিমালা (শুধুমাত্র bKash ও Bank Transfer) অনুসরণ করে আজকের (${metrics.dateIso}) পূর্ণাঙ্গ ফিন্যান্সিয়াল রিকনসিলিয়েশন ও ক্যাশ-ফ্লো অ্যালার্ট রিপোর্ট তৈরি করো:
১) মোট ভেরিফায়েড সংগ্রহ (bKash বনাম Bank Transfer) এবং পেন্ডিং ভেরিফিকেশন রিসিট অডিট।
২) সর্বোচ্চ বকেয়া (Due) থাকা ক্লায়েন্ট ফাইলগুলোর সংগ্রহ অগ্রাধিকার তালিকা।
৩) পার্টনার লেজার (B2B পাওনা ও কমিশন/সার্ভিস ফি প্রদেয়) সেটেলমেন্ট পরিকল্পনা।
৪) ক্যাশ-ফ্রি নীতিমালা ও অ্যাকাউন্টিং কমপ্লায়েন্স সতর্কতা (যদি কোনো অসংগতি থাকে)।`;

  const result = await runGeminiStructuredAgent({
    model: 'gemini-2.5-pro',
    systemInstruction: buildAgentSystemInstruction(financeAgent, { knowledgeEntries: kbEntries }),
    userPrompt,
  });

  const savedTask = await upsertAiTaskRecord({
    assigned_agent: financeAgent.id,
    department: financeAgent.department,
    triggered_by: `${params.actor.name} (${params.actor.email})`,
    input_summary: `[Finance Intelligence · ${metrics.dateIso}] ক্যাশ-ফ্রি রিকনসিলিয়েশন ও ক্যাশ-ফ্লো অ্যালার্ট`,
    output_json: result.rawJson,
    status: 'needs_approval',
    approval_status: 'pending',
    tokens_or_cost_note: `Finance Intel | ${result.tokensOrCostNote}`,
  });

  await recordAuditLog({
    actor_email: params.actor.email,
    actor_name: params.actor.name,
    action: 'ai_team.executive_finance_intel',
    target: savedTask.id,
    summary: `Generated Finance Reconciliation & Cash-Flow Alert report -> needs_approval.`,
  });

  return { task: savedTask, output: result.output, metrics };
}

/**
 * 2B. HR Manager Operational Intelligence (Staff Attendance + Human Calling Agent 1, 2, 3 Performance & Incentive Note)
 */
export async function runHrOperationalIntelligence(params: {
  focusNote?: string;
  actor: PipelineActor;
}): Promise<{
  task: AiTaskRecord;
  output: AiStructuredAgentOutput;
  metrics: ExecutiveMetricsDigest;
}> {
  const [snapshot, aiWorkspace] = await Promise.all([
    loadOperationalSnapshot(),
    getAiTeamWorkspaceData(),
  ]);

  const hrAgent = getAgentById('hr_manager')!;
  const metrics = buildExecutiveMetricsDigest(snapshot);
  const hrCtx = buildDepartmentLiveContext(hrAgent, snapshot);
  const kbEntries = selectRelevantKnowledgeEntries(aiWorkspace.aiKnowledgeBase, {
    department: 'hr',
  });

  const userPrompt = `${hrCtx.text}

${params.focusNote ? `অতিরিক্ত HR ফোকাস:\n${params.focusNote}\n` : ''}
আজকের (${metrics.dateIso}) লাইভ স্টাফ হাজিরা এবং Human Calling Agent 1, 2, 3-এর কলিং ও হ্যান্ডওভার ডেটার ভিত্তিতে একটি পেশাদার বাংলা HR ও পারফরম্যান্স ইন্টেলিজেন্স রিপোর্ট তৈরি করো:
১) আজকের উপস্থিত, লেট এবং অনুপস্থিত/চেক-ইন মিসিং স্টাফদের ফলো-আপ তালিকা।
২) Human Calling Agent 1, 2 ও 3-এর কল ভলিউম, আগ্রহী লিড ও Sales Closer হ্যান্ডওভার তুলনামূলক বিশ্লেষণ।
৩) মাসিক স্যালারি সমন্বয়, পারফরম্যান্স ইনসেন্টিভ ও কোচিং সুপারিশ নোট।`;

  const result = await runGeminiStructuredAgent({
    model: 'gemini-2.5-flash',
    systemInstruction: buildAgentSystemInstruction(hrAgent, { knowledgeEntries: kbEntries }),
    userPrompt,
  });

  const savedTask = await upsertAiTaskRecord({
    assigned_agent: hrAgent.id,
    department: hrAgent.department,
    triggered_by: `${params.actor.name} (${params.actor.email})`,
    input_summary: `[HR Intelligence · ${metrics.dateIso}] হাজিরা ও হিউম্যান কলিং টিম পারফরম্যান্স/ইনসেন্টিভ নোট`,
    output_json: result.rawJson,
    status: 'completed',
    approval_status: 'auto',
    tokens_or_cost_note: `HR Intel | ${result.tokensOrCostNote}`,
  });

  await recordAuditLog({
    actor_email: params.actor.email,
    actor_name: params.actor.name,
    action: 'ai_team.executive_hr_intel',
    target: savedTask.id,
    summary: `Generated HR Attendance & Calling Team Performance/Incentive report.`,
  });

  return { task: savedTask, output: result.output, metrics };
}

/**
 * 3. Developer Agent -> QA / Tester Agent Chained System Health, Bug Audit & Feature Spec Runner
 */
export async function runDevQaSystemAuditChain(params: {
  scopeId: DevQaAuditScopeId;
  focusNote?: string;
  actor: PipelineActor;
}): Promise<{
  task: AiTaskRecord;
  output: AiStructuredAgentOutput & { dev_qa_bundle: DevQaChainedBundle };
}> {
  const [snapshot, aiWorkspace] = await Promise.all([
    loadOperationalSnapshot(),
    getAiTeamWorkspaceData(),
  ]);

  const scope =
    DEV_QA_AUDIT_SCOPES.find((s) => s.id === params.scopeId) || DEV_QA_AUDIT_SCOPES[0];
  const devAgent = getAgentById('developer_agent')!;
  const qaAgent = getAgentById('qa_tester_agent')!;
  const kbEntries = selectRelevantKnowledgeEntries(aiWorkspace.aiKnowledgeBase, {
    department: 'tech_qa',
  });

  const liveRuntimeSummary = `বর্তমান লাইভ ডেটা ভলিউম: সক্রিয় দেশ ${snapshot.countries.filter((c) => c.status === 'Active').length}টি, CRM লিড ${snapshot.leads.length}টি, ভিসা ফাইল ${snapshot.students.length}টি, পেমেন্ট ${snapshot.payments.length}টি, AI টাস্ক ${snapshot.aiTasks.length}টি, কলিং কিউ ${snapshot.callingQueue.length}টি।`;

  // Step 1: Developer Agent (Technical Spec, Architecture & Edge-Case Bug Audit)
  const devRes = await runGeminiStructuredAgent({
    model: 'gemini-2.5-pro',
    systemInstruction: buildAgentSystemInstruction(devAgent, { knowledgeEntries: kbEntries }),
    userPrompt: `${SYSTEM_ARCHITECTURE_INVENTORY_BN}

${liveRuntimeSummary}

অডিট স্কোপ: ${scope.labelBn} (${scope.summaryBn})
${params.focusNote ? `অ্যাডমিনের নির্দিষ্ট ফিচার/বাগ ফোকাস: ${params.focusNote}` : ''}

Wasia World-এর উপরের বাস্তব রাউট, ফর্ম, ভিসা ট্র্যাকার, API ও ওয়েবহুক আর্কিটেকচার বিশ্লেষণ করে বাংলায় একটি প্রোডাকশন-মানের "Developer Bug Audit, Edge-Case & Feature Spec" তৈরি করো:
১) চিহ্নিত সম্ভাব্য বাগ, পারফরম্যান্স বটলনেক ও নিরাপত্তা এজ-কেস।
২) UI/UX ও কনভার্সন উন্নতির কার্যকর টেকনিক্যাল প্রস্তাবনা।
৩) বাস্তবায়নের ধাপভিত্তিক ইঞ্জিনিয়ারিং স্পেক (কোনো ব্রেকিং চেঞ্জ ছাড়া)।`,
  });

  // Step 2: QA / Tester Agent (Regression & Edge-Case Verification Checklist chained from Dev Spec)
  const qaRes = await runGeminiStructuredAgent({
    model: 'gemini-2.5-flash',
    systemInstruction: buildAgentSystemInstruction(qaAgent, { knowledgeEntries: kbEntries }),
    userPrompt: `${SYSTEM_ARCHITECTURE_INVENTORY_BN}

অডিট স্কোপ: ${scope.labelBn}
${params.focusNote ? `নির্দিষ্ট ফোকাস: ${params.focusNote}` : ''}

--- Developer Agent-এর টেকনিক্যাল অডিট ও স্পেক ---
শিরোনাম: ${devRes.output.title}
সারসংক্ষেপ: ${devRes.output.executive_summary}
করণীয়: ${devRes.output.action_items.join(' | ')}
ঝুঁকি: ${devRes.output.risks_or_compliance_flags.join(' | ')}
বিস্তারিত:
${devRes.output.deliverable_text}

উপরের ডেভেলপার অডিটের ভিত্তিতে একটি সম্পূর্ণ, সরাসরি ব্যবহারযোগ্য বাংলা "QA টেস্ট চেকলিস্ট ও রিগ্রেশন ভেরিফিকেশন প্ল্যান" তৈরি করো:
১) হ্যাপি-পাথ টেস্ট কেস (পাবলিক ও অ্যাডমিন ফ্লো)।
২) নেগেটিভ ও এজ-কেস টেস্ট (ভুল ইনপুট, অনুমোদনহীন RBAC, নেটওয়ার্ক/API ফেইলিউর, মোবাইল রেসপন্সিভনেস)।
৩) ডিপ্লয়মেন্টের আগে গো/নো-গো (Go/No-Go) রিলিজ গেট চেকলিস্ট।`,
  });

  const bundle: DevQaChainedBundle = {
    pipeline: 'dev_qa_audit_chain',
    scopeId: scope.id,
    scopeLabelBn: scope.labelBn,
    focusNote: params.focusNote || '',
    developer_output: devRes.output,
    qa_output: qaRes.output,
  };

  const consolidated: AiStructuredAgentOutput & { dev_qa_bundle: DevQaChainedBundle } = {
    title: `সিস্টেম হেলথ, বাগ অডিট ও QA চেকলিস্ট: ${scope.labelBn}`,
    executive_summary: `${devRes.output.executive_summary} — একই সাথে QA/Tester Agent-এর মাধ্যমে সম্পূর্ণ রিগ্রেশন ও এজ-কেস টেস্ট চেকলিস্ট প্রস্তুত করা হয়েছে।`,
    action_items: [
      ...devRes.output.action_items.slice(0, 4),
      ...qaRes.output.action_items.slice(0, 4),
    ].slice(0, 8),
    risks_or_compliance_flags: [
      ...devRes.output.risks_or_compliance_flags,
      ...qaRes.output.risks_or_compliance_flags,
    ].slice(0, 8),
    deliverable_text: [
      `=== ১) Developer Agent: সিস্টেম অডিট ও টেকনিক্যাল স্পেক ===\n${devRes.output.deliverable_text}`,
      `\n=== ২) QA / Tester Agent: টেস্ট কেস ও রিলিজ চেকলিস্ট ===\n${qaRes.output.deliverable_text}`,
    ].join('\n'),
    recommended_next_agent: 'General Manager (রিলিজ প্রায়োরিটি অনুমোদন)',
    confidence_note:
      'Wasia World-এর বাস্তব রাউট, API, ওয়েবহুক ও ১৮-শিট আর্কিটেকচার ইনভেন্টরি অনুযায়ী চেইনড অডিট সম্পন্ন হয়েছে।',
    dev_qa_bundle: bundle,
  };

  const savedTask = await upsertAiTaskRecord({
    assigned_agent: 'developer_agent',
    department: 'tech_qa',
    triggered_by: `${params.actor.name} (${params.actor.email})`,
    input_summary: `[Dev + QA Chain · ${scope.labelBn}]${params.focusNote ? ` ${params.focusNote.slice(0, 120)}` : ''}`,
    output_json: JSON.stringify(consolidated),
    status: 'completed',
    approval_status: 'auto',
    tokens_or_cost_note: `2-agent Dev->QA chain | ${devRes.model} -> ${qaRes.model}`,
  });

  await recordAuditLog({
    actor_email: params.actor.email,
    actor_name: params.actor.name,
    action: 'ai_team.executive_dev_qa_chain',
    target: savedTask.id,
    summary: `Ran Dev -> QA Chained System Audit (${scope.id}).`,
  });

  return { task: savedTask, output: consolidated };
}
