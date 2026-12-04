import {
  getAdminBundle,
  getAiTeamWorkspaceData,
  recordAuditLog,
  upsertAiTaskRecord,
} from '../dataStore';
import { getSocialIntegrationStatus } from '../metaPublisher';
import type { AiTaskRecord } from '../types';
import {
  DEV_QA_AUDIT_SCOPES,
  SYSTEM_ARCHITECTURE_INVENTORY_BN,
  type DevQaAuditScopeId,
} from './executiveOps';
import {
  getConfiguredGeminiModels,
  isGeminiConfigured,
  pingGeminiModel,
  runGeminiStructuredAgent,
} from './geminiClient';
import { isAutoTriageEnabled, loadOperationalSnapshot, type PipelineActor } from './pipelines';
import {
  buildAgentSystemInstruction,
  getAgentById,
  selectRelevantKnowledgeEntries,
  type AiStructuredAgentOutput,
} from './registry';

export type TechAuditScopeId =
  | DevQaAuditScopeId
  | 'security_rbac'
  | 'automation_integrations';

export interface TechScopeDefinition {
  id: TechAuditScopeId;
  labelBn: string;
  summaryBn: string;
}

export const TECH_AUDIT_SCOPES: TechScopeDefinition[] = [
  ...DEV_QA_AUDIT_SCOPES,
  {
    id: 'security_rbac',
    labelBn: 'RBAC, সিক্রেট ও ডেটা প্রাইভেসি সিকিউরিটি',
    summaryBn: 'অ্যাডমিন পারমিশন ম্যাট্রিক্স, পাসপোর্ট/পেমেন্ট প্রাইভেসি, HMAC ওয়েবহুক ও API নিরাপত্তা অডিট।',
  },
  {
    id: 'automation_integrations',
    labelBn: 'Sheets, Meta, WhatsApp ও Calling অটোমেশন',
    summaryBn: 'Google Sheets ১৮-ট্যাব সিঙ্ক, Auto-Triage, Calling Queue ও Meta পাবলিশ পাইপলাইন অপ্টিমাইজেশন।',
  },
];

export interface TechIncidentEntry {
  id: string;
  source: 'ai_task' | 'audit_log';
  title: string;
  detail: string;
  timestamp: string;
  severity: 'error' | 'warning';
}

export interface TechDiagnosticsReport {
  checkedAt: string;
  sheets: {
    connected: boolean;
    latencyMs: number;
    statusLabelBn: string;
    counts: {
      countries: number;
      leads: number;
      students: number;
      payments: number;
      partnerLedger: number;
      employees: number;
      attendance: number;
      aiTasks: number;
      callingQueue: number;
      knowledgeBase: number;
      auditLogs: number;
    };
  };
  gemini: {
    configured: boolean;
    fastModel: string;
    proModel: string;
    defaultModel: string;
    ping?: {
      ok: boolean;
      model: string;
      durationMs: number;
      messageBn: string;
    };
  };
  integrations: {
    facebookConfigured: boolean;
    instagramConfigured: boolean;
    webhookConfigured: boolean;
    autoTriageEnabled: boolean;
  };
  healthSummary: {
    pendingApprovalsCount: number;
    failedAiTasksCount: number;
    openIncidentsCount: number;
    overallStatus: 'healthy' | 'attention' | 'degraded';
    overallLabelBn: string;
  };
  recentIncidents: TechIncidentEntry[];
}

export interface DevQaSecurityBundle {
  pipeline: 'dev_qa_security_chain';
  scopeId: TechAuditScopeId;
  scopeLabelBn: string;
  focusNote: string;
  developer_output: AiStructuredAgentOutput;
  qa_output: AiStructuredAgentOutput;
  security_output: AiStructuredAgentOutput;
}

function extractTaskErrorMessage(task: AiTaskRecord): string {
  if (!task.output_json) return 'অজানা এরর';
  try {
    const obj = JSON.parse(task.output_json) as { error?: string; executive_summary?: string };
    return String(obj.error || obj.executive_summary || task.output_json.slice(0, 220));
  } catch {
    return task.output_json.slice(0, 220);
  }
}

/**
 * Real server-side Tech Diagnostics probe (zero fake/hallucinated metrics).
 */
