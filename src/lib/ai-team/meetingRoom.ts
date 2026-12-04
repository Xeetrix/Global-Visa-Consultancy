import { GoogleGenAI, Type } from '@google/genai';
import {
  getAiTeamWorkspaceData,
  recordAuditLog,
  upsertAiTaskRecord,
} from '../dataStore';
import {
  filterLeadsForStaff,
  filterStudentsForStaff,
  hasPermission,
} from '../permissions';
import type { AiTaskRecord, Employee, PermissionKey } from '../types';
import {
  buildDepartmentLiveContext,
  type OperationalDataSnapshot,
} from './contextBuilder';
import {
  formatGeminiErrorBn,
  resolveGeminiModel,
  runGeminiStructuredAgent,
} from './geminiClient';
import { loadOperationalSnapshot, type PipelineActor } from './pipelines';
import {
  AI_AGENT_REGISTRY,
  buildAgentSystemInstruction,
  getAgentById,
  selectRelevantKnowledgeEntries,
  type AiAgentDefinition,
  type AiStructuredAgentOutput,
} from './registry';

export interface MeetingHumanParticipant {
  id: string;
  name: string;
  email: string;
  role: string;
  department: string;
  phone?: string;
  kind: 'staff' | 'calling_agent';
}

export interface MeetingMessage {
  id: string;
  senderType: 'human' | 'ai' | 'system';
  senderId: string;
  senderName: string;
  senderRole: string;
  content: string;
  createdAt: string;
  mentionedAgentIds?: string[];
  modelUsed?: string;
  actionHighlights?: string[];
  riskFlags?: string[];
}

export interface MeetingActionItem {
  id: string;
  ownerType: 'ai' | 'human';
  ownerId: string;
  ownerName: string;
  department: string;
  task: string;
  priority: 'high' | 'medium' | 'low';
  requiresApproval: boolean;
  note: string;
}

export interface MeetingMinutesData {
  generatedAt: string;
  generatedBy: string;
  title: string;
  executiveSummaryBn: string;
  keyDecisionsBn: string[];
  risksAndComplianceBn: string[];
  actionItems: MeetingActionItem[];
  nextMeetingRecommendationBn: string;
  requiresApproval: boolean;
  minutesTaskId?: string;
}

export interface HybridMeetingSession {
  id: string;
  title: string;
  agenda: string;
  status: 'active' | 'ended';
  createdAt: string;
  updatedAt: string;
  createdByName: string;
  createdByEmail: string;
  createdByRole: string;
  aiParticipants: string[];
  humanParticipants: MeetingHumanParticipant[];
  linkedLeadId?: string;
  linkedStudentId?: string;
  linkedCountry?: string;
  messages: MeetingMessage[];
  minutes?: MeetingMinutesData;
}

export interface HybridMeetingTaskEnvelope {
  kind: 'hybrid_meeting';
  session: HybridMeetingSession;
}

export const HYBRID_MEETING_PRESETS = [
  {
    id: 'executive_standup',
    labelBn: 'দৈনিক এক্সিকিউটিভ স্ট্যান্ডআপ',
    defaultTitleBn: 'দৈনিক অপারেশনস ও সেলস সমন্বয় মিটিং',
    defaultAgendaBn: 'আজকের নতুন লিড, কলিং কিউ অগ্রগতি, ভিসা ফাইল আপডেট, বকেয়া পেমেন্ট ও অগ্রাধিকার টাস্ক পর্যালোচনা।',
    agentIds: [
      'general_manager',
      'sales_marketing_manager',
      'calling_team_lead',
      'documentation_visa_manager',
      'finance_manager',
      'hr_manager',
    ],
  },
  {
    id: 'visa_compliance_review',
    labelBn: 'ভিসা ও কমপ্লায়েন্স বোর্ড',
    defaultTitleBn: 'ভিসা ফাইল অডিট ও কমপ্লায়েন্স রিভিউ',
    defaultAgendaBn: 'সক্রিয় ভিসা ফাইল, পাসপোর্ট মেয়াদ সতর্কতা, ফ্রড প্রিভেনশন এবং দূতাবাস সাবমিশন প্রস্তুতি যাচাই।',
    agentIds: [
      'general_manager',
      'documentation_visa_manager',
      'visa_counselor',
      'country_experts',
      'legal_compliance_agent',
      'visa_file_tracker',
    ],
  },
  {
    id: 'marketing_sales_growth',
    labelBn: 'মার্কেটিং ও লিড কনভার্সন',
    defaultTitleBn: 'সোশ্যাল ক্যাম্পেইন ও সেলস ক্লোজিং মিটিং',
    defaultAgendaBn: 'কনটেন্ট প্ল্যান, Meta লিড কোয়ালিটি, কলিং স্ক্রিপ্ট ও Sales Closer হ্যান্ডওভার উন্নয়ন।',
    agentIds: [
      'general_manager',
      'sales_marketing_manager',
      'social_media_manager',
      'calling_team_lead',
      'sales_closer',
      'main_receptionist',
    ],
  },
  {
    id: 'tech_automation_review',
    labelBn: 'টেক, সিকিউরিটি ও অটোমেশন',
    defaultTitleBn: 'সিস্টেম হেলথ, নিরাপত্তা ও অটোমেশন স্প্রিন্ট মিটিং',
    defaultAgendaBn: 'ওয়েবসাইট পারফরম্যান্স, Google Sheets/Meta ইন্টিগ্রেশন, RBAC নিরাপত্তা ও নতুন ফিচার রোডম্যাপ।',
    agentIds: [
      'general_manager',
      'developer_agent',
      'qa_tester_agent',
      'devops_security_agent',
      'automation_architect_agent',
    ],
  },
] as const;

export const MAX_MENTIONED_AGENTS_PER_TURN = 2;

const SENSITIVE_MINUTES_KEYWORDS =
  /payment|পেমেন্ট|বকেয়া|টাকা|refund|রিফান্ড|bkash|bank|ফিন্যান্স|commission|কমিশন|passport|পাসপোর্ট|fraud|ফ্রড|নকল|compliance|আইনি|embassy|অ্যাম্বাসি|publish|পাবলিশ|facebook|instagram|meta|security|সিকিউরিটি|rbac|password|secret/i;

