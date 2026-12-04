'use client';

import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Bot,
  Briefcase,
  Check,
  CheckCircle2,
  ClipboardCopy,
  FileText,
  Network,
  PhoneCall,
  Play,
  Plus,
  RefreshCw,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
  UserCheck,
  Workflow,
  X,
  XCircle,
} from 'lucide-react';
import { hasPermission } from '@/lib/permissions';
import type { ConfirmDialogOptions } from '../ConfirmDialog';
import { AiTeamExecutiveOpsPanel } from './AiTeamExecutiveOpsPanel';
import {
  AiTeamPipelinesPanel,
  isSocialPublishableTask,
  MetaSocialPublishBox,
  type MetaIntegrationStatusInfo,
} from './AiTeamPipelinesPanel';
import type {
  DevQaScopeDefinition,
  ExecutiveMetricsDigest,
} from '@/lib/ai-team/executiveOps';
import type {
  AiKnowledgeCategory,
  AiKnowledgeEntry,
  AiTaskRecord,
  CallingQueueItem,
  CallingQueueStatus,
  CountryProgram,
  Lead,
  PermissionKey,
  StudentFile,
} from '@/lib/types';
import type {
  AiDepartmentDefinition,
  AiDepartmentId,
  AiStructuredAgentOutput,
  AiSubRoleDefinition,
  GeminiModelTier,
} from '@/lib/ai-team/registry';

interface ClientAgentInfo {
  id: string;
  nameEn: string;
  nameBn: string;
  titleEn: string;
  titleBn: string;
  department: AiDepartmentId;
  reportsTo: string | null;
  defaultModel: GeminiModelTier;
  requiresApproval: boolean;
  approvalReasonBn: string;
  subRoles: AiSubRoleDefinition[];
  humanDirectReports: string[];
  responsibilitiesBn: string[];
  quickPrompts: Array<{ labelBn: string; prompt: string }>;
}

interface AiTeamPayload {
  geminiConfigured: boolean;
  connected: boolean;
  metaStatus?: MetaIntegrationStatusInfo;
  autoTriageEnabled?: boolean;
  autoTriageEnvForced?: boolean;
  unsyncedCallingLeadsCount?: number;
  executiveMetrics?: ExecutiveMetricsDigest;
  devQaScopes?: DevQaScopeDefinition[];
  departments: AiDepartmentDefinition[];
  agents: ClientAgentInfo[];
  aiTasks: AiTaskRecord[];
  callingQueue: CallingQueueItem[];
  aiKnowledgeBase: AiKnowledgeEntry[];
  summary: {
    totalAgents: number;
    totalTasks: number;
    pendingApprovals: number;
    callingPending: number;
    activeKbCount: number;
  };
}

interface AiTeamHqTabProps {
  token: string;
  lang: 'en' | 'bn';
  permissions: PermissionKey[];
  countries: CountryProgram[];
  leads: Lead[];
  students: StudentFile[];
  onRequestConfirm: (opts: ConfirmDialogOptions) => Promise<boolean>;
  onToast: (type: 'ok' | 'err', text: string) => void;
}

type SubViewId =
  | 'organogram'
  | 'executive_ops'
  | 'pipelines'
  | 'runner'
  | 'tasks'
  | 'calling'
  | 'knowledge';

const HUMAN_CALLING_AGENTS = [
  'Human Calling Agent 1',
  'Human Calling Agent 2',
  'Human Calling Agent 3',
] as const;

const CALL_STATUS_LABELS: Record<CallingQueueStatus, { en: string; bn: string; tone: string }> = {
  pending: { en: 'Pending Call', bn: 'কলের অপেক্ষায়', tone: 'text-slate-700' },
  called: { en: 'Called', bn: 'কল করা হয়েছে', tone: 'text-[#0F1E36]' },
  interested: { en: 'Interested', bn: 'আগ্রহী', tone: 'text-[#16A34A]' },
  not_interested: { en: 'Not Interested', bn: 'আগ্রহী নন', tone: 'text-slate-500' },
  follow_up: { en: 'Follow-Up', bn: 'ফলো-আপ', tone: 'text-[#9A6D14]' },
  handed_to_closer: { en: 'Handed to Closer', bn: 'ক্লোজারে হস্তান্তর', tone: 'text-[#0F1E36]' },
};

const KB_CATEGORY_LABELS: Record<AiKnowledgeCategory, { en: string; bn: string }> = {
  visa_rule: { en: 'Visa Rule', bn: 'ভিসা নীতিমালা' },
  country_expert: { en: 'Country Expert Note', bn: 'কান্ট্রি এক্সপার্ট নোট' },
  compliance_policy: { en: 'Compliance & Anti-Fraud', bn: 'কমপ্লায়েন্স ও নিরাপত্তা' },
  brand_guideline: { en: 'Brand & Tone Guideline', bn: 'ব্র্যান্ড গাইডলাইন' },
};

function parseStructuredOutput(rawJson: string): {
  parsed: AiStructuredAgentOutput | null;
  errorText: string;
} {
  if (!rawJson) return { parsed: null, errorText: '' };
  try {
    const obj = JSON.parse(rawJson) as Partial<AiStructuredAgentOutput> & { error?: string };
    if (obj.error && !obj.title) {
      return { parsed: null, errorText: String(obj.error) };
    }
    return {
      parsed: {
        title: String(obj.title || 'AI প্রতিবেদন'),
        executive_summary: String(obj.executive_summary || ''),
        action_items: Array.isArray(obj.action_items) ? obj.action_items.map(String) : [],
        risks_or_compliance_flags: Array.isArray(obj.risks_or_compliance_flags)
          ? obj.risks_or_compliance_flags.map(String)
          : [],
        deliverable_text: String(obj.deliverable_text || ''),
        recommended_next_agent: String(obj.recommended_next_agent || ''),
        confidence_note: String(obj.confidence_note || ''),
      },
      errorText: '',
    };
  } catch {
    return { parsed: null, errorText: rawJson };
  }
}

function formatTaskStatus(status: AiTaskRecord['status'], approval: AiTaskRecord['approval_status']) {
  if (status === 'needs_approval' || approval === 'pending') {
    return { label: 'অ্যাপ্রুভাল পেন্ডিং', color: 'text-[#9A6D14]' };
  }
  if (approval === 'approved') {
    return { label: 'অনুমোদিত (Approved)', color: 'text-[#16A34A]' };
  }
  if (approval === 'rejected') {
    return { label: 'বাতিল (Rejected)', color: 'text-[#DC2626]' };
  }
  if (status === 'failed') {
    return { label: 'ব্যর্থ (Failed)', color: 'text-[#DC2626]' };
  }
  if (status === 'running') {
    return { label: 'চলমান', color: 'text-[#0F1E36]' };
  }
  return { label: 'সম্পন্ন (Auto)', color: 'text-[#16A34A]' };
}