export async function runLiveTechDiagnostics(params: {
  runGeminiPing?: boolean;
  preloaded?: {
    bundle: Awaited<ReturnType<typeof getAdminBundle>>;
    workspace: Awaited<ReturnType<typeof getAiTeamWorkspaceData>>;
    latencyMs: number;
  };
}): Promise<TechDiagnosticsReport> {
  let bundle: Awaited<ReturnType<typeof getAdminBundle>>;
  let workspace: Awaited<ReturnType<typeof getAiTeamWorkspaceData>>;
  let latencyMs: number;

  if (params.preloaded) {
    bundle = params.preloaded.bundle;
    workspace = params.preloaded.workspace;
    latencyMs = params.preloaded.latencyMs;
  } else {
    const startedAt = Date.now();
    [bundle, workspace] = await Promise.all([
      getAdminBundle(),
      getAiTeamWorkspaceData(),
    ]);
    latencyMs = Date.now() - startedAt;
  }

  const geminiModels = getConfiguredGeminiModels();
  const geminiConfigured = isGeminiConfigured();
  const metaStatus = getSocialIntegrationStatus();
  const autoTriageEnabled = isAutoTriageEnabled(bundle.settings);

  const pingResult = params.runGeminiPing ? await pingGeminiModel('fast') : undefined;

  const failedTasks = workspace.aiTasks.filter((t) => t.status === 'failed');
  const pendingApprovalsCount = workspace.aiTasks.filter(
    (t) => t.status === 'needs_approval' || t.approval_status === 'pending'
  ).length;

  const auditLogs = bundle.auditLogs || [];
  const warningAuditEntries = auditLogs.filter((log) =>
    /error|fail|denied|reject|blocked|invalid|warn/i.test(`${log.action} ${log.summary}`)
  );

  const recentIncidents: TechIncidentEntry[] = [
    ...failedTasks.slice(0, 8).map((t) => ({
      id: t.id,
      source: 'ai_task' as const,
      title: `ফেইল্ড AI টাস্ক: ${t.assigned_agent} (${t.id})`,
      detail: `${t.input_summary} — ${extractTaskErrorMessage(t)}`,
      timestamp: t.created_at,
      severity: 'error' as const,
    })),
    ...warningAuditEntries.slice(0, 6).map((log) => ({
      id: log.audit_id || `AUD-${log.created_at}`,
      source: 'audit_log' as const,
      title: `অডিট সতর্কতা: ${log.action}`,
      detail: `${log.summary} (${log.actor_name || log.actor_email})`,
      timestamp: log.created_at,
      severity: /fail|error|denied/i.test(log.action) ? ('error' as const) : ('warning' as const),
    })),
  ]
    .sort((a, b) => (b.timestamp || '').localeCompare(a.timestamp || ''))
    .slice(0, 10);

  let overallStatus: 'healthy' | 'attention' | 'degraded' = 'healthy';
  let overallLabelBn = 'সিস্টেম স্বাভাবিক ও সচল';

  if (!geminiConfigured || (pingResult && !pingResult.ok)) {
    overallStatus = 'degraded';
    overallLabelBn = 'AI সংযোগ যাচাই প্রয়োজন';
  } else if (!workspace.connected || failedTasks.length > 0) {
    overallStatus = 'attention';
    overallLabelBn = !workspace.connected
      ? 'Google Sheets ফলব্যাক/ডেমো মোডে চলছে'
      : `${failedTasks.length}টি ফেইল্ড টাস্ক পর্যালোচনা প্রয়োজন`;
  }

  return {
    checkedAt: new Date().toISOString(),
    sheets: {
      connected: workspace.connected,
      latencyMs,
      statusLabelBn: workspace.connected
        ? `লাইভ Google Sheets সিঙ্ক সচল (${latencyMs}ms)`
        : `লোকাল ফলব্যাক মোড (${latencyMs}ms)`,
      counts: {
        countries: bundle.countries.length,
        leads: bundle.leads.length,
        students: bundle.students.length,
        payments: bundle.payments.length,
        partnerLedger: bundle.partnerLedger.length,
        employees: bundle.employees.length,
        attendance: bundle.attendance.length,
        aiTasks: workspace.aiTasks.length,
        callingQueue: workspace.callingQueue.length,
        knowledgeBase: workspace.aiKnowledgeBase.length,
        auditLogs: auditLogs.length,
      },
    },
    gemini: {
      configured: geminiConfigured,
      fastModel: geminiModels.fastModel,
      proModel: geminiModels.proModel,
      defaultModel: geminiModels.defaultModel,
      ping: pingResult,
    },
    integrations: {
      facebookConfigured: metaStatus.facebookConfigured,
      instagramConfigured: metaStatus.instagramConfigured,
      webhookConfigured: metaStatus.webhookConfigured,
      autoTriageEnabled,
    },
    healthSummary: {
      pendingApprovalsCount,
      failedAiTasksCount: failedTasks.length,
      openIncidentsCount: recentIncidents.length,
      overallStatus,
      overallLabelBn,
    },
    recentIncidents,
  };
}