export function isHybridMeetingTask(task: AiTaskRecord): boolean {
  if (!task) return false;
  if (task.id.startsWith('MTG-')) return true;
  if (task.input_summary.startsWith('[Hybrid Meeting]')) return true;
  if (task.output_json && task.output_json.includes('"kind":"hybrid_meeting"')) return true;
  return false;
}

export function parseMeetingFromTask(task: AiTaskRecord): HybridMeetingSession | null {
  if (!isHybridMeetingTask(task) || !task.output_json) return null;
  try {
    const parsed = JSON.parse(task.output_json) as Partial<HybridMeetingTaskEnvelope>;
    if (parsed.kind !== 'hybrid_meeting' || !parsed.session) return null;
    const s = parsed.session;
    return {
      id: s.id || task.id,
      title: String(s.title || 'Hybrid Meeting'),
      agenda: String(s.agenda || ''),
      status: s.status === 'ended' ? 'ended' : 'active',
      createdAt: s.createdAt || task.created_at,
      updatedAt: s.updatedAt || task.created_at,
      createdByName: String(s.createdByName || task.triggered_by || 'Admin'),
      createdByEmail: String(s.createdByEmail || ''),
      createdByRole: String(s.createdByRole || 'Admin'),
      aiParticipants: Array.isArray(s.aiParticipants) ? s.aiParticipants.map(String) : ['general_manager'],
      humanParticipants: Array.isArray(s.humanParticipants) ? s.humanParticipants : [],
      linkedLeadId: s.linkedLeadId ? String(s.linkedLeadId) : undefined,
      linkedStudentId: s.linkedStudentId ? String(s.linkedStudentId) : undefined,
      linkedCountry: s.linkedCountry ? String(s.linkedCountry) : undefined,
      messages: Array.isArray(s.messages) ? s.messages : [],
      minutes: s.minutes,
    };
  } catch {
    return null;
  }
}

export function extractMeetingsFromTasks(tasks: readonly AiTaskRecord[]): HybridMeetingSession[] {
  const meetings: HybridMeetingSession[] = [];
  for (const task of tasks) {
    const m = parseMeetingFromTask(task);
    if (m) meetings.push(m);
  }
  return meetings.sort((a, b) => (b.updatedAt || b.createdAt).localeCompare(a.updatedAt || a.createdAt));
}

export function canStaffAccessMeeting(
  meeting: HybridMeetingSession,
  actorEmail: string,
  actorRole: string,
  permissions: readonly PermissionKey[]
): boolean {
  if (actorRole === 'Super Admin') return true;
  if (hasPermission(permissions, ['ai_team.run_tasks', 'ai_team.approve_tasks'])) return true;
  if (!hasPermission(permissions, 'ai_team.view')) return false;

  const emailLower = actorEmail.trim().toLowerCase();
  if (meeting.createdByEmail.trim().toLowerCase() === emailLower) return true;
  return meeting.humanParticipants.some(
    (p) => p.email && p.email.trim().toLowerCase() === emailLower
  );
}

/**
 * Sanitizes Employee records for client-side Meeting Participant selector (never exposes pin_hash).
 */
export function buildHumanParticipantDirectory(employees: readonly Employee[]): MeetingHumanParticipant[] {
  const staffEntries: MeetingHumanParticipant[] = employees
    .filter((e) => e.status === 'Active')
    .map((e) => ({
      id: e.employee_id || e.email,
      name: e.full_name,
      email: e.email,
      role: e.role,
      department: e.department || 'Operations',
      phone: e.phone || '',
      kind: 'staff',
    }));

  const callingEntries: MeetingHumanParticipant[] = [
    {
      id: 'human_calling_1',
      name: 'Human Calling Agent 1',
      email: '',
      role: 'Calling Executive',
      department: 'Calling & Sales',
      kind: 'calling_agent',
    },
    {
      id: 'human_calling_2',
      name: 'Human Calling Agent 2',
      email: '',
      role: 'Calling Executive',
      department: 'Calling & Sales',
      kind: 'calling_agent',
    },
    {
      id: 'human_calling_3',
      name: 'Human Calling Agent 3',
      email: '',
      role: 'Calling Executive',
      department: 'Calling & Sales',
      kind: 'calling_agent',
    },
  ];

  return [...staffEntries, ...callingEntries];
}

const AGENT_MENTION_ALIASES: Record<string, string[]> = {
  general_manager: ['general manager', 'gm', 'coordinator', 'জেনারেল ম্যানেজার'],
  sales_marketing_manager: ['sales & marketing', 'sales marketing', 'marketing manager', 'সেলস ও মার্কেটিং'],
  social_media_manager: ['social media manager', 'social media', 'সোশ্যাল মিডিয়া ম্যানেজার'],
  researcher: ['researcher', 'রিসার্চার'],
  content_planner: ['content planner', 'কনটেন্ট প্ল্যানার'],
  writer: ['writer', 'কনটেন্ট রাইটার'],
  designer: ['designer', 'ডিজাইনার'],
  video_editor_main: ['video editor', 'ভিডিও এডিটর'],
  social_moderator: ['social moderator', 'moderator', 'মডারেটর'],
  calling_team_lead: ['calling team lead', 'calling lead', 'কলিং টিম লিড'],
  finance_manager: ['finance manager', 'finance', 'ফিন্যান্স ম্যানেজার', 'ফিন্যান্স'],
  hr_manager: ['hr manager', 'hr', 'এইচআর ম্যানেজার', 'এইচআর'],
  developer_agent: ['developer agent', 'developer', 'dev', 'ডেভেলপার'],
  qa_tester_agent: ['qa tester', 'qa', 'tester', 'কিউএ'],
  devops_security_agent: ['devops & security', 'devops', 'security guard', 'security', 'ডেভঅপস', 'সিকিউরিটি'],
  automation_architect_agent: ['automation architect', 'automation', 'অটোমেশন'],
  documentation_visa_manager: ['documentation & visa', 'visa manager', 'ডকুমেন্টেশন ও ভিসা'],
  visa_counselor: ['visa counselor', 'counselor', 'ভিসা কাউন্সেলর'],
  country_experts: ['country experts', 'country expert', 'কান্ট্রি এক্সপার্ট'],
  legal_compliance_agent: ['legal compliance', 'legal', 'compliance', 'লিগ্যাল', 'কমপ্লায়েন্স'],
  main_receptionist: ['main receptionist', 'receptionist', 'রিসেপশনিস্ট'],
  sales_closer: ['sales closer', 'closer', 'সেলস ক্লোজার'],
  visa_file_tracker: ['visa file tracker', 'file tracker', 'ভিসা ফাইল ট্র্যাকার'],
};