export function AiTeamHqTab({
  token,
  lang,
  permissions,
  countries,
  leads,
  students,
  onRequestConfirm,
  onToast,
}: AiTeamHqTabProps) {
  const [workspace, setWorkspace] = useState<AiTeamPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [subView, setSubView] = useState<SubViewId>('organogram');
  const [deptFilter, setDeptFilter] = useState<'all' | AiDepartmentId>('all');

  // Agent Runner state
  const [selectedAgentId, setSelectedAgentId] = useState<string>('general_manager');
  const [selectedSubRoleId, setSelectedSubRoleId] = useState<string>('');
  const [modelOverride, setModelOverride] = useState<GeminiModelTier>('gemini-2.5-pro');
  const [runnerTargetKey, setRunnerTargetKey] = useState<string>('');
  const [runnerCountry, setRunnerCountry] = useState<string>('');
  const [runnerVisaType, setRunnerVisaType] = useState<string>('');
  const [runnerPrompt, setRunnerPrompt] = useState<string>('');
  const [includeLiveSnapshot, setIncludeLiveSnapshot] = useState<boolean>(true);
  const [runningAgent, setRunningAgent] = useState<boolean>(false);
  const [activeTaskResult, setActiveTaskResult] = useState<AiTaskRecord | null>(null);
  const [lastLiveContextLabel, setLastLiveContextLabel] = useState<string>('');
  const [copiedId, setCopiedId] = useState<string>('');
  const [runningCeoBrief, setRunningCeoBrief] = useState<boolean>(false);

  // Task Log filters & inline Meta Publish toggle
  const [taskFilter, setTaskFilter] = useState<'all' | 'pending' | 'completed' | 'failed'>('all');
  const [taskSearch, setTaskSearch] = useState('');
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);
  const [metaPublishTaskId, setMetaPublishTaskId] = useState<string | null>(null);
  const [processingTaskId, setProcessingTaskId] = useState<string | null>(null);

  // Calling Queue state
  const [callingAgentFilter, setCallingAgentFilter] = useState<string>('all');
  const [generatingScriptId, setGeneratingScriptId] = useState<string | null>(null);
  const [handingOverId, setHandingOverId] = useState<string | null>(null);
  const [handoverPreview, setHandoverPreview] = useState<{
    clientName: string;
    message: string;
  } | null>(null);
  const [syncingCallingInQueue, setSyncingCallingInQueue] = useState(false);
  const [expandedScriptId, setExpandedScriptId] = useState<string | null>(null);
  const [savingCallItem, setSavingCallItem] = useState(false);
  const [newCallForm, setNewCallForm] = useState({
    lead_id: '',
    client_name: '',
    phone: '',
    country: '',
    visa_type: 'Work Visa',
    assigned_human_agent: 'Human Calling Agent 1',
    call_notes: '',
  });

  // Knowledge Base state
  const [kbFilter, setKbFilter] = useState<'all' | AiKnowledgeCategory>('all');
  const [savingKb, setSavingKb] = useState(false);
  const [editingKbId, setEditingKbId] = useState<string | null>(null);
  const [kbForm, setKbForm] = useState<{
    category: AiKnowledgeCategory;
    country_or_region: string;
    visa_type: string;
    title: string;
    content: string;
    is_active: boolean;
  }>({
    category: 'visa_rule',
    country_or_region: 'Europe',
    visa_type: 'Work Visa',
    title: '',
    content: '',
    is_active: true,
  });

  const canRun = hasPermission(permissions, 'ai_team.run_tasks');
  const canApprove = hasPermission(permissions, 'ai_team.approve_tasks');
  const canCalling = hasPermission(permissions, 'ai_team.calling_queue');
  const canManageKb = hasPermission(permissions, 'ai_team.manage_kb');
  const canPublishMeta = hasPermission(permissions, [
    'ai_team.approve_tasks',
    'marketing.publish_meta',
  ]);
  const canToggleTriage = hasPermission(permissions, [
    'ai_team.approve_tasks',
    'settings.view_edit',
  ]);

  const fetchWorkspace = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const res = await fetch('/api/admin/ai-team', {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });
      const json = (await res.json()) as {
        ok: boolean;
        data?: AiTeamPayload;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.data) {
        setLoadError(json.error || 'AI Team HQ ডেটা লোড করা যায়নি।');
        return;
      }
      setWorkspace(json.data);
    } catch {
      setLoadError('নেটওয়ার্ক ত্রুটি — AI Team HQ সার্ভারের সাথে সংযোগ ব্যর্থ হয়েছে।');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void fetchWorkspace();
  }, [fetchWorkspace]);

  const agentMap = useMemo(() => {
    const map = new Map<string, ClientAgentInfo>();
    workspace?.agents.forEach((a) => map.set(a.id, a));
    return map;
  }, [workspace?.agents]);

  const deptMap = useMemo(() => {
    const map = new Map<string, AiDepartmentDefinition>();
    workspace?.departments.forEach((d) => map.set(d.id, d));
    return map;
  }, [workspace?.departments]);

  const selectedAgent = useMemo(
    () => agentMap.get(selectedAgentId) || workspace?.agents[0] || null,
    [agentMap, selectedAgentId, workspace?.agents]
  );

  const lastTaskByAgent = useMemo(() => {
    const map = new Map<string, AiTaskRecord>();
    if (!workspace?.aiTasks) return map;
    for (const task of workspace.aiTasks) {
      if (!map.has(task.assigned_agent)) {
        map.set(task.assigned_agent, task);
      }
    }
    return map;
  }, [workspace?.aiTasks]);

  const openAgentInRunner = (agent: ClientAgentInfo, subRoleId = '') => {
    setSelectedAgentId(agent.id);
    setSelectedSubRoleId(subRoleId || agent.subRoles[0]?.id || '');
    setModelOverride(agent.defaultModel);
    if (!runnerPrompt.trim() && agent.quickPrompts[0]) {
      setRunnerPrompt(agent.quickPrompts[0].prompt);
    }
    setSubView('runner');
  };

  const handleCopyText = async (id: string, text: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? '' : prev)), 2200);
    } catch {
      onToast('err', 'ক্লিপবোর্ডে কপি করা যায়নি।');
    }
  };

  const postAiTeamAction = async <T,>(
    action: string,
    payload: Record<string, unknown>
  ): Promise<{ ok: boolean; error?: string } & T> => {
    const res = await fetch('/api/admin/ai-team', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ action, payload }),
    });
    return (await res.json()) as { ok: boolean; error?: string } & T;
  };

  const handleTriggerCeoBrief = async (focusNote?: string): Promise<AiTaskRecord | null> => {
    if (!canRun) return null;
    setRunningCeoBrief(true);
    try {
      const json = await postAiTeamAction<{ task?: AiTaskRecord }>('executive_ceo_brief', {
        focusNote,
      });
      if (!json.ok) {
        onToast('err', json.error || 'CEO Daily Brief তৈরি করা যায়নি।');
        return null;
      }
      onToast('ok', 'আজকের CEO Daily Executive Brief সফলভাবে তৈরি হয়েছে।');
      await fetchWorkspace();
      return json.task || null;
    } catch {
      onToast('err', 'সার্ভারের সাথে সংযোগ বিচ্ছিন্ন হয়েছে।');
      return null;
    } finally {
      setRunningCeoBrief(false);
    }
  };

  const handleRunAgent = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedAgent || !canRun) return;
    if (!runnerPrompt.trim()) {
      onToast('err', 'এজেন্টের জন্য একটি স্পষ্ট নির্দেশনা লিখুন।');
      return;
    }

    const [targetKind, targetId] = runnerTargetKey ? runnerTargetKey.split(':') : ['', ''];

    setRunningAgent(true);
    setLastLiveContextLabel('');
    try {
      const json = await postAiTeamAction<{
        task?: AiTaskRecord;
        usedKnowledgeCount?: number;
        liveContextLabel?: string;
      }>('run_agent', {
        agentId: selectedAgent.id,
        subRoleId: selectedSubRoleId || undefined,
        modelOverride,
        studentId: targetKind === 'student' ? targetId : undefined,
        leadId: targetKind === 'lead' ? targetId : undefined,
        country: runnerCountry,
        visaType: runnerVisaType,
        prompt: runnerPrompt.trim(),
        includeLiveSnapshot,
      });

      if (!json.ok) {
        onToast('err', json.error || 'AI এজেন্ট রান ব্যর্থ হয়েছে।');
        if (json.task) {
          setActiveTaskResult(json.task);
          await fetchWorkspace();
        }
        return;
      }

      if (json.liveContextLabel) {
        setLastLiveContextLabel(json.liveContextLabel);
      }

      if (json.task) {
        setActiveTaskResult(json.task);
        onToast(
          'ok',
          json.task.status === 'needs_approval'
            ? `${selectedAgent.nameBn}-এর রিপোর্ট তৈরি হয়েছে এবং অ্যাডমিন অ্যাপ্রুভালের জন্য পেন্ডিং আছে।`
            : `${selectedAgent.nameBn}-এর টাস্ক সফলভাবে সম্পন্ন হয়েছে।`
        );
      }
      await fetchWorkspace();
    } catch {
      onToast('err', 'সার্ভারের সাথে সংযোগ বিচ্ছিন্ন হয়েছে।');
    } finally {
      setRunningAgent(false);
    }
  };

  const handleApprovalDecision = async (taskId: string, decision: 'approve_task' | 'reject_task') => {
    if (!canApprove) return;
    setProcessingTaskId(taskId);
    try {
      const json = await postAiTeamAction<{ task?: AiTaskRecord }>(decision, { taskId });
      if (!json.ok) {
        onToast('err', json.error || 'অ্যাপ্রুভাল আপডেট ব্যর্থ হয়েছে।');
        return;
      }
      if (json.task && activeTaskResult?.id === taskId) {
        setActiveTaskResult(json.task);
      }
      onToast(
        'ok',
        decision === 'approve_task' ? 'AI আউটপুট অনুমোদিত হয়েছে।' : 'AI আউটপুট বাতিল করা হয়েছে।'
      );
      await fetchWorkspace();
    } finally {
      setProcessingTaskId(null);
    }
  };

  const handleDeleteTask = async (task: AiTaskRecord) => {
    if (!canApprove) return;
    const confirmed = await onRequestConfirm({
      variant: 'danger',
      title: lang === 'bn' ? 'AI টাস্ক লগ মুছে ফেলবেন?' : 'Delete AI Task Log?',
      description:
        lang === 'bn'
          ? 'এই টাস্ক রেকর্ডটি AiTasks শিট ও লগ থেকে স্থায়ীভাবে মুছে যাবে।'
          : 'This record will be permanently removed from AiTasks.',
      itemLabel: `${task.id} · ${agentMap.get(task.assigned_agent)?.nameBn || task.assigned_agent}`,
      confirmLabel: lang === 'bn' ? 'মুছে ফেলুন' : 'Delete',
      cancelLabel: lang === 'bn' ? 'বাতিল' : 'Cancel',
    });
    if (!confirmed) return;
    setProcessingTaskId(task.id);
    try {
      const json = await postAiTeamAction('delete_task', { taskId: task.id });
      if (!json.ok) {
        onToast('err', json.error || 'মুছে ফেলা যায়নি।');
        return;
      }
      onToast('ok', 'টাস্ক লগ মুছে ফেলা হয়েছে।');
      await fetchWorkspace();
    } finally {
      setProcessingTaskId(null);
    }
  };

  const handleCreateCallingItem = async (e: FormEvent) => {
    e.preventDefault();
    if (!canCalling) return;
    setSavingCallItem(true);
    try {
      const json = await postAiTeamAction('upsert_calling_item', {
        ...newCallForm,
        date: new Date().toISOString().slice(0, 10),
        call_status: 'pending',
      });
      if (!json.ok) {
        onToast('err', json.error || 'কলিং কিউ-তে যোগ করা যায়নি।');
        return;
      }
      setNewCallForm({
        lead_id: '',
        client_name: '',
        phone: '',
        country: '',
        visa_type: 'Work Visa',
        assigned_human_agent: 'Human Calling Agent 1',
        call_notes: '',
      });
      onToast('ok', 'কলিং কিউ-তে নতুন ক্লায়েন্ট যুক্ত হয়েছে।');
      await fetchWorkspace();
    } finally {
      setSavingCallItem(false);
    }
  };

  const handleUpdateCallingItem = async (
    item: CallingQueueItem,
    patch: Partial<CallingQueueItem>
  ) => {
    if (!canCalling) return;
    const json = await postAiTeamAction('upsert_calling_item', {
      ...item,
      ...patch,
    });
    if (!json.ok) {
      onToast('err', json.error || 'কল স্ট্যাটাস আপডেট ব্যর্থ হয়েছে।');
      return;
    }
    onToast('ok', `${item.client_name}-এর কলিং তথ্য আপডেট হয়েছে।`);
    await fetchWorkspace();
  };

  const handleGenerateCallScript = async (item: CallingQueueItem) => {
    if (!canCalling || !canRun) return;
    setGeneratingScriptId(item.id);
    try {
      const json = await postAiTeamAction<{ item?: CallingQueueItem }>('generate_call_script', {
        id: item.id,
      });
      if (!json.ok) {
        onToast('err', json.error || 'AI কল স্ক্রিপ্ট তৈরি ব্যর্থ হয়েছে।');
        return;
      }
      setExpandedScriptId(item.id);
      onToast('ok', `${item.client_name}-এর জন্য বাংলা কল স্ক্রিপ্ট তৈরি ও সেভ হয়েছে।`);
      await fetchWorkspace();
    } finally {
      setGeneratingScriptId(null);
    }
  };

  const handleCloserHandover = async (item: CallingQueueItem) => {
    if (!canCalling || !canRun) return;
    setHandingOverId(item.id);
    try {
      const json = await postAiTeamAction<{
        item?: CallingQueueItem;
        parsedOutput?: AiStructuredAgentOutput;
      }>('pipeline_closer_handover', { callingItemId: item.id });
      if (!json.ok) {
        onToast('err', json.error || 'Sales Closer হ্যান্ডওভার ব্যর্থ হয়েছে।');
        return;
      }
      setHandoverPreview({
        clientName: item.client_name,
        message:
          json.parsedOutput?.deliverable_text ||
          json.parsedOutput?.executive_summary ||
          'Sales Closer ফলো-আপ প্রস্তুত হয়েছে।',
      });
      onToast('ok', `${item.client_name}-কে Sales Closer AI-তে হ্যান্ডওভার করা হয়েছে।`);
      await fetchWorkspace();
    } finally {
      setHandingOverId(null);
    }
  };

  const handleQuickCallingSync = async () => {
    if (!canCalling || !canRun) return;
    setSyncingCallingInQueue(true);
    try {
      const json = await postAiTeamAction<{
        syncedItems?: CallingQueueItem[];
        skippedReason?: string;
      }>('pipeline_crm_calling_sync', { maxLeads: 5 });
      if (!json.ok) {
        onToast('err', json.error || 'CRM লিড সিঙ্ক ব্যর্থ হয়েছে।');
        return;
      }
      const count = json.syncedItems?.length || 0;
      onToast(
        'ok',
        count > 0
          ? `${count}টি নতুন CRM লিড কলিং কিউ-তে সিঙ্ক ও স্ক্রিপ্ট তৈরি হয়েছে।`
          : json.skippedReason || 'নতুন কোনো আন-অ্যাসাইনড লিড নেই।'
      );
      await fetchWorkspace();
    } finally {
      setSyncingCallingInQueue(false);
    }
  };

  const handleDeleteCallingItem = async (item: CallingQueueItem) => {
    if (!canCalling) return;
    const confirmed = await onRequestConfirm({
      variant: 'danger',
      title: 'কলিং কিউ আইটেম মুছবেন?',
      description: 'এই ক্লায়েন্টকে কলিং কিউ তালিকা থেকে সরিয়ে ফেলা হবে।',
      itemLabel: `${item.client_name} (${item.phone})`,
      confirmLabel: 'মুছে ফেলুন',
      cancelLabel: 'বাতিল',
    });
    if (!confirmed) return;
    const json = await postAiTeamAction('delete_calling_item', { id: item.id });
    if (!json.ok) {
      onToast('err', json.error || 'মুছে ফেলা যায়নি।');
      return;
    }
    onToast('ok', 'কলিং কিউ আইটেম সরানো হয়েছে।');
    await fetchWorkspace();
  };

  const handleSaveKb = async (e: FormEvent) => {
    e.preventDefault();
    if (!canManageKb) return;
    setSavingKb(true);
    try {
      const json = await postAiTeamAction('upsert_kb', {
        id: editingKbId || undefined,
        ...kbForm,
        last_verified_at: new Date().toISOString().slice(0, 10),
      });
      if (!json.ok) {
        onToast('err', json.error || 'নলেজ বেস সংরক্ষণ ব্যর্থ হয়েছে।');
        return;
      }
      setEditingKbId(null);
      setKbForm({
        category: 'visa_rule',
        country_or_region: 'Europe',
        visa_type: 'Work Visa',
        title: '',
        content: '',
        is_active: true,
      });
      onToast('ok', 'AI নলেজ বেস নীতিমালা সংরক্ষিত হয়েছে।');
      await fetchWorkspace();
    } finally {
      setSavingKb(false);
    }
  };

  const handleDeleteKb = async (entry: AiKnowledgeEntry) => {
    if (!canManageKb) return;
    const confirmed = await onRequestConfirm({
      variant: 'danger',
      title: 'নলেজ বেস এন্ট্রি মুছবেন?',
      description: 'এই নীতিমালাটি AI নলেজ বেস থেকে স্থায়ীভাবে মুছে যাবে।',
      itemLabel: entry.title,
      confirmLabel: 'মুছে ফেলুন',
      cancelLabel: 'বাতিল',
    });
    if (!confirmed) return;
    const json = await postAiTeamAction('delete_kb', { id: entry.id });
    if (!json.ok) {
      onToast('err', json.error || 'মুছে ফেলা যায়নি।');
      return;
    }
    onToast('ok', 'নলেজ বেস এন্ট্রি মুছে ফেলা হয়েছে।');
    await fetchWorkspace();
  };

  const filteredAgents = useMemo(() => {
    if (!workspace) return [];
    return deptFilter === 'all'
      ? workspace.agents
      : workspace.agents.filter((a) => a.department === deptFilter);
  }, [workspace, deptFilter]);

  const filteredTasks = useMemo(() => {
    if (!workspace) return [];
    const q = taskSearch.trim().toLowerCase();
    return workspace.aiTasks.filter((t) => {
      if (
        taskFilter === 'pending' &&
        t.status !== 'needs_approval' &&
        t.approval_status !== 'pending'
      ) {
        return false;
      }
      if (
        taskFilter === 'completed' &&
        t.status !== 'completed' &&
        t.approval_status !== 'approved'
      ) {
        return false;
      }
      if (taskFilter === 'failed' && t.status !== 'failed' && t.approval_status !== 'rejected') {
        return false;
      }
      if (!q) return true;
      const agentName = agentMap.get(t.assigned_agent)?.nameBn || t.assigned_agent;
      return (
        t.id.toLowerCase().includes(q) ||
        t.input_summary.toLowerCase().includes(q) ||
        agentName.toLowerCase().includes(q) ||
        t.department.toLowerCase().includes(q)
      );
    });
  }, [workspace, taskFilter, taskSearch, agentMap]);

  const filteredCallingQueue = useMemo(() => {
    if (!workspace) return [];
    if (callingAgentFilter === 'all') return workspace.callingQueue;
    return workspace.callingQueue.filter((c) => c.assigned_human_agent === callingAgentFilter);
  }, [workspace, callingAgentFilter]);

  const filteredKb = useMemo(() => {
    if (!workspace) return [];
    if (kbFilter === 'all') return workspace.aiKnowledgeBase;
    return workspace.aiKnowledgeBase.filter((k) => k.category === kbFilter);
  }, [workspace, kbFilter]);

  if (loading && !workspace) {
    return (
      <div className="space-y-4">
        <div className="h-24 rounded-xl border border-slate-200 bg-white animate-pulse" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="h-36 rounded-xl border border-slate-200 bg-white animate-pulse" />
          <div className="h-36 rounded-xl border border-slate-200 bg-white animate-pulse" />
          <div className="h-36 rounded-xl border border-slate-200 bg-white animate-pulse" />
        </div>
      </div>
    );
  }

  if (loadError || !workspace) {
    return (
      <div className="rounded-xl border border-red-200 bg-white p-6 space-y-3">
        <p className="text-sm font-semibold text-red-700">{loadError || 'AI Team HQ লোড হয়নি।'}</p>
        <button
          type="button"
          onClick={() => void fetchWorkspace()}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#0F1E36] px-4 py-2 text-xs font-semibold text-[#F3E5C2] cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>পুনরায় চেষ্টা করুন</span>
        </button>
      </div>
    );
  }

  const parsedActiveOutput = activeTaskResult
    ? parseStructuredOutput(activeTaskResult.output_json)
    : null;

  return (
    <div className="space-y-6">
      {/* Top Executive Command Header */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#0F1E36]">
              {lang === 'bn' ? 'Wasia World — AI Team HQ' : 'Wasia World — AI + Human Hybrid Team HQ'}
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-600">
              {lang === 'bn'
                ? 'সাতটি ডিপার্টমেন্ট, ২০টি বিশেষজ্ঞ AI এজেন্ট এবং ৩ জন হিউম্যান কলিং এজেন্টের সমন্বিত কমান্ড সেন্টার — সর্বদা বাংলা আউটপুট ও Human-in-the-Loop অ্যাপ্রুভালসহ।'
                : 'Centralized command center for 7 departments, 20 specialized AI agents, and 3 human calling agents with Bengali reports and Human-in-the-Loop approvals.'}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => void fetchWorkspace()}
              disabled={loading}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-[#0F1E36] hover:border-[#0F1E36] whitespace-nowrap cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>{lang === 'bn' ? 'রিফ্রেশ' : 'Refresh'}</span>
            </button>
            {canRun ? (
              <button
                type="button"
                disabled={runningCeoBrief}
                onClick={() => {
                  setSubView('executive_ops');
                  void handleTriggerCeoBrief();
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#D49B2A] hover:bg-[#BC8720] disabled:opacity-60 px-4 py-2 text-xs font-semibold text-[#091324] whitespace-nowrap cursor-pointer"
              >
                {runningCeoBrief ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Sparkles className="w-3.5 h-3.5" />
                )}
                <span>
                  {runningCeoBrief
                    ? 'CEO ব্রিফ তৈরি হচ্ছে...'
                    : "Generate Today's CEO Brief"}
                </span>
              </button>
            ) : null}
          </div>
        </div>

        {/* Missing GEMINI_API_KEY Notice (Actionable, zero fake fallback, zero API key input UI) */}
        {!workspace.geminiConfigured ? (
          <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">সার্ভারে GEMINI_API_KEY এখনও যুক্ত করা হয়নি</p>
              <p className="mt-0.5 text-amber-900">
                অর্গানোগ্রাম, কলিং কিউ ও নলেজ বেস এখনই ব্যবহার করা যাবে। তবে লাইভ Gemini AI এজেন্ট চালাতে
                সার্ভার এনভায়রনমেন্ট ভেরিয়েবলে <span className="font-mono font-semibold">GEMINI_API_KEY</span> সেট করুন।
              </p>
            </div>
          </div>
        ) : null}

        {/* Flat Metric Strip (Tabular Numerals, Hairline Dividers) */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4 pt-4 border-t border-slate-200">
          <div>
            <p className="text-xs text-slate-500">AI এজেন্ট ও হিউম্যান</p>
            <p className="mt-1 font-mono text-xl font-semibold text-[#0F1E36] tabular-nums">
              {workspace.summary.totalAgents} AI + 3 Human
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">মোট AI টাস্ক রান</p>
            <p className="mt-1 font-mono text-xl font-semibold text-[#0F1E36] tabular-nums">
              {workspace.summary.totalTasks}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">অ্যাপ্রুভাল পেন্ডিং</p>
            <p
              className={`mt-1 font-mono text-xl font-semibold tabular-nums ${
                workspace.summary.pendingApprovals > 0 ? 'text-[#9A6D14]' : 'text-[#16A34A]'
              }`}
            >
              {workspace.summary.pendingApprovals}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">পেন্ডিং কলিং কিউ</p>
            <p className="mt-1 font-mono text-xl font-semibold text-[#0F1E36] tabular-nums">
              {workspace.summary.callingPending}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">অ্যাক্টিভ নলেজ রুল</p>
            <p className="mt-1 font-mono text-xl font-semibold text-[#0F1E36] tabular-nums">
              {workspace.summary.activeKbCount}
            </p>
          </div>
        </div>

        {/* 7-View Segmented Command Navigation */}
        <div
          role="tablist"
          aria-label="AI Team HQ views"
          className="flex items-center gap-1 overflow-x-auto rounded-lg bg-[#F8FAFC] p-1 border border-slate-200"
        >
          {(
            [
              {
                id: 'organogram',
                label: 'অর্গানোগ্রাম ও এজেন্ট',
                icon: Network,
              },
              {
                id: 'executive_ops',
                label: 'Executive Ops',
                icon: Briefcase,
              },
              {
                id: 'pipelines',
                label: 'ওয়ার্কফ্লো পাইপলাইন (৪)',
                icon: Workflow,
              },
              {
                id: 'runner',
                label: 'এজেন্ট টাস্ক রানার',
                icon: Bot,
              },
              {
                id: 'tasks',
                label: `টাস্ক লগ ও অ্যাপ্রুভাল (${workspace.summary.pendingApprovals})`,
                icon: FileText,
              },
              {
                id: 'calling',
                label: `হিউম্যান কলিং কিউ (${workspace.callingQueue.length})`,
                icon: PhoneCall,
              },
              {
                id: 'knowledge',
                label: `AI নলেজ বেস (${workspace.aiKnowledgeBase.length})`,
                icon: BookOpen,
              },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = subView === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSubView(tab.id)}
                className={`inline-flex min-h-[40px] items-center gap-2 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-[#0F1E36] text-[#F3E5C2]'
                    : 'text-slate-600 hover:bg-white hover:text-[#0F1E36]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* ==================================================================== */}
      {/* VIEW 1A: EXECUTIVE OPS (CEO BRIEF, FINANCE & HR INTEL, DEV+QA AUDIT) */}
      {/* ==================================================================== */}
      {subView === 'executive_ops' ? (
        <AiTeamExecutiveOpsPanel
          executiveMetrics={workspace.executiveMetrics || null}
          devQaScopes={workspace.devQaScopes || []}
          aiTasks={workspace.aiTasks}
          canRun={canRun}
          canApprove={canApprove}
          autoRunningCeoBrief={runningCeoBrief}
          onTriggerCeoBrief={handleTriggerCeoBrief}
          onPostAction={postAiTeamAction}
          onApproveTask={handleApprovalDecision}
          onRefreshWorkspace={fetchWorkspace}
          onToast={onToast}
        />
      ) : null}

      {/* ==================================================================== */}
      {/* VIEW 1B: 4 MULTI-AGENT WORKFLOW PIPELINES                            */}
      {/* ==================================================================== */}
      {subView === 'pipelines' ? (
        <AiTeamPipelinesPanel
          countries={countries}
          leads={leads}
          students={students}
          metaStatus={
            workspace.metaStatus || {
              facebookConfigured: false,
              instagramConfigured: false,
              webhookConfigured: false,
            }
          }
          autoTriageEnabled={Boolean(workspace.autoTriageEnabled)}
          autoTriageEnvForced={Boolean(workspace.autoTriageEnvForced)}
          unsyncedCallingLeadsCount={workspace.unsyncedCallingLeadsCount || 0}
          canRun={canRun}
          canCalling={canCalling}
          canToggleTriage={canToggleTriage}
          onPostAction={postAiTeamAction}
          onRefreshWorkspace={fetchWorkspace}
          onOpenTaskResult={(task) => {
            setActiveTaskResult(task);
            setSubView('runner');
          }}
          onNavigateSubView={(v) => setSubView(v)}
          onToast={onToast}
        />
      ) : null}

      {/* ==================================================================== */}
      {/* VIEW 1: ORGANOGRAM & DEPARTMENT AGENT HUB                            */}
      {/* ==================================================================== */}
      {subView === 'organogram' ? (
        <div className="space-y-6">
          {/* Executive Hierarchy Blueprint */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-serif text-lg font-semibold text-[#0F1E36]">
                  হাইব্রিড অর্গানোগ্রাম (CEO → General Manager → ৬টি ডিপার্টমেন্ট)
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  যেকোনো এজেন্টে ক্লিক করে সরাসরি বাংলায় টাস্ক চালাতে পারবেন। ফিন্যান্স, কমপ্লায়েন্স ও পাবলিক কনটেন্ট এজেন্টের কাজ অ্যাডমিন অ্যাপ্রুভাল সাপেক্ষ।
                </p>
              </div>
              <span className="text-xs text-slate-500 font-mono">
                {workspace.connected ? 'Google Sheets Synced' : 'Local Store Mode'}
              </span>
            </div>

            {/* Tier 1: CEO -> GM */}
            <div className="flex flex-col items-center gap-3 pb-5 border-b border-slate-200">
              <div className="text-xs font-medium text-slate-500">
                CEO / Super Admin (চূড়ান্ত অনুমোদনকারী)
              </div>
              <div className="h-4 w-px bg-slate-300" aria-hidden="true" />
              {(() => {
                const gm = agentMap.get('general_manager');
                if (!gm) return null;
                return (
                  <button
                    type="button"
                    onClick={() => openAgentInRunner(gm)}
                    className="w-full max-w-md rounded-xl border border-[#D49B2A] bg-[#0F1E36] px-5 py-4 text-left text-white hover:bg-[#15294A] transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#F3E5C2]">{gm.nameBn}</span>
                      <span className="font-mono text-[11px] text-[#D49B2A]">
                        {gm.defaultModel}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-300">{gm.titleBn}</p>
                  </button>
                );
              })()}
            </div>

            {/* Tier 2: 6 Functional Departments under General Manager */}
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {workspace.departments
                .filter((d) => d.id !== 'executive')
                .map((dept) => {
                  const deptAgents = workspace.agents.filter((a) => a.department === dept.id);
                  return (
                    <div
                      key={dept.id}
                      className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 space-y-3"
                    >
                      <div className="pb-2.5 border-b border-slate-200">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-sm font-semibold text-[#0F1E36]">{dept.nameBn}</h4>
                          <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                            {deptAgents.length} AI
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-600">{dept.summaryBn}</p>
                      </div>

                      <ul className="divide-y divide-slate-200/80">
                        {deptAgents.map((agent) => {
                          const parent = agent.reportsTo ? agentMap.get(agent.reportsTo) : null;
                          return (
                            <li key={agent.id} className="py-2.5 first:pt-0 last:pb-0">
                              <div className="flex items-start justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => openAgentInRunner(agent)}
                                  className="text-left group cursor-pointer min-w-0"
                                >
                                  <p className="text-xs font-semibold text-[#0F1E36] group-hover:text-[#9A6D14] transition-colors">
                                    {agent.nameBn}
                                  </p>
                                  <p className="text-[11px] text-slate-500 mt-0.5">
                                    {agent.titleBn}
                                  </p>
                                  <div className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px] text-slate-500">
                                    <span className="font-mono">
                                      {agent.defaultModel === 'gemini-2.5-pro' ? 'Pro' : 'Flash'}
                                    </span>
                                    {parent ? (
                                      <>
                                        <span aria-hidden="true">·</span>
                                        <span>রিপোর্ট: {parent.nameEn}</span>
                                      </>
                                    ) : null}
                                    {agent.requiresApproval ? (
                                      <>
                                        <span aria-hidden="true">·</span>
                                        <span className="font-medium text-[#9A6D14]">
                                          অ্যাপ্রুভাল বাধ্যতামূলক
                                        </span>
                                      </>
                                    ) : null}
                                  </div>
                                </button>
                                {canRun ? (
                                  <button
                                    type="button"
                                    onClick={() => openAgentInRunner(agent)}
                                    className="shrink-0 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-[#0F1E36] hover:border-[#D49B2A] whitespace-nowrap cursor-pointer"
                                  >
                                    রান
                                  </button>
                                ) : null}
                              </div>

                              {agent.subRoles.length > 0 ? (
                                <div className="mt-2 pl-3 border-l border-slate-300 space-y-1">
                                  <p className="text-[11px] font-medium text-slate-500">
                                    সাব-রোল ({agent.subRoles.length}):
                                  </p>
                                  <div className="flex flex-wrap gap-1.5">
                                    {agent.subRoles.map((sr) => (
                                      <button
                                        key={sr.id}
                                        type="button"
                                        onClick={() => openAgentInRunner(agent, sr.id)}
                                        className="rounded border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-slate-700 hover:border-[#0F1E36] hover:text-[#0F1E36] cursor-pointer"
                                      >
                                        {sr.nameBn}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              ) : null}

                              {agent.humanDirectReports.length > 0 ? (
                                <div className="mt-2 pl-3 border-l border-[#D49B2A] space-y-1">
                                  <p className="text-[11px] font-medium text-[#9A6D14]">
                                    হিউম্যান কলিং টিম ({agent.humanDirectReports.length} জন):
                                  </p>
                                  <div className="flex flex-wrap gap-2 text-[11px] text-slate-700">
                                    {agent.humanDirectReports.map((humanName) => (
                                      <button
                                        key={humanName}
                                        type="button"
                                        onClick={() => {
                                          setCallingAgentFilter(humanName);
                                          setSubView('calling');
                                        }}
                                        className="underline decoration-slate-300 hover:text-[#0F1E36] cursor-pointer"
                                      >
                                        {humanName}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              ) : null}
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  );
                })}
            </div>
          </section>

          {/* Department-Grouped Agent Directory Cards */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <h3 className="font-serif text-lg font-semibold text-[#0F1E36]">
                ডিপার্টমেন্ট অনুযায়ী AI এজেন্ট ডিরেক্টরি ({filteredAgents.length})
              </h3>
              <div className="flex items-center gap-1 overflow-x-auto p-1 rounded-lg bg-[#F8FAFC] border border-slate-200">
                <button
                  type="button"
                  onClick={() => setDeptFilter('all')}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
                    deptFilter === 'all'
                      ? 'bg-white text-[#0F1E36] shadow-xs'
                      : 'text-slate-600 hover:text-[#0F1E36]'
                  }`}
                >
                  সব ({workspace.agents.length})
                </button>
                {workspace.departments.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    onClick={() => setDeptFilter(d.id)}
                    className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
                      deptFilter === d.id
                        ? 'bg-white text-[#0F1E36] shadow-xs'
                        : 'text-slate-600 hover:text-[#0F1E36]'
                    }`}
                  >
                    {d.nameBn}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredAgents.map((agent) => {
                const lastTask = lastTaskByAgent.get(agent.id);
                const deptInfo = deptMap.get(agent.department);
                return (
                  <article
                    key={agent.id}
                    className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 hover:border-[#D49B2A] transition-colors"
                  >
                    <div className="space-y-2.5">
                      <div className="text-[11px] text-slate-500 flex items-center gap-1.5 flex-wrap">
                        <span>{deptInfo?.nameBn || agent.department}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono">{agent.defaultModel}</span>
                        <span aria-hidden="true">·</span>
                        <span className={agent.requiresApproval ? 'text-[#9A6D14] font-medium' : 'text-[#16A34A]'}>
                          {agent.requiresApproval ? 'অ্যাডমিন অ্যাপ্রুভাল' : 'অটো-কমপ্লিট'}
                        </span>
                      </div>

                      <div>
                        <h4 className="text-sm font-semibold text-[#0F1E36]">{agent.nameBn}</h4>
                        <p className="text-xs text-slate-600 mt-0.5">{agent.titleBn}</p>
                      </div>

                      <ul className="space-y-1 text-xs text-slate-600 list-disc pl-4">
                        {agent.responsibilitiesBn.slice(0, 3).map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                      <span className="text-[11px] text-slate-500 font-mono truncate">
                        {lastTask
                          ? `শেষ রান: ${lastTask.created_at.slice(0, 10)}`
                          : 'এখনো রান করা হয়নি'}
                      </span>
                      {canRun ? (
                        <button
                          type="button"
                          onClick={() => openAgentInRunner(agent)}
                          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg bg-[#0F1E36] px-3 py-1.5 text-xs font-semibold text-[#F3E5C2] hover:bg-[#193052] whitespace-nowrap cursor-pointer"
                        >
                          <Play className="w-3 h-3" />
                          <span>টাস্ক চালান</span>
                        </button>
                      ) : null}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        </div>
      ) : null}

      {/* ==================================================================== */}
      {/* VIEW 2: AGENT TASK RUNNER                                            */}
      {/* ==================================================================== */}
      {subView === 'runner' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Prompt & Context Form */}
          <form
            onSubmit={handleRunAgent}
            className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4"
          >
            <div>
              <h3 className="font-serif text-lg font-semibold text-[#0F1E36]">
                AI এজেন্ট টাস্ক রানার
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                যেকোনো এজেন্ট সিলেক্ট করে বাংলায় রিপোর্ট, স্ক্রিপ্ট, অডিট বা পরিকল্পনা তৈরি করুন।
              </p>
            </div>

            {!canRun ? (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                আপনার অ্যাকাউন্টে <span className="font-mono">ai_team.run_tasks</span> পারমিশন নেই।
              </div>
            ) : null}

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F1E36]">
                AI এজেন্ট নির্বাচন করুন
              </label>
              <select
                value={selectedAgentId}
                onChange={(e) => {
                  const next = agentMap.get(e.target.value);
                  setSelectedAgentId(e.target.value);
                  if (next) {
                    setModelOverride(next.defaultModel);
                    setSelectedSubRoleId(next.subRoles[0]?.id || '');
                  }
                }}
                className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-[#F8FAFC] px-3 text-xs text-[#0F1E36] focus:border-[#D49B2A] focus:bg-white focus:outline-none"
              >
                {workspace.departments.map((dept) => (
                  <optgroup key={dept.id} label={dept.nameBn}>
                    {workspace.agents
                      .filter((a) => a.department === dept.id)
                      .map((agent) => (
                        <option key={agent.id} value={agent.id}>
                          {agent.nameBn} ({agent.nameEn})
                        </option>
                      ))}
                  </optgroup>
                ))}
              </select>
            </div>

            {selectedAgent && selectedAgent.subRoles.length > 0 ? (
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F1E36]">
                  বিশেষজ্ঞ সাব-রোল নির্বাচন করুন
                </label>
                <select
                  value={selectedSubRoleId}
                  onChange={(e) => setSelectedSubRoleId(e.target.value)}
                  className="min-h-[42px] w-full rounded-lg border border-slate-300 bg-[#F8FAFC] px-3 text-xs text-[#0F1E36] focus:border-[#D49B2A] focus:bg-white focus:outline-none"
                >
                  {selectedAgent.subRoles.map((sr) => (
                    <option key={sr.id} value={sr.id}>
                      {sr.nameBn} — {sr.focusBn}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F1E36]">
                  Gemini মডেল টিয়ার
                </label>
                <select
                  value={modelOverride}
                  onChange={(e) => setModelOverride(e.target.value as GeminiModelTier)}
                  className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-[#F8FAFC] px-3 font-mono text-xs text-[#0F1E36] focus:border-[#D49B2A] focus:bg-white focus:outline-none"
                >
                  <option value="gemini-2.5-flash">gemini-2.5-flash (দ্রুত ও কম খরচ)</option>
                  <option value="gemini-2.5-pro">gemini-2.5-pro (গভীর বিশ্লেষণ)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F1E36]">
                  ভিসার ধরন (ঐচ্ছিক)
                </label>
                <select
                  value={runnerVisaType}
                  onChange={(e) => setRunnerVisaType(e.target.value)}
                  className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-[#F8FAFC] px-3 text-xs text-[#0F1E36] focus:border-[#D49B2A] focus:bg-white focus:outline-none"
                >
                  <option value="">সব ভিসা</option>
                  <option value="Work Visa">Work Visa</option>
                  <option value="Student Visa">Student Visa</option>
                  <option value="Tourist Visa">Tourist Visa</option>
                  <option value="Business Visa">Business Visa</option>
                  <option value="Family Visa">Family Visa</option>
                </select>
              </div>
            </div>

            {/* Live Client Visa File / CRM Lead Dossier Selector */}
            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F1E36]">
                ক্লায়েন্ট ভিসা ফাইল বা CRM লিড (লাইভ ফাইল কনটেক্সট — ঐচ্ছিক)
              </label>
              <select
                value={runnerTargetKey}
                onChange={(e) => {
                  const val = e.target.value;
                  setRunnerTargetKey(val);
                  if (!val) return;
                  const [kind, id] = val.split(':');
                  if (kind === 'student') {
                    const st = students.find((s) => s.student_id === id);
                    if (st) {
                      setRunnerCountry(st.target_country || '');
                      setRunnerVisaType(st.visa_type || '');
                    }
                  } else if (kind === 'lead') {
                    const ld = leads.find((l) => l.lead_id === id);
                    if (ld) {
                      setRunnerCountry(ld.target_country || '');
                      setRunnerVisaType(ld.visa_category || '');
                    }
                  }
                }}
                className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-[#F8FAFC] px-3 text-xs text-[#0F1E36] focus:border-[#D49B2A] focus:bg-white focus:outline-none"
              >
                <option value="">— নির্দিষ্ট ক্লায়েন্ট ছাড়া সাধারণ ডিপার্টমেন্ট ডেটা —</option>
                {students.length > 0 ? (
                  <optgroup label={`অ্যাক্টিভ ভিসা ফাইল (${students.length})`}>
                    {students.slice(0, 60).map((s) => (
                      <option key={s.student_id} value={`student:${s.student_id}`}>
                        {s.student_id} · {s.full_name} ({s.target_country} · {s.visa_type})
                      </option>
                    ))}
                  </optgroup>
                ) : null}
                {leads.length > 0 ? (
                  <optgroup label={`CRM লিড (${leads.length})`}>
                    {leads.slice(0, 60).map((l) => (
                      <option key={l.lead_id} value={`lead:${l.lead_id}`}>
                        {l.lead_id} · {l.full_name} ({l.target_country} · {l.visa_category})
                      </option>
                    ))}
                  </optgroup>
                ) : null}
              </select>
              <p className="mt-1 text-[11px] text-slate-500">
                ফাইল বা লিড বাছলে পাসপোর্ট মেয়াদ, চেকলিস্ট, পেমেন্ট ও নোট অটোমেটিক এজেন্টের কাছে চলে যাবে।
              </p>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F1E36]">
                দেশ বা অঞ্চল কনটেক্সট (নলেজ বেস ম্যাচিংয়ের জন্য)
              </label>
              <input
                list="ai-country-options"
                value={runnerCountry}
                onChange={(e) => setRunnerCountry(e.target.value)}
                placeholder="যেমন: Germany, Europe, Gulf, Canada, UK, USA"
                className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-[#F8FAFC] px-3 text-xs text-[#0F1E36] focus:border-[#D49B2A] focus:bg-white focus:outline-none"
              />
              <datalist id="ai-country-options">
                {countries.map((c) => (
                  <option key={c.slug} value={c.name_en} />
                ))}
                <option value="Europe" />
                <option value="Gulf" />
                <option value="Canada" />
                <option value="UK" />
                <option value="USA" />
                <option value="Asia" />
              </datalist>
            </div>

            {selectedAgent && selectedAgent.quickPrompts.length > 0 ? (
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold text-slate-500">কুইক টাস্ক প্রিসেট:</p>
                <div className="flex flex-wrap gap-1.5">
                  {selectedAgent.quickPrompts.map((qp, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setRunnerPrompt(qp.prompt)}
                      className="rounded-md border border-slate-200 bg-[#F8FAFC] px-2.5 py-1.5 text-[11px] font-medium text-[#0F1E36] hover:border-[#D49B2A] hover:bg-[#F3E5C2]/25 text-left cursor-pointer"
                    >
                      {qp.labelBn}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F1E36]">
                বিস্তারিত নির্দেশনা (বাংলা বা ইংরেজিতে) *
              </label>
              <textarea
                rows={5}
                required
                value={runnerPrompt}
                onChange={(e) => setRunnerPrompt(e.target.value)}
                placeholder="এজেন্টকে কী কাজ করতে হবে তা বিস্তারিত লিখুন..."
                className="w-full rounded-lg border border-slate-300 bg-[#F8FAFC] p-3 text-xs text-[#0F1E36] focus:border-[#D49B2A] focus:bg-white focus:outline-none"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={includeLiveSnapshot}
                onChange={(e) => setIncludeLiveSnapshot(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 accent-[#D49B2A]"
              />
              <span>ডিপার্টমেন্টভিত্তিক আসল Google Sheet ডেটা (Leads/Files/Payments/HR) যুক্ত করুন</span>
            </label>

            {selectedAgent?.requiresApproval ? (
              <p className="text-[11px] text-[#9A6D14] bg-[#F3E5C2]/25 border border-[#F3E5C2] rounded-lg px-3 py-2">
                {selectedAgent.approvalReasonBn}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={!canRun || runningAgent}
              className="w-full inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#D49B2A] hover:bg-[#BC8720] disabled:opacity-60 px-4 py-2.5 text-xs font-semibold text-[#091324] cursor-pointer"
            >
              {runningAgent ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Gemini বাংলা রিপোর্ট তৈরি করছে...</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4" />
                  <span>
                    {selectedAgent ? `${selectedAgent.nameBn} রান করুন` : 'এজেন্ট রান করুন'}
                  </span>
                </>
              )}
            </button>
          </form>

          {/* Right: Live Structured Bengali Output */}
          <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
            {!activeTaskResult ? (
              <div className="py-12 text-center space-y-2">
                <Bot className="w-8 h-8 text-slate-300 mx-auto" />
                <p className="text-sm font-semibold text-[#0F1E36]">
                  এজেন্ট রান করলে এখানে স্ট্রাকচার্ড বাংলা আউটপুট দেখাবে
                </p>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  প্রতিটি রান স্বয়ংক্রিয়ভাবে Google Sheets-এর <span className="font-mono">AiTasks</span> ট্যাবে সংরক্ষিত হয় এবং সংশ্লিষ্ট সক্রিয় নলেজ বেস রুল মেনে চলে।
                </p>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-200">
                  <div>
                    <div className="text-xs text-slate-500 flex items-center gap-2 flex-wrap">
                      <span className="font-mono">{activeTaskResult.id}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {agentMap.get(activeTaskResult.assigned_agent)?.nameBn ||
                          activeTaskResult.assigned_agent}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={`font-semibold ${
                          formatTaskStatus(
                            activeTaskResult.status,
                            activeTaskResult.approval_status
                          ).color
                        }`}
                      >
                        {
                          formatTaskStatus(
                            activeTaskResult.status,
                            activeTaskResult.approval_status
                          ).label
                        }
                      </span>
                    </div>
                    <h4 className="font-serif text-lg font-semibold text-[#0F1E36] mt-1">
                      {parsedActiveOutput?.parsed?.title || 'AI এজেন্ট ফলাফল'}
                    </h4>
                  </div>

                  {canApprove &&
                  (activeTaskResult.status === 'needs_approval' ||
                    activeTaskResult.approval_status === 'pending') ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={processingTaskId === activeTaskResult.id}
                        onClick={() =>
                          void handleApprovalDecision(activeTaskResult.id, 'approve_task')
                        }
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[#16A34A] hover:bg-[#15803D] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>অনুমোদন দিন</span>
                      </button>
                      <button
                        type="button"
                        disabled={processingTaskId === activeTaskResult.id}
                        onClick={() =>
                          void handleApprovalDecision(activeTaskResult.id, 'reject_task')
                        }
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-red-300 bg-white hover:bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 cursor-pointer"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>বাতিল</span>
                      </button>
                    </div>
                  ) : null}
                </div>

                {parsedActiveOutput?.errorText ? (
                  <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-xs text-red-800">
                    {parsedActiveOutput.errorText}
                  </div>
                ) : parsedActiveOutput?.parsed ? (
                  <div className="space-y-5 text-sm text-slate-700">
                    <div>
                      <p className="text-xs font-semibold text-[#0F1E36] mb-1">সারসংক্ষেপ</p>
                      <p className="leading-relaxed">
                        {parsedActiveOutput.parsed.executive_summary}
                      </p>
                    </div>

                    {parsedActiveOutput.parsed.action_items.length > 0 ? (
                      <div className="pt-4 border-t border-slate-100">
                        <p className="text-xs font-semibold text-[#0F1E36] mb-2">করণীয় ধাপসমূহ</p>
                        <ol className="list-decimal pl-5 space-y-1.5 text-xs sm:text-sm">
                          {parsedActiveOutput.parsed.action_items.map((step, i) => (
                            <li key={i}>{step}</li>
                          ))}
                        </ol>
                      </div>
                    ) : null}

                    {parsedActiveOutput.parsed.risks_or_compliance_flags.length > 0 ? (
                      <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-4 space-y-1.5">
                        <p className="text-xs font-semibold text-amber-900">
                          ঝুঁকি ও কমপ্লায়েন্স সতর্কতা
                        </p>
                        <ul className="list-disc pl-5 space-y-1 text-xs text-amber-950">
                          {parsedActiveOutput.parsed.risks_or_compliance_flags.map((flag, i) => (
                            <li key={i}>{flag}</li>
                          ))}
                        </ul>
                      </div>
                    ) : null}

                    {parsedActiveOutput.parsed.deliverable_text ? (
                      <div className="pt-4 border-t border-slate-100 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-[#0F1E36]">
                            প্রস্তুতকৃত মূল ড্রাফট / স্ক্রিপ্ট / রিপোর্ট
                          </p>
                          <button
                            type="button"
                            onClick={() =>
                              void handleCopyText(
                                activeTaskResult.id,
                                parsedActiveOutput.parsed!.deliverable_text
                              )
                            }
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-[#0F1E36] cursor-pointer"
                          >
                            {copiedId === activeTaskResult.id ? (
                              <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                            ) : (
                              <ClipboardCopy className="w-3.5 h-3.5" />
                            )}
                            <span>{copiedId === activeTaskResult.id ? 'কপি হয়েছে' : 'কপি'}</span>
                          </button>
                        </div>
                        <div className="whitespace-pre-wrap rounded-lg border border-slate-200 bg-[#F8FAFC] p-4 text-xs sm:text-sm leading-relaxed text-[#0F1E36]">
                          {parsedActiveOutput.parsed.deliverable_text}
                        </div>
                      </div>
                    ) : null}

                    <div className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-slate-600">
                      <div>
                        <p className="font-semibold text-[#0F1E36]">পরবর্তী প্রস্তাবিত এজেন্ট</p>
                        <p className="mt-0.5">
                          {parsedActiveOutput.parsed.recommended_next_agent || 'নির্ধারিত নয়'}
                        </p>
                      </div>
                      <div>
                        <p className="font-semibold text-[#0F1E36]">ভেরিফিকেশন নোট</p>
                        <p className="mt-0.5">
                          {parsedActiveOutput.parsed.confidence_note || '—'}
                        </p>
                      </div>
                    </div>

                    {canPublishMeta &&
                    activeTaskResult.approval_status === 'approved' &&
                    isSocialPublishableTask(activeTaskResult) ? (
                      <MetaSocialPublishBox
                        task={activeTaskResult}
                        metaStatus={
                          workspace.metaStatus || {
                            facebookConfigured: false,
                            instagramConfigured: false,
                            webhookConfigured: false,
                          }
                        }
                        onPostAction={postAiTeamAction}
                        onPublished={async (updatedTask) => {
                          if (updatedTask) setActiveTaskResult(updatedTask);
                          await fetchWorkspace();
                        }}
                        onToast={onToast}
                      />
                    ) : null}

                    <p className="font-mono text-[11px] text-slate-400 pt-2 border-t border-slate-100">
                      {activeTaskResult.tokens_or_cost_note}
                      {lastLiveContextLabel ? ` · লাইভ ডেটা: ${lastLiveContextLabel}` : ''}
                    </p>
                  </div>
                ) : null}
              </>
            )}
          </div>
        </div>
      ) : null}

      {/* ==================================================================== */}
      {/* VIEW 3: TASK LOG & HUMAN-IN-THE-LOOP APPROVAL INBOX                  */}
      {/* ==================================================================== */}
      {subView === 'tasks' ? (
        <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 rounded-lg bg-[#F8FAFC] border border-slate-200 overflow-x-auto">
              {(
                [
                  { id: 'all', label: `সব (${workspace.aiTasks.length})` },
                  { id: 'pending', label: `অ্যাপ্রুভাল পেন্ডিং (${workspace.summary.pendingApprovals})` },
                  { id: 'completed', label: 'সম্পন্ন / অনুমোদিত' },
                  { id: 'failed', label: 'বাতিল / ব্যর্থ' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setTaskFilter(f.id)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
                    taskFilter === f.id
                      ? 'bg-white text-[#0F1E36] shadow-xs'
                      : 'text-slate-600 hover:text-[#0F1E36]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <input
              value={taskSearch}
              onChange={(e) => setTaskSearch(e.target.value)}
              placeholder="এজেন্ট, আইডি বা টাস্ক খুঁজুন..."
              className="min-h-[38px] w-full md:w-64 rounded-lg border border-slate-300 bg-[#F8FAFC] px-3 text-xs text-[#0F1E36] focus:border-[#D49B2A] focus:bg-white focus:outline-none"
            />
          </div>

          {filteredTasks.length === 0 ? (
            <div className="py-12 text-center space-y-2 border-t border-slate-100">
              <p className="text-sm font-semibold text-[#0F1E36]">কোনো AI টাস্ক লগ পাওয়া যায়নি</p>
              <p className="text-xs text-slate-500">
                এজেন্ট টাস্ক রানার থেকে প্রথম টাস্ক চালালেই এখানে লগ ও অ্যাপ্রুভাল তালিকা দেখাবে।
              </p>
              {canRun ? (
                <button
                  type="button"
                  onClick={() => setSubView('runner')}
                  className="mt-2 inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#0F1E36] px-4 py-2 text-xs font-semibold text-[#F3E5C2] cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>প্রথম AI টাস্ক চালান</span>
                </button>
              ) : null}
            </div>
          ) : (
            <div className="divide-y divide-slate-200 border-t border-slate-200">
              {filteredTasks.map((task) => {
                const agentInfo = agentMap.get(task.assigned_agent);
                const statusMeta = formatTaskStatus(task.status, task.approval_status);
                const isExpanded = expandedTaskId === task.id;
                const parsed = isExpanded ? parseStructuredOutput(task.output_json) : null;
                const isPendingApproval =
                  task.status === 'needs_approval' || task.approval_status === 'pending';

                return (
                  <div key={task.id} className="py-4 space-y-3">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                          <span className="font-mono text-[#0F1E36] font-medium">{task.id}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#0F1E36]">
                            {agentInfo?.nameBn || task.assigned_agent}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className={`font-semibold ${statusMeta.color}`}>
                            {statusMeta.label}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {task.created_at.replace('T', ' ').slice(0, 16)}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-700 truncate">
                          {task.input_summary}
                        </p>
                        <p className="text-[11px] text-slate-500 font-mono">
                          ট্রিগার: {task.triggered_by}
                          {task.tokens_or_cost_note ? ` · ${task.tokens_or_cost_note}` : ''}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setExpandedTaskId(isExpanded ? null : task.id)}
                          className="min-h-[34px] rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-[#0F1E36] hover:border-[#0F1E36] cursor-pointer"
                        >
                          {isExpanded ? 'বন্ধ করুন' : 'রিপোর্ট দেখুন'}
                        </button>
                        {canApprove && isPendingApproval ? (
                          <>
                            <button
                              type="button"
                              disabled={processingTaskId === task.id}
                              onClick={() => void handleApprovalDecision(task.id, 'approve_task')}
                              className="inline-flex min-h-[34px] items-center gap-1 rounded-md bg-[#16A34A] hover:bg-[#15803D] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>অনুমোদন</span>
                            </button>
                            <button
                              type="button"
                              disabled={processingTaskId === task.id}
                              onClick={() => void handleApprovalDecision(task.id, 'reject_task')}
                              className="inline-flex min-h-[34px] items-center gap-1 rounded-md border border-red-300 bg-white hover:bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700 cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                              <span>বাতিল</span>
                            </button>
                          </>
                        ) : null}
                        {canPublishMeta &&
                        task.approval_status === 'approved' &&
                        isSocialPublishableTask(task) ? (
                          <button
                            type="button"
                            onClick={() =>
                              setMetaPublishTaskId(metaPublishTaskId === task.id ? null : task.id)
                            }
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-md bg-[#0F1E36] hover:bg-[#193052] px-3 py-1.5 text-xs font-semibold text-[#F3E5C2] cursor-pointer"
                          >
                            <Send className="w-3 h-3" />
                            <span>Meta-তে পোস্ট করুন</span>
                          </button>
                        ) : null}
                        {canApprove ? (
                          <button
                            type="button"
                            disabled={processingTaskId === task.id}
                            onClick={() => void handleDeleteTask(task)}
                            aria-label={`Delete task ${task.id}`}
                            className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        ) : null}
                      </div>
                    </div>

                    {metaPublishTaskId === task.id &&
                    canPublishMeta &&
                    task.approval_status === 'approved' &&
                    isSocialPublishableTask(task) ? (
                      <MetaSocialPublishBox
                        task={task}
                        defaultOpen
                        metaStatus={
                          workspace.metaStatus || {
                            facebookConfigured: false,
                            instagramConfigured: false,
                            webhookConfigured: false,
                          }
                        }
                        onPostAction={postAiTeamAction}
                        onPublished={async () => {
                          await fetchWorkspace();
                        }}
                        onToast={onToast}
                      />
                    ) : null}

                    {isExpanded && parsed ? (
                      <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-4 space-y-3 text-xs text-slate-700">
                        {parsed.errorText ? (
                          <p className="text-red-700 font-medium">{parsed.errorText}</p>
                        ) : parsed.parsed ? (
                          <>
                            <p className="text-sm font-semibold text-[#0F1E36]">
                              {parsed.parsed.title}
                            </p>
                            <p className="leading-relaxed">{parsed.parsed.executive_summary}</p>
                            {parsed.parsed.action_items.length > 0 ? (
                              <ol className="list-decimal pl-5 space-y-1">
                                {parsed.parsed.action_items.map((a, idx) => (
                                  <li key={idx}>{a}</li>
                                ))}
                              </ol>
                            ) : null}
                            {parsed.parsed.deliverable_text ? (
                              <div className="whitespace-pre-wrap rounded-md border border-slate-200 bg-white p-3 leading-relaxed text-[#0F1E36]">
                                {parsed.parsed.deliverable_text}
                              </div>
                            ) : null}
                          </>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      ) : null}

      {/* ==================================================================== */}
      {/* VIEW 4: HUMAN CALLING QUEUE (Agent 1, 2, 3 + AI Call Scripts)        */}
      {/* ==================================================================== */}
      {subView === 'calling' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Add / Assign Calling Queue Form */}
          <form
            onSubmit={handleCreateCallingItem}
            className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-5 space-y-3.5"
          >
            <div>
              <h3 className="font-serif text-base font-semibold text-[#0F1E36]">
                কলিং কিউ-তে নতুন লিড অ্যাসাইন
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Human Calling Agent 1, 2 বা 3-এর দৈনিক তালিকায় যোগ করুন।
              </p>
            </div>

            {leads.length > 0 ? (
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F1E36]">
                  CRM লিড থেকে দ্রুত আনুন (ঐচ্ছিক)
                </label>
                <select
                  value={newCallForm.lead_id}
                  onChange={(e) => {
                    const chosen = leads.find((l) => l.lead_id === e.target.value);
                    if (chosen) {
                      setNewCallForm((prev) => ({
                        ...prev,
                        lead_id: chosen.lead_id,
                        client_name: chosen.full_name,
                        phone: chosen.phone,
                        country: chosen.target_country,
                        visa_type: chosen.visa_category || 'Work Visa',
                      }));
                    } else {
                      setNewCallForm((prev) => ({ ...prev, lead_id: '' }));
                    }
                  }}
                  className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-[#F8FAFC] px-3 text-xs text-[#0F1E36]"
                >
                  <option value="">— ম্যানুয়ালি লিখুন অথবা লিড বাছুন —</option>
                  {leads.slice(0, 40).map((l) => (
                    <option key={l.lead_id} value={l.lead_id}>
                      {l.full_name} · {l.target_country} ({l.visa_category})
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F1E36]">
                ক্লায়েন্টের নাম *
              </label>
              <input
                required
                value={newCallForm.client_name}
                onChange={(e) => setNewCallForm((p) => ({ ...p, client_name: e.target.value }))}
                placeholder="যেমন: মো. রাকিবুল ইসলাম"
                className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-[#F8FAFC] px-3 text-xs text-[#0F1E36] focus:border-[#D49B2A] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F1E36]">
                ফোন নম্বর *
              </label>
              <input
                required
                value={newCallForm.phone}
                onChange={(e) => setNewCallForm((p) => ({ ...p, phone: e.target.value }))}
                placeholder="+8801XXXXXXXXX"
                className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-[#F8FAFC] px-3 font-mono text-xs text-[#0F1E36] focus:border-[#D49B2A] focus:bg-white focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F1E36]">দেশ</label>
                <input
                  value={newCallForm.country}
                  onChange={(e) => setNewCallForm((p) => ({ ...p, country: e.target.value }))}
                  placeholder="Germany / UAE"
                  className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-[#F8FAFC] px-3 text-xs text-[#0F1E36]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F1E36]">ভিসার ধরন</label>
                <select
                  value={newCallForm.visa_type}
                  onChange={(e) => setNewCallForm((p) => ({ ...p, visa_type: e.target.value }))}
                  className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-[#F8FAFC] px-2.5 text-xs text-[#0F1E36]"
                >
                  <option value="Work Visa">Work Visa</option>
                  <option value="Student Visa">Student Visa</option>
                  <option value="Tourist Visa">Tourist Visa</option>
                  <option value="Business Visa">Business Visa</option>
                  <option value="Family Visa">Family Visa</option>
                </select>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F1E36]">
                অ্যাসাইনকৃত হিউম্যান এজেন্ট
              </label>
              <select
                value={newCallForm.assigned_human_agent}
                onChange={(e) =>
                  setNewCallForm((p) => ({ ...p, assigned_human_agent: e.target.value }))
                }
                className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-[#F8FAFC] px-3 text-xs text-[#0F1E36]"
              >
                {HUMAN_CALLING_AGENTS.map((slot) => (
                  <option key={slot} value={slot}>
                    {slot}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F1E36]">
                প্রাথমিক নোট (ঐচ্ছিক)
              </label>
              <textarea
                rows={2}
                value={newCallForm.call_notes}
                onChange={(e) => setNewCallForm((p) => ({ ...p, call_notes: e.target.value }))}
                placeholder="যেমন: বিকাল ৪টার পর ফোনে ফ্রি থাকেন..."
                className="w-full rounded-lg border border-slate-300 bg-[#F8FAFC] p-2.5 text-xs text-[#0F1E36]"
              />
            </div>

            <button
              type="submit"
              disabled={!canCalling || savingCallItem}
              className="w-full inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg bg-[#0F1E36] hover:bg-[#193052] disabled:opacity-50 px-4 py-2 text-xs font-semibold text-[#F3E5C2] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{savingCallItem ? 'সংরক্ষণ হচ্ছে...' : 'কলিং কিউ-তে যোগ করুন'}</span>
            </button>
          </form>

          {/* Calling Queue List */}
          <section className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <h3 className="font-serif text-base font-semibold text-[#0F1E36]">
                  দৈনিক হিউম্যান কলিং কিউ ({filteredCallingQueue.length})
                </h3>
                {canCalling && canRun ? (
                  <button
                    type="button"
                    disabled={syncingCallingInQueue}
                    onClick={() => void handleQuickCallingSync()}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md bg-[#0F1E36] hover:bg-[#193052] disabled:opacity-60 px-3 py-1.5 text-xs font-semibold text-[#F3E5C2] cursor-pointer"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${syncingCallingInQueue ? 'animate-spin' : ''}`}
                    />
                    <span>
                      {syncingCallingInQueue
                        ? 'CRM সিঙ্ক হচ্ছে...'
                        : `CRM লিড অটো-সিঙ্ক (${workspace.unsyncedCallingLeadsCount || 0})`}
                    </span>
                  </button>
                ) : null}
              </div>
              <div className="flex items-center gap-1 p-1 rounded-lg bg-[#F8FAFC] border border-slate-200 overflow-x-auto">
                <button
                  type="button"
                  onClick={() => setCallingAgentFilter('all')}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
                    callingAgentFilter === 'all' ? 'bg-white text-[#0F1E36] shadow-xs' : 'text-slate-600'
                  }`}
                >
                  সবাই
                </button>
                {HUMAN_CALLING_AGENTS.map((slot) => (
                  <button
                    key={slot}
                    type="button"
                    onClick={() => setCallingAgentFilter(slot)}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
                      callingAgentFilter === slot
                        ? 'bg-white text-[#0F1E36] shadow-xs'
                        : 'text-slate-600'
                    }`}
                  >
                    {slot.replace('Human ', '')}
                  </button>
                ))}
              </div>
            </div>

            {handoverPreview ? (
              <div className="rounded-lg border border-[#D49B2A] bg-[#F3E5C2]/20 p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#0F1E36]">
                    Sales Closer AI হ্যান্ডওভার মেসেজ — {handoverPreview.clientName}
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        void handleCopyText('closer-handover', handoverPreview.message)
                      }
                      className="inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-1 text-[11px] font-medium text-[#0F1E36] cursor-pointer"
                    >
                      {copiedId === 'closer-handover' ? (
                        <Check className="w-3 h-3 text-[#16A34A]" />
                      ) : (
                        <ClipboardCopy className="w-3 h-3" />
                      )}
                      <span>{copiedId === 'closer-handover' ? 'কপি হয়েছে' : 'কপি'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setHandoverPreview(null)}
                      aria-label="Close handover preview"
                      className="text-slate-500 hover:text-[#0F1E36] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <p className="whitespace-pre-wrap text-xs leading-relaxed text-[#0F1E36]">
                  {handoverPreview.message}
                </p>
              </div>
            ) : null}

            {filteredCallingQueue.length === 0 ? (
              <div className="py-12 text-center space-y-1.5 border-t border-slate-100">
                <UserCheck className="w-7 h-7 text-slate-300 mx-auto" />
                <p className="text-sm font-semibold text-[#0F1E36]">কলিং কিউ খালি আছে</p>
                <p className="text-xs text-slate-500">
                  বাম পাশের ফর্ম থেকে লিড অ্যাসাইন করুন এবং এক ক্লিকে বাংলা AI কল স্ক্রিপ্ট তৈরি করুন।
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200 border-t border-slate-200">
                {filteredCallingQueue.map((item) => {
                  const statusMeta = CALL_STATUS_LABELS[item.call_status] || CALL_STATUS_LABELS.pending;
                  const showScript = expandedScriptId === item.id;
                  return (
                    <div key={item.id} className="py-4 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 text-xs">
                            <span className="font-semibold text-[#0F1E36]">{item.client_name}</span>
                            <span aria-hidden="true" className="text-slate-400">·</span>
                            <span className="font-mono text-slate-700">{item.phone}</span>
                            <span aria-hidden="true" className="text-slate-400">·</span>
                            <span className={`font-semibold ${statusMeta.tone}`}>{statusMeta.bn}</span>
                          </div>
                          <p className="text-xs text-slate-500">
                            {item.country || 'দেশ অনির্ধারিত'} · {item.visa_type} ·{' '}
                            {item.assigned_human_agent} · {item.date}
                          </p>
                          {item.call_notes ? (
                            <p className="text-xs text-slate-600">নোট: {item.call_notes}</p>
                          ) : null}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          {canCalling ? (
                            <select
                              aria-label={`Call status for ${item.client_name}`}
                              value={item.call_status}
                              onChange={(e) =>
                                void handleUpdateCallingItem(item, {
                                  call_status: e.target.value as CallingQueueStatus,
                                })
                              }
                              className="min-h-[34px] rounded-md border border-slate-300 bg-white px-2.5 text-xs text-[#0F1E36]"
                            >
                              {Object.entries(CALL_STATUS_LABELS).map(([k, v]) => (
                                <option key={k} value={k}>
                                  {v.bn}
                                </option>
                              ))}
                            </select>
                          ) : null}

                          {canCalling && canRun ? (
                            <button
                              type="button"
                              disabled={generatingScriptId === item.id}
                              onClick={() => void handleGenerateCallScript(item)}
                              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md bg-[#D49B2A] hover:bg-[#BC8720] disabled:opacity-60 px-3 py-1.5 text-xs font-semibold text-[#091324] whitespace-nowrap cursor-pointer"
                            >
                              {generatingScriptId === item.id ? (
                                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <Bot className="w-3.5 h-3.5" />
                              )}
                              <span>AI কল স্ক্রিপ্ট</span>
                            </button>
                          ) : null}

                          {canCalling && canRun && item.call_status === 'interested' ? (
                            <button
                              type="button"
                              disabled={handingOverId === item.id}
                              onClick={() => void handleCloserHandover(item)}
                              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md bg-[#16A34A] hover:bg-[#15803D] disabled:opacity-60 px-3 py-1.5 text-xs font-semibold text-white whitespace-nowrap cursor-pointer"
                            >
                              {handingOverId === item.id ? (
                                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              ) : (
                                <UserCheck className="w-3.5 h-3.5" />
                              )}
                              <span>Sales Closer-এ হ্যান্ডওভার</span>
                            </button>
                          ) : null}

                          {item.ai_call_script ? (
                            <button
                              type="button"
                              onClick={() => setExpandedScriptId(showScript ? null : item.id)}
                              className="min-h-[34px] rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-[#0F1E36] hover:border-[#0F1E36] cursor-pointer"
                            >
                              {showScript ? 'স্ক্রিপ্ট লুকান' : 'স্ক্রিপ্ট দেখুন'}
                            </button>
                          ) : null}

                          {canCalling ? (
                            <button
                              type="button"
                              onClick={() => void handleDeleteCallingItem(item)}
                              aria-label={`Delete calling item ${item.client_name}`}
                              className="flex h-8 w-8 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          ) : null}
                        </div>
                      </div>

                      {showScript && item.ai_call_script ? (
                        <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-4 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-semibold text-[#0F1E36]">
                              Calling Team Lead AI — বাংলা কলিং স্ক্রিপ্ট
                            </p>
                            <button
                              type="button"
                              onClick={() => void handleCopyText(item.id, item.ai_call_script)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-[#0F1E36] cursor-pointer"
                            >
                              {copiedId === item.id ? (
                                <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                              ) : (
                                <ClipboardCopy className="w-3.5 h-3.5" />
                              )}
                              <span>{copiedId === item.id ? 'কপি হয়েছে' : 'কপি'}</span>
                            </button>
                          </div>
                          <div className="whitespace-pre-wrap text-xs leading-relaxed text-[#0F1E36]">
                            {item.ai_call_script}
                          </div>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      ) : null}

      {/* ==================================================================== */}
      {/* VIEW 5: AI KNOWLEDGE BASE                                            */}
      {/* ==================================================================== */}
      {subView === 'knowledge' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Create / Edit Knowledge Entry */}
          <form
            onSubmit={handleSaveKb}
            className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-5 space-y-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="font-serif text-base font-semibold text-[#0F1E36]">
                  {editingKbId ? 'নলেজ রুল সম্পাদনা' : 'নতুন AI নলেজ রুল যোগ'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  সক্রিয় নীতিমালাগুলো প্রতিটি AI এজেন্টের প্রম্পটে স্বয়ংক্রিয়ভাবে যুক্ত হয়।
                </p>
              </div>
              {editingKbId ? (
                <button
                  type="button"
                  onClick={() => {
                    setEditingKbId(null);
                    setKbForm({
                      category: 'visa_rule',
                      country_or_region: 'Europe',
                      visa_type: 'Work Visa',
                      title: '',
                      content: '',
                      is_active: true,
                    });
                  }}
                  className="text-xs text-slate-500 hover:text-[#0F1E36] cursor-pointer"
                >
                  বাতিল
                </button>
              ) : null}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F1E36]">ক্যাটাগরি</label>
              <select
                value={kbForm.category}
                onChange={(e) =>
                  setKbForm((p) => ({ ...p, category: e.target.value as AiKnowledgeCategory }))
                }
                className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-[#F8FAFC] px-3 text-xs text-[#0F1E36]"
              >
                {Object.entries(KB_CATEGORY_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v.bn} ({v.en})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F1E36]">
                  দেশ / অঞ্চল
                </label>
                <input
                  value={kbForm.country_or_region}
                  onChange={(e) => setKbForm((p) => ({ ...p, country_or_region: e.target.value }))}
                  placeholder="Global / Europe / Germany"
                  className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-[#F8FAFC] px-3 text-xs text-[#0F1E36]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-[#0F1E36]">
                  ভিসার ধরন
                </label>
                <input
                  value={kbForm.visa_type}
                  onChange={(e) => setKbForm((p) => ({ ...p, visa_type: e.target.value }))}
                  placeholder="All / Work Visa / Student Visa"
                  className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-[#F8FAFC] px-3 text-xs text-[#0F1E36]"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F1E36]">শিরোনাম *</label>
              <input
                required
                value={kbForm.title}
                onChange={(e) => setKbForm((p) => ({ ...p, title: e.target.value }))}
                placeholder="যেমন: ইউরোপ ওয়ার্ক ভিসা পেমেন্ট ও কমপ্লায়েন্স নীতিমালা"
                className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-[#F8FAFC] px-3 text-xs text-[#0F1E36]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-[#0F1E36]">
                বিস্তারিত ভেরিফায়েড তথ্য / নিয়ম *
              </label>
              <textarea
                rows={5}
                required
                value={kbForm.content}
                onChange={(e) => setKbForm((p) => ({ ...p, content: e.target.value }))}
                placeholder="অ্যাম্বাসির নিয়ম, বয়সসীমা, নকল কাগজ যাচাই নির্দেশনা বা Wasia World-এর নিজস্ব নীতিমালা লিখুন..."
                className="w-full rounded-lg border border-slate-300 bg-[#F8FAFC] p-3 text-xs text-[#0F1E36]"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={kbForm.is_active}
                onChange={(e) => setKbForm((p) => ({ ...p, is_active: e.target.checked }))}
                className="h-4 w-4 rounded border-slate-300 accent-[#D49B2A]"
              />
              <span>সক্রিয় (AI এজেন্টদের প্রম্পটে যুক্ত থাকুক)</span>
            </label>

            <button
              type="submit"
              disabled={!canManageKb || savingKb}
              className="w-full inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-lg bg-[#0F1E36] hover:bg-[#193052] disabled:opacity-50 px-4 py-2 text-xs font-semibold text-[#F3E5C2] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{savingKb ? 'সংরক্ষণ হচ্ছে...' : editingKbId ? 'আপডেট সেভ করুন' : 'নলেজ বেসে যোগ করুন'}</span>
            </button>
          </form>

          {/* Knowledge Entries List */}
          <section className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="font-serif text-base font-semibold text-[#0F1E36]">
                ভেরিফায়েড AI নলেজ বেস ({filteredKb.length})
              </h3>
              <div className="flex items-center gap-1 p-1 rounded-lg bg-[#F8FAFC] border border-slate-200 overflow-x-auto">
                <button
                  type="button"
                  onClick={() => setKbFilter('all')}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
                    kbFilter === 'all' ? 'bg-white text-[#0F1E36] shadow-xs' : 'text-slate-600'
                  }`}
                >
                  সব
                </button>
                {Object.entries(KB_CATEGORY_LABELS).map(([k, v]) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setKbFilter(k as AiKnowledgeCategory)}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-medium whitespace-nowrap cursor-pointer ${
                      kbFilter === k ? 'bg-white text-[#0F1E36] shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    {v.bn}
                  </button>
                ))}
              </div>
            </div>

            {filteredKb.length === 0 ? (
              <div className="py-12 text-center space-y-1.5 border-t border-slate-100">
                <BookOpen className="w-7 h-7 text-slate-300 mx-auto" />
                <p className="text-sm font-semibold text-[#0F1E36]">এখনো কোনো নলেজ রুল যোগ করা হয়নি</p>
                <p className="text-xs text-slate-500">
                  ভিসা নিয়ম, কান্ট্রি এক্সপার্ট নোট বা কমপ্লায়েন্স নীতিমালা যোগ করলে সব AI এজেন্ট নির্ভুলভাবে তা অনুসরণ করবে।
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-200 border-t border-slate-200">
                {filteredKb.map((entry) => (
                  <article key={entry.id} className="py-4 space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-slate-500">
                          <span className="font-medium text-[#0F1E36]">
                            {KB_CATEGORY_LABELS[entry.category]?.bn || entry.category}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{entry.country_or_region}</span>
                          <span aria-hidden="true">·</span>
                          <span>{entry.visa_type}</span>
                          <span aria-hidden="true">·</span>
                          <span className={entry.is_active ? 'text-[#16A34A] font-medium' : 'text-slate-400'}>
                            {entry.is_active ? 'সক্রিয়' : 'নিষ্ক্রিয়'}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{entry.last_verified_at}</span>
                        </div>
                        <h4 className="text-sm font-semibold text-[#0F1E36]">{entry.title}</h4>
                      </div>

                      {canManageKb ? (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingKbId(entry.id);
                              setKbForm({
                                category: entry.category,
                                country_or_region: entry.country_or_region,
                                visa_type: entry.visa_type,
                                title: entry.title,
                                content: entry.content,
                                is_active: entry.is_active,
                              });
                            }}
                            className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-[#0F1E36] hover:border-[#0F1E36] cursor-pointer"
                          >
                            এডিট
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteKb(entry)}
                            aria-label={`Delete KB entry ${entry.title}`}
                            className="flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : null}
                    </div>
                    <p className="text-xs leading-relaxed text-slate-600 whitespace-pre-wrap">
                      {entry.content}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : null}
    </div>
  );
}
