'use client';

import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCopy,
  RefreshCw,
  RotateCcw,
  Send,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type {
  AiTaskRecord,
  CountryProgram,
  Lead,
  StudentFile,
} from '@/lib/types';
import type {
  AiDepartmentId,
  AiStructuredAgentOutput,
  AiSubRoleDefinition,
  GeminiModelTier,
} from '@/lib/ai-team/registry';

export interface DrawerAgentInfo {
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

export interface ConfiguredGeminiModelsInfo {
  fastModel: string;
  proModel: string;
  defaultModel: string;
}

export interface DrawerChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: string;
  task?: AiTaskRecord;
  parsed?: AiStructuredAgentOutput | null;
  liveContextLabel?: string;
  usedKnowledgeCount?: number;
  errorText?: string;
}

interface AiAgentWorkspaceDrawerProps {
  open: boolean;
  agent: DrawerAgentInfo | null;
  allAgents: DrawerAgentInfo[];
  initialSubRoleId?: string;
  token: string;
  canRun: boolean;
  canApprove: boolean;
  geminiConfigured: boolean;
  geminiModels: ConfiguredGeminiModelsInfo;
  countries: CountryProgram[];
  leads: Lead[];
  students: StudentFile[];
  onClose: () => void;
  onSelectAgent: (agentId: string, subRoleId?: string) => void;
  onTaskCreated: (task: AiTaskRecord) => void;
  onApproveTask: (task: AiTaskRecord) => Promise<void>;
  onToast: (type: 'ok' | 'err', text: string) => void;
}