/**
 * Resolves @mentions or explicit specialist target against active meeting AI participants.
 * - General message (no @mention & no target) => ['general_manager'] (1 coordinator call)
 * - @mention / explicit target => up to MAX_MENTIONED_AGENTS_PER_TURN (2) specialist IDs
 */
export function resolveMeetingTargetAgents(
  messageText: string,
  activeAiParticipantIds: readonly string[],
  explicitTargetAgentId?: string
): {
  mode: 'coordinator' | 'mention';
  targetAgentIds: string[];
  truncatedCount: number;
} {
  const validParticipantSet = new Set(
    activeAiParticipantIds.filter((id) => Boolean(getAgentById(id)))
  );
  const found: string[] = [];

  if (explicitTargetAgentId && getAgentById(explicitTargetAgentId)) {
    found.push(explicitTargetAgentId);
  }

  const lower = (messageText || '').toLowerCase();
  if (lower.includes('@')) {
    // Check all known agents (preferring active meeting participants first)
    const orderedAgents = [
      ...AI_AGENT_REGISTRY.filter((a) => validParticipantSet.has(a.id)),
      ...AI_AGENT_REGISTRY.filter((a) => !validParticipantSet.has(a.id)),
    ];

    for (const agent of orderedAgents) {
      if (found.includes(agent.id)) continue;
      const candidates = [
        agent.id.toLowerCase(),
        agent.nameEn.toLowerCase(),
        agent.nameBn.toLowerCase(),
        ...(AGENT_MENTION_ALIASES[agent.id] || []),
      ];
      const matched = candidates.some((alias) => {
        if (!alias) return false;
        return lower.includes(`@${alias}`);
      });
      if (matched) {
        found.push(agent.id);
      }
    }
  }

  if (found.length === 0) {
    return {
      mode: 'coordinator',
      targetAgentIds: ['general_manager'],
      truncatedCount: 0,
    };
  }

  const capped = found.slice(0, MAX_MENTIONED_AGENTS_PER_TURN);
  return {
    mode: 'mention',
    targetAgentIds: capped,
    truncatedCount: Math.max(0, found.length - capped.length),
  };
}

/**
 * RBAC-scoped Operational Snapshot Filter.
 * Ensures sensitive Leads, Visa Files/Passports, Payments, and Attendance data are NEVER
 * injected into Gemini prompts unless the authenticated caller holds the corresponding permissions.
 */
export function filterSnapshotByPermissions(
  snapshot: OperationalDataSnapshot,
  actorEmail: string,
  permissions: readonly PermissionKey[]
): {
  scopedSnapshot: OperationalDataSnapshot;
  accessSummaryBn: string;
} {
  const scopedLeads = filterLeadsForStaff(snapshot.leads, actorEmail, permissions);
  const scopedStudents = filterStudentsForStaff(snapshot.students, actorEmail, permissions);

  const canSeeStudentPayments = hasPermission(permissions, [
    'finance.view_summary',
    'finance.student_payments_view',
  ]);
  const canSeePartnerLedger = hasPermission(permissions, [
    'finance.view_summary',
    'finance.partner_ledger_view',
  ]);
  const canSeeAttendance = hasPermission(permissions, 'attendance.view_all');
  const canSeeCalling = hasPermission(permissions, [
    'ai_team.calling_queue',
    'ai_team.run_tasks',
    'crm.view_all',
  ]);

  const scopedSnapshot: OperationalDataSnapshot = {
    countries: snapshot.countries,
    leads: scopedLeads,
    students: scopedStudents,
    payments: canSeeStudentPayments ? snapshot.payments : [],
    partnerLedger: canSeePartnerLedger ? snapshot.partnerLedger : [],
    employees: snapshot.employees.map((e) => ({ ...e, pin_hash: '' })),
    attendance: canSeeAttendance ? snapshot.attendance : [],
    aiTasks: snapshot.aiTasks.filter((t) => !isHybridMeetingTask(t)),
    callingQueue: canSeeCalling ? snapshot.callingQueue : [],
  };

  const scopes: string[] = [
    `লিড অ্যাক্সেস: ${hasPermission(permissions, 'crm.view_all') ? 'সকল' : hasPermission(permissions, 'crm.view_own') ? 'নিজস্ব' : 'সীমিত'} (${scopedLeads.length})`,
    `ভিসা ফাইল: ${hasPermission(permissions, 'students.view_all') ? 'সকল' : hasPermission(permissions, 'students.view_own') ? 'নিজস্ব' : 'সীমিত'} (${scopedStudents.length})`,
    `পেমেন্ট/ফিন্যান্স: ${canSeeStudentPayments ? 'অনুমোদিত' : 'গোপন/সীমিত'}`,
    `স্টাফ হাজিরা: ${canSeeAttendance ? 'অনুমোদিত' : 'সীমিত'}`,
  ];

  return {
    scopedSnapshot,
    accessSummaryBn: scopes.join(' · '),
  };
}

function makeMeetingId(): string {
  const stamp = new Date().toISOString().replace(/[-:TZ.]/g, '').slice(2, 14);
  const rand = Math.floor(100 + Math.random() * 900);
  return `MTG-${stamp}-${rand}`;
}