/**
 * 1-Click AI Root-Cause Analysis for a failed AI task or audit warning.
 */
export async function analyzeTechIncidentWithAi(params: {
  incidentTitle: string;
  incidentDetail: string;
  actor: PipelineActor;
}): Promise<{ task: AiTaskRecord; output: AiStructuredAgentOutput }> {
  const [diagnostics, aiWorkspace] = await Promise.all([
    runLiveTechDiagnostics({ runGeminiPing: false }),
    getAiTeamWorkspaceData(),
  ]);

  const devopsAgent = getAgentById('devops_security_agent') || getAgentById('developer_agent')!;
  const kbEntries = selectRelevantKnowledgeEntries(aiWorkspace.aiKnowledgeBase, {
    department: 'tech_qa',
  });

  const userPrompt = `${SYSTEM_ARCHITECTURE_INVENTORY_BN}

=== লাইভ সিস্টেম ডায়াগনস্টিকস ===
- Google Sheets সিঙ্ক: ${diagnostics.sheets.statusLabelBn}
- Gemini মডেল: fast=${diagnostics.gemini.fastModel}, pro=${diagnostics.gemini.proModel} (configured=${diagnostics.gemini.configured})
- Meta ইন্টিগ্রেশন: FB=${diagnostics.integrations.facebookConfigured}, IG=${diagnostics.integrations.instagramConfigured}, Webhook=${diagnostics.integrations.webhookConfigured}
- ফেইল্ড AI টাস্ক: ${diagnostics.healthSummary.failedAiTasksCount}টি

=== বিশ্লেষণযোগ্য এরর / ইনসিডেন্ট ===
শিরোনাম: ${params.incidentTitle}
বিস্তারিত: ${params.incidentDetail}

এই সমস্যার জন্য বাংলায় একটি পরিষ্কার, প্র্যাকটিক্যাল "Root-Cause Analysis ও সমাধান গাইড" তৈরি করো:
১) সম্ভাব্য মূল কারণ (Root Cause)।
২) তাৎক্ষণিক নিরাপদ সমাধান ধাপ (কোনো ডেটা বা বিদ্যমান ফিচার না ভেঙে)।
৩) ভবিষ্যতে এই এরর প্রতিরোধের মনিটরিং ও QA চেক।`;

  const result = await runGeminiStructuredAgent({
    model: 'pro',
    systemInstruction: buildAgentSystemInstruction(devopsAgent, { knowledgeEntries: kbEntries }),
    userPrompt,
  });

  const savedTask = await upsertAiTaskRecord({
    assigned_agent: devopsAgent.id,
    department: 'tech_qa',
    triggered_by: `${params.actor.name} (${params.actor.email})`,
    input_summary: `[Tech Root-Cause] ${params.incidentTitle.slice(0, 120)}`,
    output_json: result.rawJson,
    status: 'completed',
    approval_status: 'auto',
    tokens_or_cost_note: `Tech Incident Analysis | ${result.tokensOrCostNote}`,
  });

  await recordAuditLog({
    actor_email: params.actor.email,
    actor_name: params.actor.name,
    action: 'ai_team.tech_incident_analysis',
    target: savedTask.id,
    summary: `Analyzed Tech incident "${params.incidentTitle}".`,
  });

  return { task: savedTask, output: result.output };
}

/**
 * 3-Stage Engineering Chain: Developer Agent -> QA Tester Agent -> DevOps & Security Guard.
 * Enforces Human-in-the-Loop (`needs_approval`) because security/architecture recommendations
 * require Super Admin sign-off before execution.
 */