export function AiAgentWorkspaceDrawer({
  open,
  agent,
  allAgents,
  initialSubRoleId,
  token,
  canRun,
  canApprove,
  geminiConfigured,
  geminiModels,
  countries,
  leads,
  students,
  onClose,
  onSelectAgent,
  onTaskCreated,
  onApproveTask,
  onToast,
}: AiAgentWorkspaceDrawerProps) {
  const [subRoleId, setSubRoleId] = useState('');
  const [modelTier, setModelTier] = useState<GeminiModelTier>('fast');
  const [targetKey, setTargetKey] = useState('');
  const [country, setCountry] = useState('');
  const [visaType, setVisaType] = useState('');
  const [includeLiveSnapshot, setIncludeLiveSnapshot] = useState(true);
  const [showContextControls, setShowContextControls] = useState(false);

  const [promptInput, setPromptInput] = useState('');
  const [running, setRunning] = useState(false);
  const [approvingId, setApprovingId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState('');
  const [sessionsByAgent, setSessionsByAgent] = useState<Record<string, DrawerChatMessage[]>>({});

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const activeMessages = useMemo(
    () => (agent ? sessionsByAgent[agent.id] || [] : []),
    [agent, sessionsByAgent]
  );

  // Sync defaults when opened or agent changes
  useEffect(() => {
    if (!agent) return;
    setModelTier(agent.defaultModel || 'fast');
    setSubRoleId(initialSubRoleId || agent.subRoles?.[0]?.id || '');
    setShowContextControls(Boolean(agent.subRoles && agent.subRoles.length > 0));
  }, [agent, initialSubRoleId]);

  // Escape key closes drawer
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  // Scroll to bottom on new turn
  useEffect(() => {
    if (open && activeMessages.length > 0) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }
  }, [open, activeMessages.length, running]);

  const parentAgentName = useMemo(() => {
    if (!agent?.reportsTo) return 'CEO (সুপার অ্যাডমিন)';
    const parent = allAgents.find((a) => a.id === agent.reportsTo);
    return parent ? parent.nameBn : 'General Manager';
  }, [agent, allAgents]);

  if (!open || !agent) return null;

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(key);
      onToast('ok', 'আউটপুট ক্লিপবোর্ডে কপি হয়েছে।');
      window.setTimeout(() => setCopiedId(''), 1800);
    } catch {
      onToast('err', 'ক্লিপবোর্ডে কপি করা যায়নি।');
    }
  };

  const resetSession = () => {
    setSessionsByAgent((prev) => ({ ...prev, [agent.id]: [] }));
    setPromptInput('');
    onToast('ok', `${agent.nameBn}-এর নতুন চ্যাট সেশন শুরু হয়েছে।`);
  };

  const sendPrompt = async (textToSend: string) => {
    const cleanPrompt = textToSend.trim();
    if (!cleanPrompt || !canRun || running) return;

    if (!geminiConfigured) {
      onToast('err', 'সার্ভারে GEMINI_API_KEY কনফিগার করা নেই।');
      return;
    }

    const userMsg: DrawerChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: cleanPrompt,
      createdAt: new Date().toISOString(),
    };

    const priorTurns = activeMessages
      .filter((m) => !m.errorText)
      .slice(-8)
      .map((m) => ({
        role: m.role,
        text:
          m.role === 'assistant' && m.parsed
            ? `${m.parsed.title}: ${m.parsed.executive_summary}\n${m.parsed.deliverable_text.slice(0, 700)}`
            : m.text,
      }));

    setSessionsByAgent((prev) => ({
      ...prev,
      [agent.id]: [...(prev[agent.id] || []), userMsg],
    }));
    setPromptInput('');
    setRunning(true);

    const [targetKind, targetId] = targetKey.includes(':') ? targetKey.split(':') : ['', ''];

    try {
      const res = await fetch('/api/admin/ai-team', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: 'run_agent',
          payload: {
            agentId: agent.id,
            subRoleId: subRoleId || undefined,
            modelOverride: modelTier,
            studentId: targetKind === 'student' ? targetId : undefined,
            leadId: targetKind === 'lead' ? targetId : undefined,
            country: country || undefined,
            visaType: visaType || undefined,
            includeLiveSnapshot,
            prompt: cleanPrompt,
            conversationHistory: priorTurns,
          },
        }),
      });

      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        task?: AiTaskRecord;
        parsedOutput?: AiStructuredAgentOutput;
        usedKnowledgeCount?: number;
        liveContextLabel?: string;
      };

      if (!res.ok || !json.ok || !json.task) {
        const errMsg = json.error || 'AI এজেন্ট চালাতে সমস্যা হয়েছে। অনুগ্রহ করে পুনরায় চেষ্টা করুন।';
        const errAssistantMsg: DrawerChatMessage = {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: '',
          createdAt: new Date().toISOString(),
          task: json.task,
          errorText: errMsg,
        };
        setSessionsByAgent((prev) => ({
          ...prev,
          [agent.id]: [...(prev[agent.id] || []), errAssistantMsg],
        }));
        if (json.task) onTaskCreated(json.task);
        onToast('err', errMsg);
        return;
      }

      const assistantMsg: DrawerChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: json.parsedOutput?.deliverable_text || json.parsedOutput?.executive_summary || '',
        createdAt: json.task.created_at || new Date().toISOString(),
        task: json.task,
        parsed: json.parsedOutput || null,
        liveContextLabel: json.liveContextLabel,
        usedKnowledgeCount: json.usedKnowledgeCount,
      };

      setSessionsByAgent((prev) => ({
        ...prev,
        [agent.id]: [...(prev[agent.id] || []), assistantMsg],
      }));
      onTaskCreated(json.task);
      onToast(
        'ok',
        json.task.status === 'needs_approval'
          ? `${agent.nameBn} আউটপুট তৈরি করেছে — অ্যাডমিন অ্যাপ্রুভালের জন্য প্রস্তুত।`
          : `${agent.nameBn} উত্তর তৈরি ও টাস্ক লগে সংরক্ষণ করেছে।`
      );
    } catch {
      const errMsg = 'নেটওয়ার্ক ত্রুটির কারণে AI এজেন্টের সাথে সংযোগ বিচ্ছিন্ন হয়েছে।';
      setSessionsByAgent((prev) => ({
        ...prev,
        [agent.id]: [
          ...(prev[agent.id] || []),
          {
            id: `e-${Date.now()}`,
            role: 'assistant',
            text: '',
            createdAt: new Date().toISOString(),
            errorText: errMsg,
          },
        ],
      }));
      onToast('err', errMsg);
    } finally {
      setRunning(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendPrompt(promptInput);
  };

  const handleInlineApprove = async (msg: DrawerChatMessage) => {
    if (!msg.task || !canApprove) return;
    setApprovingId(msg.task.id);
    try {
      await onApproveTask(msg.task);
      setSessionsByAgent((prev) => ({
        ...prev,
        [agent.id]: (prev[agent.id] || []).map((m) =>
          m.id === msg.id && m.task
            ? {
                ...m,
                task: { ...m.task, status: 'completed', approval_status: 'approved' },
              }
            : m
        ),
      }));
    } finally {
      setApprovingId(null);
    }
  };

  const findNextAgentMatch = (recommendedText: string): DrawerAgentInfo | null => {
    if (!recommendedText) return null;
    const lower = recommendedText.toLowerCase();
    return (
      allAgents.find(
        (candidate) =>
          candidate.id !== agent.id &&
          (lower.includes(candidate.nameEn.toLowerCase()) ||
            lower.includes(candidate.nameBn.toLowerCase()) ||
            lower.includes(candidate.id.replace(/_/g, ' ')))
      ) || null
    );
  };

  const activeModelName =
    modelTier === 'pro' ? geminiModels.proModel : geminiModels.fastModel;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#0F1E36]/35 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={`${agent.nameBn} Workspace`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl bg-white h-full border-l border-slate-200 flex flex-col shadow-2xl">
        {/* Drawer Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-start justify-between gap-4 bg-white shrink-0">
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-[#0F1E36] truncate">
              {agent.nameBn}
              <span className="text-slate-400 font-normal ml-2 text-sm">{agent.nameEn}</span>
            </h3>
            <p className="text-xs text-slate-500 mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <span>{agent.titleBn}</span>
              <span aria-hidden="true">·</span>
              <span>রিপোর্ট: {parentAgentName}</span>
              {agent.requiresApproval ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#9A6D14] font-medium">অ্যাপ্রুভাল বাধ্যতামূলক</span>
                </>
              ) : null}
            </p>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {activeMessages.length > 0 ? (
              <button
                type="button"
                onClick={resetSession}
                title="নতুন চ্যাট সেশন"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-[#0F1E36] border border-slate-200 rounded-md transition-colors whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>নতুন সেশন</span>
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setShowContextControls((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium border rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                showContextControls || targetKey || country
                  ? 'border-[#0F1E36] bg-[#0F1E36] text-white'
                  : 'border-slate-200 text-slate-600 hover:text-[#0F1E36]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>কনটেক্সট</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close workspace drawer"
              className="p-2 text-slate-400 hover:text-[#0F1E36] rounded-md transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Collapsible Live Context & Sub-role Bar */}
        {showContextControls ? (
          <div className="px-6 py-4 bg-[#F8FAFC] border-b border-slate-200 space-y-3 shrink-0">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {agent.subRoles && agent.subRoles.length > 0 ? (
                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">
                    স্পেশালাইজড সাব-রোল
                  </label>
                  <select
                    value={subRoleId}
                    onChange={(e) => setSubRoleId(e.target.value)}
                    className="w-full h-9 px-2.5 text-xs bg-white border border-slate-200 rounded-md text-[#0F1E36] focus:border-[#D49B2A] focus:outline-none"
                  >
                    {agent.subRoles.map((sr) => (
                      <option key={sr.id} value={sr.id}>
                        {sr.nameBn} ({sr.nameEn})
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}

              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  লাইভ ক্লায়েন্ট ফাইল বা CRM লিড (ঐচ্ছিক)
                </label>
                <select
                  value={targetKey}
                  onChange={(e) => setTargetKey(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs bg-white border border-slate-200 rounded-md text-[#0F1E36] focus:border-[#D49B2A] focus:outline-none"
                >
                  <option value="">সাধারণ ডিপার্টমেন্ট ডেটা (স্বয়ংক্রিয়)</option>
                  {students.length > 0 ? (
                    <optgroup label="সক্রিয় ভিসা ফাইল (Students)">
                      {students.slice(0, 30).map((s) => (
                        <option key={s.student_id} value={`student:${s.student_id}`}>
                          {s.student_id} · {s.full_name} ({s.target_country})
                        </option>
                      ))}
                    </optgroup>
                  ) : null}
                  {leads.length > 0 ? (
                    <optgroup label="সাম্প্রতিক CRM লিড">
                      {leads.slice(0, 30).map((l) => (
                        <option key={l.lead_id} value={`lead:${l.lead_id}`}>
                          {l.lead_id} · {l.full_name} ({l.target_country || 'দেশ অনির্ধারিত'})
                        </option>
                      ))}
                    </optgroup>
                  ) : null}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  লক্ষ্য দেশ (ঐচ্ছিক)
                </label>
                <select
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs bg-white border border-slate-200 rounded-md text-[#0F1E36] focus:border-[#D49B2A] focus:outline-none"
                >
                  <option value="">যেকোনো দেশ</option>
                  {countries.map((c) => (
                    <option key={c.slug} value={c.name_en}>
                      {c.name_bn || c.name_en} ({c.name_en})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-1">
                  ভিসার ধরন (ঐচ্ছিক)
                </label>
                <select
                  value={visaType}
                  onChange={(e) => setVisaType(e.target.value)}
                  className="w-full h-9 px-2.5 text-xs bg-white border border-slate-200 rounded-md text-[#0F1E36] focus:border-[#D49B2A] focus:outline-none"
                >
                  <option value="">যেকোনো ভিসা</option>
                  <option value="Work Visa">Work Visa</option>
                  <option value="Student Visa">Student Visa</option>
                  <option value="Tourist Visa">Tourist Visa</option>
                  <option value="Business Visa">Business Visa</option>
                  <option value="Family Visa">Family Visa</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeLiveSnapshot}
                  onChange={(e) => setIncludeLiveSnapshot(e.target.checked)}
                  className="accent-[#0F1E36]"
                />
                <span>লাইভ Google Sheets ডেটা ও Knowledge Base যুক্ত রাখুন</span>
              </label>

              <div className="flex items-center gap-2">
                <span className="text-[11px] text-slate-500">মডেল টিয়ার:</span>
                <select
                  value={modelTier}
                  onChange={(e) => setModelTier(e.target.value as GeminiModelTier)}
                  className="h-8 px-2 text-xs font-mono bg-white border border-slate-200 rounded-md text-[#0F1E36] focus:border-[#D49B2A] focus:outline-none"
                >
                  <option value="fast">Fast · {geminiModels.fastModel}</option>
                  <option value="pro">Pro · {geminiModels.proModel}</option>
                </select>
              </div>
            </div>
          </div>
        ) : (
          <div className="px-6 py-2 bg-[#F8FAFC] border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 shrink-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[#0F1E36]">{activeModelName}</span>
              {subRoleId && agent.subRoles?.length ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span>
                    সাব-রোল: {agent.subRoles.find((s) => s.id === subRoleId)?.nameBn || subRoleId}
                  </span>
                </>
              ) : null}
              {targetKey ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#0F1E36] font-medium">ক্লায়েন্ট কনটেক্সট যুক্ত</span>
                </>
              ) : null}
              {country ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{country}</span>
                </>
              ) : null}
            </div>
            <span>লাইভ ডেটা: {includeLiveSnapshot ? 'চালু' : 'বন্ধ'}</span>
          </div>
        )}

        {/* Scrollable Multi-Turn Conversation Canvas */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5 bg-white">
          {activeMessages.length === 0 ? (
            <div className="space-y-6 py-2">
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-500">মূল দায়িত্বসমূহ</p>
                <ul className="space-y-1.5 text-sm text-[#1E293B]">
                  {agent.responsibilitiesBn.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-[#D49B2A] font-semibold mt-0.5">—</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {agent.approvalReasonBn ? (
                <p className="text-xs text-[#9A6D14] py-2.5 border-y border-slate-100">
                  অ্যাপ্রুভাল নীতিমালা: {agent.approvalReasonBn}
                </p>
              ) : null}

              {agent.quickPrompts.length > 0 ? (
                <div className="space-y-2.5">
                  <p className="text-xs font-semibold text-slate-500">
                    ১-ক্লিকে কাজ শুরু করুন (অথবা নিচে নিজস্ব নির্দেশনা লিখুন)
                  </p>
                  <div className="space-y-2">
                    {agent.quickPrompts.map((qp, idx) => (
                      <button
                        key={idx}
                        type="button"
                        disabled={!canRun || running}
                        onClick={() => void sendPrompt(qp.prompt)}
                        className="w-full text-left px-4 py-3 rounded-lg border border-slate-200 hover:border-[#0F1E36] hover:bg-[#F8FAFC] transition-colors flex items-center justify-between gap-3 cursor-pointer disabled:opacity-50"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#0F1E36]">{qp.labelBn}</p>
                          <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{qp.prompt}</p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          ) : (
            activeMessages.map((msg) => {
              if (msg.role === 'user') {
                return (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-[85%] bg-[#0F1E36] text-white rounded-lg px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap">
                      {msg.text}
                    </div>
                  </div>
                );
              }

              if (msg.errorText) {
                return (
                  <div
                    key={msg.id}
                    className="border border-red-200 bg-red-50/60 rounded-lg p-4 text-xs text-red-800 space-y-2"
                  >
                    <p className="font-semibold">রেসপন্স তৈরি করা যায়নি</p>
                    <p className="leading-relaxed">{msg.errorText}</p>
                  </div>
                );
              }

              const parsed = msg.parsed;
              const task = msg.task;
              const isPendingApproval =
                task && (task.status === 'needs_approval' || task.approval_status === 'pending');
              const isApproved = task && task.approval_status === 'approved';
              const fullCopyText = parsed
                ? [
                    parsed.title,
                    '',
                    parsed.executive_summary,
                    '',
                    parsed.deliverable_text,
                    parsed.action_items.length > 0
                      ? `\nকরণীয় তালিকা:\n${parsed.action_items.map((a, i) => `${i + 1}. ${a}`).join('\n')}`
                      : '',
                  ]
                    .filter(Boolean)
                    .join('\n')
                : msg.text;
              const nextAgent = parsed
                ? findNextAgentMatch(parsed.recommended_next_agent)
                : null;

              return (
                <div
                  key={msg.id}
                  className="border border-slate-200 rounded-lg bg-[#F8FAFC]/60 p-4 space-y-3.5"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2 pb-2.5 border-b border-slate-200/80">
                    <h4 className="text-sm font-semibold text-[#0F1E36]">
                      {parsed?.title || agent.nameBn}
                    </h4>
                    <div className="text-[11px] font-mono tabular-nums text-slate-500 flex items-center gap-2">
                      {task?.id ? <span>{task.id}</span> : null}
                      {isPendingApproval ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-sans font-medium text-[#9A6D14]">
                            অ্যাপ্রুভাল পেন্ডিং
                          </span>
                        </>
                      ) : isApproved ? (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-sans font-medium text-[#16A34A]">অনুমোদিত</span>
                        </>
                      ) : (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-sans text-[#16A34A]">সংরক্ষিত</span>
                        </>
                      )}
                    </div>
                  </div>

                  {parsed?.executive_summary ? (
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {parsed.executive_summary}
                    </p>
                  ) : null}

                  {parsed?.deliverable_text ? (
                    <div className="bg-white border border-slate-200 rounded-md p-4 text-sm text-[#1E293B] whitespace-pre-wrap leading-relaxed">
                      {parsed.deliverable_text}
                    </div>
                  ) : null}

                  {parsed && parsed.action_items.length > 0 ? (
                    <div className="space-y-1.5">
                      <p className="text-[11px] font-semibold text-slate-500">পরবর্তী করণীয়</p>
                      <ol className="list-decimal list-inside space-y-1 text-xs text-[#1E293B]">
                        {parsed.action_items.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ol>
                    </div>
                  ) : null}

                  {parsed && parsed.risks_or_compliance_flags.length > 0 ? (
                    <div className="pt-2 border-t border-slate-200/70 space-y-1">
                      <p className="text-[11px] font-semibold text-[#9A6D14]">
                        সতর্কতা ও কমপ্লায়েন্স নোট
                      </p>
                      <ul className="space-y-1 text-xs text-slate-700">
                        {parsed.risks_or_compliance_flags.map((flag, idx) => (
                          <li key={idx}>— {flag}</li>
                        ))}
                      </ul>
                    </div>
                  ) : null}

                  <div className="pt-2.5 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void copyText(msg.id, fullCopyText)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F1E36] bg-white border border-slate-200 hover:border-[#0F1E36] rounded-md transition-colors whitespace-nowrap cursor-pointer"
                      >
                        {copiedId === msg.id ? (
                          <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                        ) : (
                          <ClipboardCopy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedId === msg.id ? 'কপি হয়েছে' : 'কপি করুন'}</span>
                      </button>

                      {isPendingApproval && canApprove && task ? (
                        <button
                          type="button"
                          disabled={approvingId === task.id}
                          onClick={() => void handleInlineApprove(msg)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#16A34A] hover:bg-[#15803D] rounded-md transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>
                            {approvingId === task.id ? 'অনুমোদন হচ্ছে...' : 'অ্যাপ্রুভ করুন'}
                          </span>
                        </button>
                      ) : null}

                      {nextAgent ? (
                        <button
                          type="button"
                          onClick={() => onSelectAgent(nextAgent.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-[#0F1E36] rounded-md transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <span>{nextAgent.nameBn}-এ যান</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      ) : null}
                    </div>

                    {msg.liveContextLabel ? (
                      <span className="text-[11px] text-slate-400 truncate max-w-[200px]">
                        {msg.liveContextLabel}
                      </span>
                    ) : null}
                  </div>
                </div>
              );
            })
          )}

          {running ? (
            <div className="border border-slate-200 rounded-lg p-4 bg-[#F8FAFC] flex items-center gap-3 text-xs text-[#0F1E36]">
              <RefreshCw className="w-4 h-4 animate-spin text-[#D49B2A] shrink-0" />
              <span>{agent.nameBn} লাইভ ডেটা বিশ্লেষণ করে বাংলায় উত্তর তৈরি করছে...</span>
            </div>
          ) : null}

          <div ref={messagesEndRef} />
        </div>

        {/* Bottom Chat Composer */}
        <form
          onSubmit={handleSubmit}
          className="px-6 py-4 border-t border-slate-200 bg-[#F8FAFC] shrink-0 space-y-2.5"
        >
          {!canRun ? (
            <p className="text-xs text-[#9A6D14]">
              আপনার অ্যাকাউন্টে <span className="font-mono">ai_team.run_tasks</span> পারমিশন নেই।
            </p>
          ) : null}
          <div className="flex items-end gap-2.5">
            <textarea
              ref={textareaRef}
              rows={2}
              value={promptInput}
              disabled={!canRun || running}
              onChange={(e) => setPromptInput(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                  e.preventDefault();
                  void sendPrompt(promptInput);
                }
              }}
              placeholder={
                activeMessages.length > 0
                  ? `${agent.nameBn}-কে ফলো-আপ নির্দেশনা দিন (যেমন: "আরও সংক্ষিপ্ত করো" বা "ইনস্টাগ্রাম ভার্সন দাও")...`
                  : `${agent.nameBn}-কে কাজের নির্দেশনা লিখুন...`
              }
              className="flex-1 px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg text-[#0F1E36] placeholder:text-slate-400 focus:border-[#D49B2A] focus:outline-none resize-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={!canRun || running || promptInput.trim().length < 4}
              className="h-11 px-4 inline-flex items-center gap-2 text-xs font-semibold text-white bg-[#0F1E36] hover:bg-[#192F52] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{running ? 'চলছে...' : 'পাঠান'}</span>
            </button>
          </div>
          <p className="text-[11px] text-slate-400">
            প্রতিটি উত্তর স্বয়ংক্রিয়ভাবে Google Sheet-এর <span className="font-mono">AiTasks</span> লগে সংরক্ষিত হয় · Ctrl+Enter দিয়ে পাঠান
          </p>
        </form>
      </div>
    </div>
  );
}