function makeMessageId(): string {
  return `MSG-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

async function persistMeetingSession(
  session: HybridMeetingSession,
  tokensNote = 'Hybrid Meeting Session'
): Promise<AiTaskRecord> {
  const envelope: HybridMeetingTaskEnvelope = {
    kind: 'hybrid_meeting',
    session,
  };
  const aiCount = session.aiParticipants.length;
  const humanCount = session.humanParticipants.length;
  const statusLabel = session.status === 'ended' ? 'সমাপ্ত' : 'চলমান';

  return upsertAiTaskRecord({
    id: session.id,
    assigned_agent: 'general_manager',
    department: 'executive',
    triggered_by: `${session.createdByName} (${session.createdByEmail})`,
    input_summary: `[Hybrid Meeting] ${session.title} (${statusLabel} · ${aiCount} AI + ${humanCount} Human)`,
    output_json: JSON.stringify(envelope),
    status: session.status === 'ended' ? 'completed' : 'running',
    approval_status: 'auto',
    tokens_or_cost_note: tokensNote,
    created_at: session.createdAt,
  });
}

export async function createHybridMeeting(params: {
  title: string;
  agenda?: string;
  aiParticipants: string[];
  humanParticipants: MeetingHumanParticipant[];
  linkedLeadId?: string;
  linkedStudentId?: string;
  linkedCountry?: string;
  actor: PipelineActor & { role: string };
}): Promise<{ meeting: HybridMeetingSession; task: AiTaskRecord }> {
  const cleanTitle = params.title.trim();
  if (cleanTitle.length < 3) {
    throw new Error('মিটিংয়ের শিরোনাম কমপক্ষে ৩ অক্ষরের হতে হবে।');
  }

  const validAi = Array.from(
    new Set(
      ['general_manager', ...params.aiParticipants].filter((id) => Boolean(getAgentById(id)))
    )
  );
  const cleanHumans = params.humanParticipants.slice(0, 20);
  const nowIso = new Date().toISOString();

  const aiNames = validAi
    .map((id) => getAgentById(id)?.nameEn || id)
    .join(', ');
  const humanNames = cleanHumans.map((h) => h.name).join(', ');

  const session: HybridMeetingSession = {
    id: makeMeetingId(),
    title: cleanTitle,
    agenda: (params.agenda || '').trim(),
    status: 'active',
    createdAt: nowIso,
    updatedAt: nowIso,
    createdByName: params.actor.name,
    createdByEmail: params.actor.email,
    createdByRole: params.actor.role,
    aiParticipants: validAi,
    humanParticipants: cleanHumans,
    linkedLeadId: params.linkedLeadId?.trim() || undefined,
    linkedStudentId: params.linkedStudentId?.trim() || undefined,
    linkedCountry: params.linkedCountry?.trim() || undefined,
    messages: [
      {
        id: makeMessageId(),
        senderType: 'system',
        senderId: 'system',
        senderName: 'Meeting Room',
        senderRole: 'System',
        content: `মিটিং শুরু হয়েছে। অংশগ্রহণকারী AI (${validAi.length}): ${aiNames}${
          humanNames ? ` · হিউম্যান স্টাফ (${cleanHumans.length}): ${humanNames}` : ''
        }। সাধারণ মেসেজে General Manager সমন্বিত উত্তর দেবেন; নির্দিষ্ট বিশেষজ্ঞের জন্য @mention ব্যবহার করুন।`,
        createdAt: nowIso,
      },
    ],
  };

  const task = await persistMeetingSession(session, 'Hybrid Meeting Started');

  await recordAuditLog({
    actor_email: params.actor.email,
    actor_name: params.actor.name,
    action: 'ai_team.meeting_created',
    target: session.id,
    summary: `Started Hybrid Meeting "${session.title}" with ${validAi.length} AI agents and ${cleanHumans.length} human staff.`,
  });

  return { meeting: session, task };
}

export async function updateHybridMeetingRoster(params: {
  meetingId: string;
  aiParticipants: string[];
  humanParticipants: MeetingHumanParticipant[];
  linkedLeadId?: string;
  linkedStudentId?: string;
  linkedCountry?: string;
  actor: PipelineActor;
}): Promise<{ meeting: HybridMeetingSession; task: AiTaskRecord }> {
  const workspace = await getAiTeamWorkspaceData();
  const rawTask = workspace.aiTasks.find((t) => t.id === params.meetingId);
  const existing = rawTask ? parseMeetingFromTask(rawTask) : null;
  if (!existing) {
    throw new Error('মিটিং সেশনটি খুঁজে পাওয়া যায়নি।');
  }

  const validAi = Array.from(
    new Set(
      ['general_manager', ...params.aiParticipants].filter((id) => Boolean(getAgentById(id)))
    )
  );
  const cleanHumans = params.humanParticipants.slice(0, 20);
  const nowIso = new Date().toISOString();

  const updated: HybridMeetingSession = {
    ...existing,
    updatedAt: nowIso,
    aiParticipants: validAi,
    humanParticipants: cleanHumans,
    linkedLeadId: params.linkedLeadId !== undefined ? params.linkedLeadId.trim() || undefined : existing.linkedLeadId,
    linkedStudentId:
      params.linkedStudentId !== undefined ? params.linkedStudentId.trim() || undefined : existing.linkedStudentId,
    linkedCountry:
      params.linkedCountry !== undefined ? params.linkedCountry.trim() || undefined : existing.linkedCountry,
    messages: [
      ...existing.messages,
      {
        id: makeMessageId(),
        senderType: 'system' as const,
        senderId: 'system',
        senderName: 'Roster Updated',
        senderRole: 'System',
        content: `${params.actor.name} পার্টিসিপ্যান্ট তালিকা আপডেট করেছেন (${validAi.length} AI এজেন্ট · ${cleanHumans.length} হিউম্যান স্টাফ)।`,
        createdAt: nowIso,
      },
    ].slice(-80),
  };

  const task = await persistMeetingSession(updated, 'Hybrid Meeting Roster Updated');

  await recordAuditLog({
    actor_email: params.actor.email,
    actor_name: params.actor.name,
    action: 'ai_team.meeting_roster_updated',
    target: updated.id,
    summary: `Updated roster for "${updated.title}" (${validAi.length} AI, ${cleanHumans.length} Human).`,
  });

  return { meeting: updated, task };
}

function formatRecentTranscript(messages: readonly MeetingMessage[], maxTurns = 14): string {
  return messages
    .filter((m) => m.senderType !== 'system')
    .slice(-maxTurns)
    .map((m) => {
      const label = m.senderType === 'human' ? `${m.senderName} (${m.senderRole})` : `AI ${m.senderName}`;
      return `[${label}]: ${m.content.slice(0, 900)}`;
    })
    .join('\n\n');
}

export async function postHybridMeetingMessage(params: {
  meetingId: string;
  message: string;
  mode: 'ai_assisted' | 'human_note';
  targetAgentId?: string;
  modelTier?: 'fast' | 'pro';
  includeLiveContext?: boolean;
  actor: PipelineActor & { role: string };
  permissions: readonly PermissionKey[];
}): Promise<{
  meeting: HybridMeetingSession;
  newMessages: MeetingMessage[];
  routedMode: 'human_note' | 'coordinator' | 'mention';
  truncatedMentions: number;
}> {
  const cleanMessage = params.message.trim();
  if (cleanMessage.length < 2) {
    throw new Error('অনুগ্রহ করে মিটিংয়ে পাঠানোর জন্য একটি বার্তা লিখুন।');
  }

  const workspace = await getAiTeamWorkspaceData();
  const rawTask = workspace.aiTasks.find((t) => t.id === params.meetingId);
  const existing = rawTask ? parseMeetingFromTask(rawTask) : null;
  if (!existing) {
    throw new Error('মিটিং সেশনটি খুঁজে পাওয়া যায়নি।');
  }
  if (!canStaffAccessMeeting(existing, params.actor.email, params.actor.role, params.permissions)) {
    throw new Error('এই মিটিং রুমে প্রবেশের অনুমতি আপনার নেই।');
  }
  if (existing.status === 'ended') {
    throw new Error('মিটিংটি সমাপ্ত হয়েছে। নতুন বার্তা দিতে আগে মিটিংটি রিজিউম করুন।');
  }

  const nowIso = new Date().toISOString();
  const routing =
    params.mode === 'human_note'
      ? { mode: 'coordinator' as const, targetAgentIds: [], truncatedCount: 0 }
      : resolveMeetingTargetAgents(cleanMessage, existing.aiParticipants, params.targetAgentId);

  const humanMsg: MeetingMessage = {
    id: makeMessageId(),
    senderType: 'human',
    senderId: params.actor.email,
    senderName: params.actor.name,
    senderRole: params.actor.role,
    content: cleanMessage,
    createdAt: nowIso,
    mentionedAgentIds:
      params.mode === 'ai_assisted' && routing.mode === 'mention'
        ? routing.targetAgentIds
        : undefined,
  };

  if (params.mode === 'human_note') {
    const updated: HybridMeetingSession = {
      ...existing,
      updatedAt: nowIso,
      messages: [...existing.messages, humanMsg].slice(-80),
    };
    await persistMeetingSession(updated, 'Human Note Recorded');
    return {
      meeting: updated,
      newMessages: [humanMsg],
      routedMode: 'human_note',
      truncatedMentions: 0,
    };
  }

  if (!hasPermission(params.permissions, 'ai_team.run_tasks')) {
    throw new Error(
      'AI এজেন্টকে প্রশ্ন করার জন্য ai_team.run_tasks পারমিশন প্রয়োজন। আপনি "হিউম্যান নোট" মোডে নিজের মন্তব্য যোগ করতে পারেন।'
    );
  }

  // Load & strictly RBAC-filter live operational data
  const fullSnapshot = await loadOperationalSnapshot();
  const { scopedSnapshot, accessSummaryBn } = filterSnapshotByPermissions(
    fullSnapshot,
    params.actor.email,
    params.permissions
  );

  // Ensure any @mentioned specialist is also added to the meeting roster if not already listed
  const nextAiRoster = Array.from(new Set([...existing.aiParticipants, ...routing.targetAgentIds]));
  const rosterNames = nextAiRoster
    .map((id) => getAgentById(id)?.nameEn || id)
    .join(', ');
  const humanRosterNames =
    existing.humanParticipants.map((h) => `${h.name} (${h.role})`).join(', ') || 'কেবল মিটিং হোস্ট';

  const priorTranscript = formatRecentTranscript(existing.messages, 14);
  const newAiMessages: MeetingMessage[] = [];
  const modelsUsed: string[] = [];

  for (const agentId of routing.targetAgentIds) {
    const agent = getAgentById(agentId) as AiAgentDefinition | undefined;
    if (!agent) continue;

    const liveCtx =
      params.includeLiveContext !== false
        ? buildDepartmentLiveContext(agent, scopedSnapshot, {
            leadId: existing.linkedLeadId,
            studentId: existing.linkedStudentId,
            country: existing.linkedCountry,
          })
        : { text: '' };

    const matchedKb = selectRelevantKnowledgeEntries(workspace.aiKnowledgeBase, {
      country: existing.linkedCountry,
      department: agent.department,
    });

    const isCoordinatorMode = routing.mode === 'coordinator' && agent.id === 'general_manager';
    const roleGuidanceBn = isCoordinatorMode
      ? `তুমি এখন Wasia World-এর Hybrid AI + Human Meeting Room-এর প্রধান সমন্বয়ক (General Manager AI Coordinator) হিসেবে কথা বলছ।
মিটিংয়ে উপস্থিত AI ডিপার্টমেন্টসমূহ: ${rosterNames}
মিটিংয়ে যুক্ত হিউম্যান স্টাফ: ${humanRosterNames}
নির্দেশনা: সব উপস্থিত ডিপার্টমেন্টের দৃষ্টিভঙ্গি একত্রে সমন্বয় করে সংক্ষিপ্ত, বাস্তবসম্মত ও সিদ্ধান্ত-সহায়ক বাংলা উত্তর দাও। কোনো অপ্রয়োজনীয় দীর্ঘ ভূমিকা লিখবে না। নির্দিষ্ট কোনো স্পেশালিস্টের গভীর মতামত দরকার হলে শেষে উল্লেখ করো কাকে @mention করা যেতে পারে।`
      : `তুমি এখন Wasia World-এর Hybrid AI + Human Meeting Room-এ সরাসরি @mention হওয়া বিশেষজ্ঞ (${agent.nameEn} / ${agent.nameBn}) হিসেবে উত্তর দিচ্ছ।
নির্দেশনা: তোমার নিজস্ব ডিপার্টমেন্টের বিশেষজ্ঞ জ্ঞান ও নিচের লাইভ অপারেশনাল ডেটার আলোকে সুনির্দিষ্ট, নির্ভুল ও কার্যকর বাংলা পরামর্শ দাও। কখনোই অনুমোদনহীনভাবে কোনো পেমেন্ট, ভিসা স্টেজ বা পাবলিক অ্যাকশন সম্পন্ন হয়েছে বলে দাবি করবে না।`;

    const systemInstruction = `${buildAgentSystemInstruction(agent, {
      knowledgeEntries: matchedKb,
    })}

=== Hybrid Meeting Room প্রোটোকল ===
${roleGuidanceBn}
নিরাপত্তা নীতিমালা: কলকারীর RBAC অনুমতি (${accessSummaryBn}) অনুযায়ী কেবল অনুমোদিত ডেটাই এখানে দেওয়া হয়েছে। গোপন বা অননুমোদিত ডেটা অনুমান করবে না।`;

    const userPrompt = `মিটিং শিরোনাম: ${existing.title}
মিটিং এজেন্ডা: ${existing.agenda || 'সাধারণ অপারেশনাল আলোচনা'}
${existing.linkedCountry ? `ফোকাস দেশ: ${existing.linkedCountry}\n` : ''}${
      existing.linkedStudentId ? `লিংকড ভিসা ফাইল: ${existing.linkedStudentId}\n` : ''
    }${existing.linkedLeadId ? `লিংকড CRM লিড: ${existing.linkedLeadId}\n` : ''}
${liveCtx.text ? `${liveCtx.text}\n\n` : ''}${
      priorTranscript ? `=== মিটিংয়ের পূর্ববর্তী আলোচনা ===\n${priorTranscript}\n\n` : ''
    }=== সর্বশেষ বার্তা (${params.actor.name} · ${params.actor.role}) ===
${cleanMessage}

এই মিটিং প্রেক্ষাপটে তোমার পরিচ্ছন্ন বাংলা উত্তর, মূল করণীয় ও প্রযোজ্য ঝুঁকি/সতর্কতা (যদি থাকে) দাও।`;

    const result = await runGeminiStructuredAgent({
      model: params.modelTier || agent.defaultModel,
      systemInstruction,
      userPrompt,
    });

    modelsUsed.push(`${agent.id}:${result.model}`);
    const bodyText =
      result.output.deliverable_text?.trim() ||
      result.output.executive_summary?.trim() ||
      'উত্তর প্রস্তুত করা হয়েছে।';

    newAiMessages.push({
      id: makeMessageId(),
      senderType: 'ai',
      senderId: agent.id,
      senderName: isCoordinatorMode ? `${agent.nameEn} (Coordinator)` : agent.nameEn,
      senderRole: agent.nameBn,
      content: bodyText,
      createdAt: new Date().toISOString(),
      modelUsed: result.model,
      actionHighlights: result.output.action_items.slice(0, 5),
      riskFlags: result.output.risks_or_compliance_flags.slice(0, 4),
    });
  }

  const updated: HybridMeetingSession = {
    ...existing,
    updatedAt: new Date().toISOString(),
    aiParticipants: nextAiRoster,
    messages: [...existing.messages, humanMsg, ...newAiMessages].slice(-80),
  };

  await persistMeetingSession(updated, `Meeting turn | ${modelsUsed.join(', ')}`);

  return {
    meeting: updated,
    newMessages: [humanMsg, ...newAiMessages],
    routedMode: routing.mode,
    truncatedMentions: routing.truncatedCount,
  };
}

const MINUTES_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: 'মিটিং মিনিটসের স্পষ্ট বাংলা শিরোনাম।',
    },
    executive_summary_bn: {
      type: Type.STRING,
      description: 'সম্পূর্ণ মিটিংয়ের ৩-৫ বাক্যের প্রাঞ্জল বাংলা কার্যনির্বাহী সারসংক্ষেপ।',
    },
    key_decisions_bn: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'মিটিংয়ে গৃহীত মূল সিদ্ধান্তগুলোর বাংলা তালিকা।',
    },
    risks_and_compliance_bn: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'পাসপোর্ট, ভিসা কমপ্লায়েন্স, পেমেন্ট, নিরাপত্তা বা অপারেশনাল ঝুঁকির তালিকা।',
    },
    action_items: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          owner_type: {
            type: Type.STRING,
            description: '"ai" অথবা "human"',
          },
          owner_id: {
            type: Type.STRING,
            description:
              'AI এজেন্ট হলে বৈধ agent id (যেমন developer_agent, visa_counselor, finance_manager, devops_security_agent) অথবা হিউম্যান হলে নাম/ইমেইল।',
          },
          owner_name: {
            type: Type.STRING,
            description: 'দায়িত্বপ্রাপ্ত AI এজেন্ট বা হিউম্যান স্টাফের নাম।',
          },
          department: {
            type: Type.STRING,
            description: 'সংশ্লিষ্ট ডিপার্টমেন্ট (যেমন Sales & Marketing, Visa & Compliance, Tech & Engineering, Finance, HR)।',
          },
          task: {
            type: Type.STRING,
            description: 'সুনির্দিষ্ট বাস্তবায়নযোগ্য করণীয় (বাংলায়)।',
          },
          priority: {
            type: Type.STRING,
            description: '"high", "medium", অথবা "low"',
          },
          requires_approval: {
            type: Type.BOOLEAN,
            description: 'ফিন্যান্স, কমপ্লায়েন্স, সিকিউরিটি বা পাবলিক পাবলিশিং হলে true।',
          },
          note: {
            type: Type.STRING,
            description: 'সংক্ষিপ্ত সময়সীমা বা বাস্তবায়ন নোট (বাংলায়)।',
          },
        },
        required: [
          'owner_type',
          'owner_id',
          'owner_name',
          'department',
          'task',
          'priority',
          'requires_approval',
          'note',
        ],
      },
    },
    next_meeting_recommendation_bn: {
      type: Type.STRING,
      description: 'পরবর্তী ফলো-আপ মিটিংয়ের প্রস্তাবিত এজেন্ডা বা সময় (বাংলায়)।',
    },
  },
  required: [
    'title',
    'executive_summary_bn',
    'key_decisions_bn',
    'risks_and_compliance_bn',
    'action_items',
    'next_meeting_recommendation_bn',
  ],
};

export async function endMeetingAndGenerateMinutes(params: {
  meetingId: string;
  actor: PipelineActor & { role: string };
  permissions: readonly PermissionKey[];
}): Promise<{
  meeting: HybridMeetingSession;
  minutes: MeetingMinutesData;
  minutesTask: AiTaskRecord;
}> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      'সার্ভারে GEMINI_API_KEY কনফিগার করা নেই। Meeting Minutes তৈরি করতে GEMINI_API_KEY সেট করুন।'
    );
  }

  const workspace = await getAiTeamWorkspaceData();
  const rawTask = workspace.aiTasks.find((t) => t.id === params.meetingId);
  const existing = rawTask ? parseMeetingFromTask(rawTask) : null;
  if (!existing) {
    throw new Error('মিটিং সেশনটি খুঁজে পাওয়া যায়নি।');
  }

  const transcript = existing.messages
    .filter((m) => m.senderType !== 'system')
    .map((m) => `[${m.senderType === 'human' ? 'Human' : 'AI'} · ${m.senderName} (${m.senderRole})]: ${m.content}`)
    .join('\n\n');

  if (!transcript.trim()) {
    throw new Error('মিটিংয়ে এখনো কোনো আলোচনা হয়নি। অন্তত একটি বার্তা আদান-প্রদানের পর Minutes তৈরি করুন।');
  }

  const aiRosterCatalog = existing.aiParticipants
    .map((id) => {
      const a = getAgentById(id);
      return a ? `${a.id} (${a.nameEn} / ${a.nameBn})` : id;
    })
    .join(', ');
  const humanRosterCatalog =
    existing.humanParticipants.map((h) => `${h.name} (${h.role}${h.email ? ` · ${h.email}` : ''})`).join(', ') ||
    `${params.actor.name} (${params.actor.role})`;

  const resolved = resolveGeminiModel('pro', 'pro');
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const startedAt = Date.now();
  let response;
  try {
    response = await ai.models.generateContent({
      model: resolved.modelId,
      contents: `মিটিং শিরোনাম: ${existing.title}
মিটিং এজেন্ডা: ${existing.agenda || 'সাধারণ অপারেশনাল মিটিং'}
অংশগ্রহণকারী AI এজেন্টসমূহ (সঠিক owner_id ব্যবহার করবে): ${aiRosterCatalog}
অংশগ্রহণকারী হিউম্যান স্টাফ: ${humanRosterCatalog}

=== সম্পূর্ণ মিটিং ট্রান্সক্রিপ্ট ===
${transcript.slice(0, 14000)}

উপরের সম্পূর্ণ আলোচনা বিশ্লেষণ করে Wasia World-এর CEO-র জন্য পরিচ্ছন্ন, নির্ভুল বাংলা "Meeting Minutes ও Action Items" প্রস্তুত করো।
নীতিমালা:
- প্রতিটি Action Item-এ অবশ্যই বাস্তব ও উপযুক্ত owner_id বসাবে (AI হলে উপরের বৈধ agent_id যেমন developer_agent, devops_security_agent, visa_counselor, finance_manager ইত্যাদি)।
- পেমেন্ট, বকেয়া, পাসপোর্ট/ফ্রড কমপ্লায়েন্স, সিকিউরিটি কনফিগ বা পাবলিক সোশ্যাল পাবলিশিং-সংশ্লিষ্ট যেকোনো Action Item-এ requires_approval: true রাখবে।
- কোনো মনগড়া ভিসা গ্যারান্টি বা মিথ্যা তথ্য লিখবে না।`,
      config: {
        systemInstruction:
          'তুমি Wasia World-এর General Manager (AI Coordinator)। তুমি মিটিংয়ের সম্পূর্ণ আলোচনা থেকে এক্সিকিউটিভ মানের বাংলা Meeting Minutes এবং স্পষ্ট Action Items তৈরি করো।',
        responseMimeType: 'application/json',
        responseSchema: MINUTES_RESPONSE_SCHEMA,
      },
    });
  } catch (err) {
    throw new Error(formatGeminiErrorBn(err, resolved.modelId));
  }

  const durationMs = Date.now() - startedAt;
  const rawText = (response.text || '').trim();
  if (!rawText) {
    throw new Error('Meeting Minutes তৈরিতে Gemini API থেকে ফাঁকা উত্তর এসেছে। আবার চেষ্টা করুন।');
  }

  let parsed: {
    title?: string;
    executive_summary_bn?: string;
    key_decisions_bn?: string[];
    risks_and_compliance_bn?: string[];
    action_items?: Array<{
      owner_type?: string;
      owner_id?: string;
      owner_name?: string;
      department?: string;
      task?: string;
      priority?: string;
      requires_approval?: boolean;
      note?: string;
    }>;
    next_meeting_recommendation_bn?: string;
  };
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('Meeting Minutes JSON পার্স করা যায়নি। অনুগ্রহ করে পুনরায় চেষ্টা করুন।');
  }

  const actionItems: MeetingActionItem[] = Array.isArray(parsed.action_items)
    ? parsed.action_items.map((item, idx) => {
        const rawOwnerType = String(item.owner_type || '').toLowerCase();
        const ownerId = String(item.owner_id || '').trim();
        const matchedAgent = getAgentById(ownerId);
        const ownerType: 'ai' | 'human' =
          matchedAgent || rawOwnerType === 'ai' ? 'ai' : 'human';
        const prioRaw = String(item.priority || 'medium').toLowerCase();
        const priority: 'high' | 'medium' | 'low' =
          prioRaw === 'high' ? 'high' : prioRaw === 'low' ? 'low' : 'medium';
        const taskText = String(item.task || '').trim();
        const needsGate =
          Boolean(item.requires_approval) ||
          Boolean(matchedAgent?.requiresApproval) ||
          SENSITIVE_MINUTES_KEYWORDS.test(taskText);

        return {
          id: `ACT-${idx + 1}`,
          ownerType,
          ownerId: matchedAgent ? matchedAgent.id : ownerId || 'general_manager',
          ownerName: String(item.owner_name || matchedAgent?.nameEn || 'General Manager'),
          department: String(item.department || 'Executive'),
          task: taskText || 'ফলো-আপ অ্যাকশন পর্যালোচনা',
          priority,
          requiresApproval: needsGate,
          note: String(item.note || ''),
        };
      })
    : [];

  const requiresApproval =
    actionItems.some((a) => a.requiresApproval) ||
    SENSITIVE_MINUTES_KEYWORDS.test(
      `${parsed.executive_summary_bn || ''} ${(parsed.risks_and_compliance_bn || []).join(' ')}`
    );

  const deliverableLines = [
    `=== Meeting Minutes: ${parsed.title || existing.title} ===`,
    `তারিখ: ${new Date().toISOString().slice(0, 10)} · মিটিং আইডি: ${existing.id}`,
    `অংশগ্রহণকারী AI: ${existing.aiParticipants.map((id) => getAgentById(id)?.nameEn || id).join(', ')}`,
    `অংশগ্রহণকারী হিউম্যান: ${existing.humanParticipants.map((h) => h.name).join(', ') || params.actor.name}`,
    '',
    `১) কার্যনির্বাহী সারসংক্ষেপ:\n${parsed.executive_summary_bn || ''}`,
    '',
    `২) মূল সিদ্ধান্তসমূহ:\n${(parsed.key_decisions_bn || []).map((d, i) => `${i + 1}. ${d}`).join('\n') || 'উল্লেখযোগ্য সিদ্ধান্ত নেই।'}`,
    '',
    `৩) Action Items:\n${actionItems
      .map(
        (a, i) =>
          `${i + 1}. [${a.priority.toUpperCase()}] ${a.ownerName} (${a.department}): ${a.task}${
            a.note ? ` — নোট: ${a.note}` : ''
          }${a.requiresApproval ? ' [অনুমোদন প্রয়োজন]' : ''}`
      )
      .join('\n')}`,
    '',
    parsed.risks_and_compliance_bn?.length
      ? `৪) ঝুঁকি ও কমপ্লায়েন্স সতর্কতা:\n${parsed.risks_and_compliance_bn.map((r) => `- ${r}`).join('\n')}`
      : '',
    '',
    parsed.next_meeting_recommendation_bn
      ? `৫) পরবর্তী ফলো-আপ:\n${parsed.next_meeting_recommendation_bn}`
      : '',
  ]
    .filter(Boolean)
    .join('\n');

  const structuredMinutesOutput: AiStructuredAgentOutput & {
    meeting_minutes_bundle: MeetingMinutesData;
  } = {
    title: String(parsed.title || `Meeting Minutes: ${existing.title}`),
    executive_summary: String(parsed.executive_summary_bn || ''),
    action_items: actionItems.map((a) => `${a.ownerName} (${a.department}): ${a.task}`),
    risks_or_compliance_flags: Array.isArray(parsed.risks_and_compliance_bn)
      ? parsed.risks_and_compliance_bn.map(String)
      : [],
    deliverable_text: deliverableLines,
    recommended_next_agent: actionItems.find((a) => a.ownerType === 'ai')?.ownerName || 'General Manager',
    confidence_note: requiresApproval
      ? 'এই মিটিং মিনিটসে সংবেদনশীল ফিন্যান্স/কমপ্লায়েন্স/সিকিউরিটি অ্যাকশন থাকায় অ্যাডমিন অ্যাপ্রুভাল বাধ্যতামূলক।'
      : 'সম্পূর্ণ মিটিং ট্রান্সক্রিপ্টের ভিত্তিতে General Manager কর্তৃক প্রস্তুতকৃত।',
    meeting_minutes_bundle: {
      generatedAt: new Date().toISOString(),
      generatedBy: `${params.actor.name} (${params.actor.email})`,
      title: String(parsed.title || `Meeting Minutes: ${existing.title}`),
      executiveSummaryBn: String(parsed.executive_summary_bn || ''),
      keyDecisionsBn: Array.isArray(parsed.key_decisions_bn)
        ? parsed.key_decisions_bn.map(String)
        : [],
      risksAndComplianceBn: Array.isArray(parsed.risks_and_compliance_bn)
        ? parsed.risks_and_compliance_bn.map(String)
        : [],
      actionItems,
      nextMeetingRecommendationBn: String(parsed.next_meeting_recommendation_bn || ''),
      requiresApproval,
    },
  };

  const minutesTask = await upsertAiTaskRecord({
    assigned_agent: 'general_manager',
    department: 'executive',
    triggered_by: `${params.actor.name} (${params.actor.email})`,
    input_summary: `[Meeting Minutes · ${existing.id}] ${existing.title} (${actionItems.length} Action Items)`,
    output_json: JSON.stringify(structuredMinutesOutput),
    status: requiresApproval ? 'needs_approval' : 'completed',
    approval_status: requiresApproval ? 'pending' : 'auto',
    tokens_or_cost_note: `Meeting Minutes | ${resolved.modelId} | ${(durationMs / 1000).toFixed(1)}s`,
  });

  const finalMinutes: MeetingMinutesData = {
    ...structuredMinutesOutput.meeting_minutes_bundle,
    minutesTaskId: minutesTask.id,
  };

  const endedMeeting: HybridMeetingSession = {
    ...existing,
    status: 'ended',
    updatedAt: new Date().toISOString(),
    minutes: finalMinutes,
    messages: [
      ...existing.messages,
      {
        id: makeMessageId(),
        senderType: 'system' as const,
        senderId: 'system',
        senderName: 'Meeting Ended',
        senderRole: 'System',
        content: `মিটিং সমাপ্ত হয়েছে এবং General Manager ${actionItems.length}টি Action Item-সহ Meeting Minutes তৈরি করেছেন (টাস্ক আইডি: ${minutesTask.id})।`,
        createdAt: new Date().toISOString(),
      },
    ].slice(-80),
  };

  await persistMeetingSession(endedMeeting, `Meeting Ended | Minutes: ${minutesTask.id}`);

  await recordAuditLog({
    actor_email: params.actor.email,
    actor_name: params.actor.name,
    action: 'ai_team.meeting_minutes_generated',
    target: minutesTask.id,
    summary: `Ended Hybrid Meeting "${existing.title}" (${existing.id}) and saved ${actionItems.length} action items${
      requiresApproval ? ' (needs_approval)' : ''
    }.`,
  });

  return {
    meeting: endedMeeting,
    minutes: finalMinutes,
    minutesTask,
  };
}

export async function reopenHybridMeeting(params: {
  meetingId: string;
  actor: PipelineActor;
}): Promise<{ meeting: HybridMeetingSession }> {
  const workspace = await getAiTeamWorkspaceData();
  const rawTask = workspace.aiTasks.find((t) => t.id === params.meetingId);
  const existing = rawTask ? parseMeetingFromTask(rawTask) : null;
  if (!existing) {
    throw new Error('মিটিং সেশনটি খুঁজে পাওয়া যায়নি।');
  }
  const nowIso = new Date().toISOString();
  const reopened: HybridMeetingSession = {
    ...existing,
    status: 'active',
    updatedAt: nowIso,
    messages: [
      ...existing.messages,
      {
        id: makeMessageId(),
        senderType: 'system' as const,
        senderId: 'system',
        senderName: 'Meeting Resumed',
        senderRole: 'System',
        content: `${params.actor.name} ফলো-আপ আলোচনার জন্য মিটিংটি পুনরায় চালু করেছেন।`,
        createdAt: nowIso,
      },
    ].slice(-80),
  };
  await persistMeetingSession(reopened, 'Hybrid Meeting Resumed');
  return { meeting: reopened };
}