export async function runDevQaSecurityAuditChain(params: {
  scopeId: TechAuditScopeId;
  focusNote?: string;
  actor: PipelineActor;
}): Promise<{
  task: AiTaskRecord;
  output: AiStructuredAgentOutput & { dev_qa_security_bundle: DevQaSecurityBundle };
}> {
  const [snapshot, aiWorkspace, diagnostics] = await Promise.all([
    loadOperationalSnapshot(),
    getAiTeamWorkspaceData(),
    runLiveTechDiagnostics({ runGeminiPing: false }),
  ]);

  const scope =
    TECH_AUDIT_SCOPES.find((s) => s.id === params.scopeId) || TECH_AUDIT_SCOPES[0];
  const devAgent = getAgentById('developer_agent')!;
  const qaAgent = getAgentById('qa_tester_agent')!;
  const secAgent = getAgentById('devops_security_agent')!;
  const kbEntries = selectRelevantKnowledgeEntries(aiWorkspace.aiKnowledgeBase, {
    department: 'tech_qa',
  });

  const liveRuntimeSummary = `বর্তমান লাইভ সিস্টেম অবস্থা: ${diagnostics.sheets.statusLabelBn} · সক্রিয় দেশ ${snapshot.countries.filter((c) => c.status === 'Active').length}টি, CRM লিড ${snapshot.leads.length}টি, ভিসা ফাইল ${snapshot.students.length}টি, পেমেন্ট ${snapshot.payments.length}টি, AI টাস্ক ${snapshot.aiTasks.length}টি (ফেইল্ড: ${diagnostics.healthSummary.failedAiTasksCount}), কলিং কিউ ${snapshot.callingQueue.length}টি, Gemini মডেল: ${diagnostics.gemini.fastModel} / ${diagnostics.gemini.proModel}।`;

  // Stage 1: Developer Agent
  const devRes = await runGeminiStructuredAgent({
    model: 'pro',
    systemInstruction: buildAgentSystemInstruction(devAgent, { knowledgeEntries: kbEntries }),
    userPrompt: `${SYSTEM_ARCHITECTURE_INVENTORY_BN}

${liveRuntimeSummary}

অডিট স্কোপ: ${scope.labelBn} (${scope.summaryBn})
${params.focusNote ? `অ্যাডমিন / মিটিং থেকে প্রাপ্ত নির্দিষ্ট ফোকাস: ${params.focusNote}` : ''}

Wasia World-এর বাস্তব আর্কিটেকচার বিশ্লেষণ করে বাংলায় একটি প্রোডাকশন-মানের "Developer Architecture, Bug Audit & Implementation Spec" তৈরি করো:
১) সম্ভাব্য বাগ, পারফরম্যান্স বটলনেক ও স্কিমা-নিরাপদ উন্নতির প্রস্তাব।
২) ধাপভিত্তিক বাস্তবায়ন পরিকল্পনা (কোনো বিদ্যমান ফিচার না ভেঙে)।`,
  });

  // Stage 2: QA Tester Agent
  const qaRes = await runGeminiStructuredAgent({
    model: 'fast',
    systemInstruction: buildAgentSystemInstruction(qaAgent, { knowledgeEntries: kbEntries }),
    userPrompt: `${SYSTEM_ARCHITECTURE_INVENTORY_BN}

অডিট স্কোপ: ${scope.labelBn}
${params.focusNote ? `নির্দিষ্ট ফোকাস: ${params.focusNote}` : ''}

--- ধাপ ১: Developer Agent-এর স্পেক ---
শিরোনাম: ${devRes.output.title}
সারসংক্ষেপ: ${devRes.output.executive_summary}
করণীয়: ${devRes.output.action_items.join(' | ')}
বিস্তারিত:
${devRes.output.deliverable_text}

উপরের ডেভেলপার স্পেকের ওপর ভিত্তি করে একটি সম্পূর্ণ বাংলা "QA টেস্ট কেস, এজ-কেস ও রিগ্রেশন চেকলিস্ট" তৈরি করো:
১) হ্যাপি-পাথ ও নেগেটিভ টেস্ট কেস।
২) মোবাইল রেসপন্সিভনেস, API ফেইলিউর ও রিলিজ Go/No-Go চেকলিস্ট।`,
  });

  // Stage 3: DevOps & Security Guard
  const secRes = await runGeminiStructuredAgent({
    model: 'pro',
    systemInstruction: buildAgentSystemInstruction(secAgent, { knowledgeEntries: kbEntries }),
    userPrompt: `${SYSTEM_ARCHITECTURE_INVENTORY_BN}

${liveRuntimeSummary}
অডিট স্কোপ: ${scope.labelBn}
${params.focusNote ? `নির্দিষ্ট ফোকাস: ${params.focusNote}` : ''}

--- Developer স্পেক সারসংক্ষেপ ---
${devRes.output.executive_summary}
করণীয়: ${devRes.output.action_items.join(' | ')}
ঝুঁকি: ${devRes.output.risks_or_compliance_flags.join(' | ')}

--- QA চেকলিস্ট সারসংক্ষেপ ---
${qaRes.output.executive_summary}

DevOps & Security Guard হিসেবে উপরের স্পেক ও লাইভ সিস্টেম অবস্থার ওপর ভিত্তি করে বাংলায় "Security, RBAC, Privacy & Reliability Hardening Audit" তৈরি করো:
১) RBAC পারমিশন, পাসপোর্ট/পেমেন্ট প্রাইভেসি ও সার্ভার-ওনলি সিক্রেট যাচাই।
২) Google Sheets/Gemini/Meta ফেইল-সেফ ও রোলব্যাক পরিকল্পনা।
৩) রিলিজের আগে Super Admin অনুমোদনযোগ্য নিরাপত্তা গেট চেকলিস্ট।`,
  });

  const bundle: DevQaSecurityBundle = {
    pipeline: 'dev_qa_security_chain',
    scopeId: scope.id,
    scopeLabelBn: scope.labelBn,
    focusNote: params.focusNote || '',
    developer_output: devRes.output,
    qa_output: qaRes.output,
    security_output: secRes.output,
  };

  const consolidated: AiStructuredAgentOutput & {
    dev_qa_security_bundle: DevQaSecurityBundle;
  } = {
    title: `৩-ধাপের Tech অডিট (Dev → QA → Security): ${scope.labelBn}`,
    executive_summary: `${devRes.output.executive_summary} — সাথে QA রিগ্রেশন প্ল্যান এবং DevOps & Security হার্ডেনিং অডিট সম্পন্ন হয়েছে।`,
    action_items: [
      ...devRes.output.action_items.slice(0, 3),
      ...qaRes.output.action_items.slice(0, 2),
      ...secRes.output.action_items.slice(0, 3),
    ].slice(0, 8),
    risks_or_compliance_flags: [
      ...secRes.output.risks_or_compliance_flags,
      ...devRes.output.risks_or_compliance_flags,
      ...qaRes.output.risks_or_compliance_flags,
    ].slice(0, 8),
    deliverable_text: [
      `=== ১) Developer Agent: আর্কিটেকচার ও টেকনিক্যাল স্পেক ===\n${devRes.output.deliverable_text}`,
      `\n=== ২) QA Tester Agent: টেস্ট কেস ও রিগ্রেশন চেকলিস্ট ===\n${qaRes.output.deliverable_text}`,
      `\n=== ৩) DevOps & Security Guard: নিরাপত্তা ও রিলায়েবিলিটি অডিট ===\n${secRes.output.deliverable_text}`,
    ].join('\n'),
    recommended_next_agent: 'General Manager / Super Admin (নিরাপত্তা ও রিলিজ অনুমোদন)',
    confidence_note:
      'নিরাপত্তা ও আর্কিটেকচার সুপারিশ যুক্ত থাকায় এই ৩-ধাপের রিপোর্টটি Super Admin অ্যাপ্রুভালের জন্য চিহ্নিত করা হয়েছে।',
    dev_qa_security_bundle: bundle,
  };

  const savedTask = await upsertAiTaskRecord({
    assigned_agent: 'devops_security_agent',
    department: 'tech_qa',
    triggered_by: `${params.actor.name} (${params.actor.email})`,
    input_summary: `[Dev → QA → Security · ${scope.labelBn}]${params.focusNote ? ` ${params.focusNote.slice(0, 120)}` : ''}`,
    output_json: JSON.stringify(consolidated),
    status: 'needs_approval',
    approval_status: 'pending',
    tokens_or_cost_note: `3-agent Dev->QA->Sec chain | ${devRes.model} -> ${qaRes.model} -> ${secRes.model}`,
  });

  await recordAuditLog({
    actor_email: params.actor.email,
    actor_name: params.actor.name,
    action: 'ai_team.tech_dev_qa_security_chain',
    target: savedTask.id,
    summary: `Ran 3-stage Dev -> QA -> Security Audit Chain (${scope.id}).`,
  });

  return { task: savedTask, output: consolidated };
}
