'use client';

import { FormEvent, KeyboardEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  AtSign,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Download,
  FileText,
  MessageSquarePlus,
  Plus,
  Printer,
  RefreshCw,
  RotateCcw,
  Send,
  ShieldAlert,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import type {
  HybridMeetingSession,
  MeetingActionItem,
  MeetingHumanParticipant,
} from '@/lib/ai-team/meetingRoom';
import type { AiTaskRecord, CountryProgram, Lead, StudentFile } from '@/lib/types';
import type { ConfiguredGeminiModelsInfo, DrawerAgentInfo } from './AiAgentWorkspaceDrawer';

export interface MeetingPresetInfo {
  id: string;
  labelBn: string;
  defaultTitleBn: string;
  defaultAgendaBn: string;
  agentIds: readonly string[];
}

interface AiMeetingRoomPanelProps {
  meetings: HybridMeetingSession[];
  meetingPresets: readonly MeetingPresetInfo[];
  agents: DrawerAgentInfo[];
  humanStaffDirectory: MeetingHumanParticipant[];
  countries: CountryProgram[];
  leads: Lead[];
  students: StudentFile[];
  aiTasks: AiTaskRecord[];
  geminiConfigured: boolean;
  geminiModels: ConfiguredGeminiModelsInfo;
  canRun: boolean;
  canApprove: boolean;
  currentUser: { name: string; email: string; role: string };
  onPostAction: <T = Record<string, unknown>>(
    action: string,
    payload: Record<string, unknown>
  ) => Promise<{ ok: boolean; error?: string } & T>;
  onRefreshWorkspace: () => Promise<void>;
  onApproveTask: (taskId: string) => Promise<void>;
  onOpenAgentDrawer: (agentId: string) => void;
  onHandoverToTechChain: (focusText: string) => void;
  onToast: (type: 'ok' | 'err', text: string) => void;
}

const TECH_AGENT_IDS = new Set([
  'developer_agent',
  'qa_tester_agent',
  'devops_security_agent',
  'automation_architect_agent',
]);

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function printTextReportSafe(title: string, subtitle: string, bodyText: string) {
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  document.body.appendChild(iframe);
  const doc = iframe.contentWindow?.document;
  if (!doc) {
    document.body.removeChild(iframe);
    return;
  }
  doc.open();
  doc.write(`<!doctype html><html lang="bn"><head><meta charset="utf-8" /><title>${escapeHtml(
    title
  )}</title><style>body{font-family:system-ui,-apple-system,sans-serif;color:#0F1E36;padding:32px;max-width:820px;margin:0 auto;line-height:1.65;}h1{font-size:20px;margin:0 0 4px;}p.meta{font-size:12px;color:#475569;margin:0 0 20px;border-bottom:1px solid #CBD5E1;padding-bottom:12px;}pre{white-space:pre-wrap;font-family:inherit;font-size:13.5px;margin:0;}</style></head><body><h1>${escapeHtml(
    title
  )}</h1><p class="meta">${escapeHtml(subtitle)}</p><pre>${escapeHtml(bodyText)}</pre></body></html>`);
  doc.close();
  iframe.contentWindow?.focus();
  iframe.contentWindow?.print();
  setTimeout(() => {
    if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
  }, 1500);
}

function downloadTextFile(filename: string, content: string) {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function formatShortTime(iso: string): string {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString('bn-BD', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso.slice(0, 16);
  }
}

export function AiMeetingRoomPanel({
  meetings,
  meetingPresets,
  agents,
  humanStaffDirectory,
  countries,
  leads,
  students,
  aiTasks,
  geminiConfigured,
  geminiModels,
  canRun,
  canApprove,
  currentUser,
  onPostAction,
  onRefreshWorkspace,
  onApproveTask,
  onOpenAgentDrawer,
  onHandoverToTechChain,
  onToast,
}: AiMeetingRoomPanelProps) {
  const [selectedMeetingId, setSelectedMeetingId] = useState<string>(meetings[0]?.id || '');
  const [creatingNew, setCreatingNew] = useState<boolean>(meetings.length === 0);
  const [showRosterEditor, setShowRosterEditor] = useState(false);

  // Create Meeting Form state
  const [newTitle, setNewTitle] = useState('');
  const [newAgenda, setNewAgenda] = useState('');
  const [newAiIds, setNewAiIds] = useState<string[]>([
    'general_manager',
    'sales_marketing_manager',
    'documentation_visa_manager',
    'calling_team_lead',
  ]);
  const [newHumanIds, setNewHumanIds] = useState<string[]>([]);
  const [newCountry, setNewCountry] = useState('');
  const [newLeadId, setNewLeadId] = useState('');
  const [newStudentId, setNewStudentId] = useState('');
  const [submittingCreate, setSubmittingCreate] = useState(false);

  // Edit Roster state
  const [editAiIds, setEditAiIds] = useState<string[]>([]);
  const [editHumanIds, setEditHumanIds] = useState<string[]>([]);
  const [savingRoster, setSavingRoster] = useState(false);

  // Composer state
  const [messageText, setMessageText] = useState('');
  const [composerMode, setComposerMode] = useState<'ai_assisted' | 'human_note'>(
    canRun ? 'ai_assisted' : 'human_note'
  );
  const [explicitTargetAgentId, setExplicitTargetAgentId] = useState('');
  const [modelTier, setModelTier] = useState<'fast' | 'pro'>('fast');
  const [includeLiveContext, setIncludeLiveContext] = useState(true);
  const [sendingMsg, setSendingMsg] = useState(false);
  const [generatingMinutes, setGeneratingMinutes] = useState(false);
  const [reopening, setReopening] = useState(false);
  const [copiedKey, setCopiedKey] = useState('');

  // @mention autocomplete state
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);
  const [mentionIndex, setMentionIndex] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const transcriptEndRef = useRef<HTMLDivElement | null>(null);

  const selectedMeeting = useMemo(
    () => meetings.find((m) => m.id === selectedMeetingId) || meetings[0] || null,
    [meetings, selectedMeetingId]
  );

  // Keep selectedMeetingId valid when meetings list updates
  useEffect(() => {
    if (!selectedMeetingId && meetings.length > 0 && !creatingNew) {
      setSelectedMeetingId(meetings[0].id);
    }
  }, [meetings, selectedMeetingId, creatingNew]);

  // Lightweight polling for active meeting collaboration (human staff notes)
  useEffect(() => {
    if (creatingNew || !selectedMeeting || selectedMeeting.status !== 'active') return;
    const timer = setInterval(() => {
      if (!sendingMsg && !generatingMinutes && document.visibilityState === 'visible') {
        void onRefreshWorkspace();
      }
    }, 18000);
    return () => clearInterval(timer);
  }, [creatingNew, selectedMeeting, sendingMsg, generatingMinutes, onRefreshWorkspace]);

  // Scroll transcript to bottom when messages grow
  useEffect(() => {
    if (selectedMeeting && !creatingNew) {
      transcriptEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [selectedMeeting?.messages.length, creatingNew, selectedMeeting]);

  const agentMap = useMemo(() => {
    const map = new Map<string, DrawerAgentInfo>();
    for (const a of agents) map.set(a.id, a);
    return map;
  }, [agents]);

  const activeMeetingAgents = useMemo(() => {
    if (!selectedMeeting) return [];
    return selectedMeeting.aiParticipants
      .map((id) => agentMap.get(id))
      .filter((a): a is DrawerAgentInfo => Boolean(a));
  }, [selectedMeeting, agentMap]);

  const mentionCandidates = useMemo(() => {
    if (mentionQuery === null) return [];
    const q = mentionQuery.toLowerCase();
    const pool = activeMeetingAgents.length > 0 ? activeMeetingAgents : agents;
    return pool
      .filter(
        (a) =>
          !q ||
          a.nameEn.toLowerCase().includes(q) ||
          a.nameBn.toLowerCase().includes(q) ||
          a.id.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [mentionQuery, activeMeetingAgents, agents]);

  const minutesTaskRecord = useMemo(() => {
    const taskId = selectedMeeting?.minutes?.minutesTaskId;
    if (!taskId) return null;
    return aiTasks.find((t) => t.id === taskId) || null;
  }, [selectedMeeting, aiTasks]);

  const applyPreset = (preset: MeetingPresetInfo) => {
    setNewTitle(preset.defaultTitleBn);
    setNewAgenda(preset.defaultAgendaBn);
    setNewAiIds([...preset.agentIds]);
  };

  const toggleInList = (list: string[], id: string, lockId?: string): string[] => {
    if (lockId && id === lockId) return list;
    return list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
  };

  const handleCreateMeeting = async (e: FormEvent) => {
    e.preventDefault();
    if (!canRun || !newTitle.trim()) return;
    setSubmittingCreate(true);
    try {
      const selectedHumans = humanStaffDirectory.filter((h) => newHumanIds.includes(h.id));
      const res = await onPostAction<{ meeting?: HybridMeetingSession }>('create_meeting', {
        title: newTitle.trim(),
        agenda: newAgenda.trim(),
        aiParticipants: newAiIds,
        humanParticipants: selectedHumans,
        linkedCountry: newCountry || undefined,
        linkedLeadId: newLeadId || undefined,
        linkedStudentId: newStudentId || undefined,
      });
      if (!res.ok || !res.meeting) {
        onToast('err', res.error || 'মিটিং তৈরি করা যায়নি।');
        return;
      }
      onToast('ok', `নতুন Hybrid Meeting "${res.meeting.title}" শুরু হয়েছে।`);
      setCreatingNew(false);
      setSelectedMeetingId(res.meeting.id);
      setNewTitle('');
      setNewAgenda('');
      setNewCountry('');
      setNewLeadId('');
      setNewStudentId('');
      await onRefreshWorkspace();
    } finally {
      setSubmittingCreate(false);
    }
  };

  const openRosterEditor = () => {
    if (!selectedMeeting) return;
    setEditAiIds([...selectedMeeting.aiParticipants]);
    setEditHumanIds(selectedMeeting.humanParticipants.map((h) => h.id));
    setShowRosterEditor(true);
  };

  const handleSaveRoster = async () => {
    if (!selectedMeeting || !canRun) return;
    setSavingRoster(true);
    try {
      const selectedHumans = humanStaffDirectory.filter((h) => editHumanIds.includes(h.id));
      const res = await onPostAction<{ meeting?: HybridMeetingSession }>('update_meeting_roster', {
        meetingId: selectedMeeting.id,
        aiParticipants: editAiIds,
        humanParticipants: selectedHumans,
      });
      if (!res.ok) {
        onToast('err', res.error || 'পার্টিসিপ্যান্ট তালিকা আপডেট করা যায়নি।');
        return;
      }
      setShowRosterEditor(false);
      onToast('ok', 'মিটিং পার্টিসিপ্যান্ট তালিকা আপডেট হয়েছে।');
      await onRefreshWorkspace();
    } finally {
      setSavingRoster(false);
    }
  };

  const handleComposerChange = (val: string) => {
    setMessageText(val);
    const match = val.match(/@([^\s@]*)$/);
    if (match) {
      setMentionQuery(match[1]);
      setMentionIndex(0);
    } else {
      setMentionQuery(null);
    }
  };

  const insertMentionAgent = (agent: DrawerAgentInfo) => {
    const token = `@${agent.nameEn} `;
    if (mentionQuery !== null) {
      setMessageText((prev) => prev.replace(/@([^\s@]*)$/, token));
    } else {
      setMessageText((prev) => (prev.trim() ? `${prev.trim()} ${token}` : token));
    }
    setMentionQuery(null);
    setComposerMode('ai_assisted');
    textareaRef.current?.focus();
  };

  const handleComposerKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (mentionQuery !== null && mentionCandidates.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setMentionIndex((prev) => (prev + 1) % mentionCandidates.length);
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        setMentionIndex((prev) => (prev - 1 + mentionCandidates.length) % mentionCandidates.length);
        return;
      }
      if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault();
        insertMentionAgent(mentionCandidates[mentionIndex]);
        return;
      }
      if (e.key === 'Escape') {
        setMentionQuery(null);
        return;
      }
    }
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      void submitMessage();
    }
  };

  const submitMessage = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    if (!selectedMeeting || !messageText.trim() || sendingMsg) return;
    if (composerMode === 'ai_assisted' && !canRun) {
      onToast('err', 'AI এজেন্টে পাঠানোর জন্য ai_team.run_tasks পারমিশন প্রয়োজন। "শুধু হিউম্যান নোট" ব্যবহার করুন।');
      return;
    }

    setSendingMsg(true);
    try {
      const res = await onPostAction<{
        meeting?: HybridMeetingSession;
        routedMode?: string;
        truncatedMentions?: number;
      }>('post_meeting_message', {
        meetingId: selectedMeeting.id,
        message: messageText.trim(),
        mode: composerMode,
        targetAgentId: composerMode === 'ai_assisted' && explicitTargetAgentId ? explicitTargetAgentId : undefined,
        modelTier,
        includeLiveContext,
      });
      if (!res.ok) {
        onToast('err', res.error || 'বার্তা পাঠানো যায়নি।');
        return;
      }
      setMessageText('');
      setMentionQuery(null);
      setExplicitTargetAgentId('');
      if (res.truncatedMentions && res.truncatedMentions > 0) {
        onToast('ok', 'খরচ ও গতি নিয়ন্ত্রণে প্রতি মেসেজে সর্বোচ্চ ২ জন @mention স্পেশালিস্ট উত্তর দিয়েছেন।');
      }
      await onRefreshWorkspace();
    } finally {
      setSendingMsg(false);
    }
  };

  const handleEndAndMinutes = async () => {
    if (!selectedMeeting || !canRun || generatingMinutes) return;
    setGeneratingMinutes(true);
    try {
      const res = await onPostAction<{
        meeting?: HybridMeetingSession;
        minutesTask?: AiTaskRecord;
      }>('end_meeting_generate_minutes', {
        meetingId: selectedMeeting.id,
      });
      if (!res.ok) {
        onToast('err', res.error || 'Meeting Minutes তৈরি করা যায়নি।');
        return;
      }
      onToast(
        'ok',
        res.minutesTask?.status === 'needs_approval'
          ? 'Meeting Minutes তৈরি ও AiTasks-এ সেভ হয়েছে (সংবেদনশীল অ্যাকশন থাকায় অ্যাপ্রুভাল পেন্ডিং)।'
          : 'Meeting Minutes ও Action Items তৈরি করে AiTasks-এ সংরক্ষণ করা হয়েছে।'
      );
      await onRefreshWorkspace();
    } finally {
      setGeneratingMinutes(false);
    }
  };

  const handleReopenMeeting = async () => {
    if (!selectedMeeting || !canRun || reopening) return;
    setReopening(true);
    try {
      const res = await onPostAction('reopen_meeting', { meetingId: selectedMeeting.id });
      if (!res.ok) {
        onToast('err', res.error || 'মিটিং রিজিউম করা যায়নি।');
        return;
      }
      onToast('ok', 'মিটিংটি পুনরায় চালু হয়েছে।');
      await onRefreshWorkspace();
    } finally {
      setReopening(false);
    }
  };

  const copyText = async (key: string, text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      onToast('ok', `${label} কপি করা হয়েছে।`);
      setTimeout(() => setCopiedKey(''), 1800);
    } catch {
      onToast('err', 'কপি করা যায়নি।');
    }
  };

  const buildMinutesExportText = (session: HybridMeetingSession): string => {
    const m = session.minutes;
    if (!m) return '';
    return [
      `Wasia World — Hybrid AI + Human Meeting Minutes`,
      `শিরোনাম: ${m.title}`,
      `মিটিং আইডি: ${session.id} | তারিখ: ${m.generatedAt.slice(0, 10)}`,
      `AI অংশগ্রহণকারী: ${session.aiParticipants.map((id) => agentMap.get(id)?.nameEn || id).join(', ')}`,
      `হিউম্যান স্টাফ: ${session.humanParticipants.map((h) => `${h.name} (${h.role})`).join(', ') || session.createdByName}`,
      '',
      `১) কার্যনির্বাহী সারসংক্ষেপ:\n${m.executiveSummaryBn}`,
      '',
      `২) মূল সিদ্ধান্তসমূহ:\n${m.keyDecisionsBn.map((d, i) => `${i + 1}. ${d}`).join('\n') || 'নেই'}`,
      '',
      `৩) Action Items:\n${m.actionItems
        .map(
          (a, i) =>
            `${i + 1}. [${a.priority.toUpperCase()}] ${a.ownerName} (${a.department}): ${a.task}${
              a.note ? ` — নোট: ${a.note}` : ''
            }${a.requiresApproval ? ' [অনুমোদন প্রয়োজন]' : ''}`
        )
        .join('\n')}`,
      '',
      m.risksAndComplianceBn.length
        ? `৪) ঝুঁকি ও কমপ্লায়েন্স সতর্কতা:\n${m.risksAndComplianceBn.map((r) => `- ${r}`).join('\n')}`
        : '',
      '',
      m.nextMeetingRecommendationBn ? `৫) পরবর্তী ফলো-আপ:\n${m.nextMeetingRecommendationBn}` : '',
    ]
      .filter(Boolean)
      .join('\n');
  };

  const buildWhatsAppInviteSummary = (session: HybridMeetingSession): string => {
    return `Wasia World Hybrid Meeting: "${session.title}"\nএজেন্ডা: ${
      session.agenda || 'অপারেশনাল সমন্বয়'
    }\nAI টিম: ${session.aiParticipants.map((id) => agentMap.get(id)?.nameEn || id).join(', ')}\nআমন্ত্রিত স্টাফ: ${
      session.humanParticipants.map((h) => h.name).join(', ') || 'টিম লিডস'
    }\nAdmin Portal -> AI Team HQ -> Hybrid Meeting Room-এ যুক্ত হোন।`;
  };

  const handleActionItemHandover = (item: MeetingActionItem, sendToTech: boolean) => {
    if (sendToTech) {
      onHandoverToTechChain(`[Meeting ${selectedMeeting?.id || ''}] ${item.task}${item.note ? ` — ${item.note}` : ''}`);
      return;
    }
    if (item.ownerType === 'ai' && agentMap.has(item.ownerId)) {
      onOpenAgentDrawer(item.ownerId);
    } else {
      onOpenAgentDrawer('general_manager');
    }
  };

  const priorityLabelBn = (p: MeetingActionItem['priority']) =>
    p === 'high' ? 'উচ্চ অগ্রাধিকার' : p === 'low' ? 'সাধারণ' : 'মাঝারি';

  const priorityColorClass = (p: MeetingActionItem['priority']) =>
    p === 'high'
      ? 'text-[#DC2626] font-semibold'
      : p === 'low'
      ? 'text-slate-500'
      : 'text-[#9A6D14] font-medium';

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[270px_minmax(0,1fr)] gap-5 items-start">
      {/* Left Session Rail */}
      <aside className="bg-white border border-slate-200 rounded-md divide-y divide-slate-200">
        <div className="p-4 flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[#0F1E36]">মিটিং সেশনসমূহ</h3>
            <p className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
              মোট {meetings.length} · চলমান {meetings.filter((m) => m.status === 'active').length}
            </p>
          </div>
          {canRun ? (
            <button
              type="button"
              onClick={() => {
                setCreatingNew(true);
                setShowRosterEditor(false);
              }}
              className="px-3 py-1.5 rounded-md bg-[#0F1E36] hover:bg-[#193054] text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
            >
              <Plus className="w-3.5 h-3.5 text-[#D49B2A]" />
              <span>নতুন মিটিং</span>
            </button>
          ) : null}
        </div>

        <div className="max-h-[540px] overflow-y-auto divide-y divide-slate-100">
          {meetings.length === 0 ? (
            <div className="p-5 text-xs text-slate-500 leading-relaxed">
              এখনো কোনো Hybrid Meeting তৈরি হয়নি। উপরের &ldquo;নতুন মিটিং&rdquo; বাটনে ক্লিক করে AI ও হিউম্যান স্টাফদের নিয়ে বোর্ডরুম শুরু করুন।
            </div>
          ) : (
            meetings.map((mtg) => {
              const isSelected = !creatingNew && selectedMeeting?.id === mtg.id;
              return (
                <button
                  key={mtg.id}
                  type="button"
                  onClick={() => {
                    setCreatingNew(false);
                    setShowRosterEditor(false);
                    setSelectedMeetingId(mtg.id);
                  }}
                  className={`w-full text-left px-4 py-3 transition-colors ${
                    isSelected ? 'bg-[#F8FAFC]' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`text-xs leading-snug line-clamp-2 ${
                        isSelected ? 'font-semibold text-[#0F1E36]' : 'font-medium text-slate-700'
                      }`}
                    >
                      {mtg.title}
                    </span>
                    <span
                      className={`text-[11px] shrink-0 ${
                        mtg.status === 'active'
                          ? 'text-[#16A34A] font-medium'
                          : 'text-slate-400'
                      }`}
                    >
                      {mtg.status === 'active' ? 'চলমান' : 'সমাপ্ত'}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-2 text-[11px] text-slate-500 font-mono tabular-nums">
                    <span>{mtg.aiParticipants.length} AI</span>
                    <span aria-hidden="true">·</span>
                    <span>{mtg.humanParticipants.length} হিউম্যান</span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{formatShortTime(mtg.updatedAt || mtg.createdAt)}</span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Right Stage: Create New OR Active Boardroom */}
      {creatingNew || !selectedMeeting ? (
        <section className="bg-white border border-slate-200 rounded-md p-6 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-200">
            <div>
              <h3 className="text-base font-semibold text-[#0F1E36]">
                নতুন Hybrid AI + Human মিটিং শুরু করুন
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                সাধারণ মেসেজে General Manager সমন্বিত উত্তর দেবেন; নির্দিষ্ট বিশেষজ্ঞের জন্য মিটিংয়ের ভেতরে @mention ব্যবহার করতে পারবেন।
              </p>
            </div>
            {meetings.length > 0 ? (
              <button
                type="button"
                onClick={() => setCreatingNew(false)}
                className="text-xs text-slate-600 hover:text-[#0F1E36] underline whitespace-nowrap"
              >
                চলমান মিটিংয়ে ফিরুন
              </button>
            ) : null}
          </div>

          {/* Quick Presets */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-700">দ্রুত মিটিং টেমপ্লেট</p>
            <div className="flex flex-wrap gap-2">
              {meetingPresets.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className="px-3 py-1.5 rounded-md border border-slate-200 bg-[#F8FAFC] hover:border-[#0F1E36] text-xs font-medium text-[#0F1E36] transition-colors whitespace-nowrap"
                >
                  {preset.labelBn}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleCreateMeeting} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  মিটিং শিরোনাম *
                </label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="যেমন: সাপ্তাহিক ইউরোপ ওয়ার্ক ভিসা ও সেলস রিভিউ"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-[#0F1E36]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  ফোকাস দেশ (ঐচ্ছিক)
                </label>
                <select
                  value={newCountry}
                  onChange={(e) => setNewCountry(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white focus:outline-none focus:border-[#0F1E36]"
                >
                  <option value="">সকল দেশ / সাধারণ অপারেশন</option>
                  {countries.map((c) => (
                    <option key={c.slug} value={c.name_en}>
                      {c.name_en} ({c.name_bn})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                মিটিং এজেন্ডা ও লক্ষ্য (ঐচ্ছিক)
              </label>
              <textarea
                rows={2}
                value={newAgenda}
                onChange={(e) => setNewAgenda(e.target.value)}
                placeholder="আজকের মিটিংয়ের মূল আলোচ্য বিষয়, লক্ষ্য বা নির্দিষ্ট কোনো সমস্যা লিখুন..."
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-[#0F1E36]"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  লিংকড CRM লিড (ঐচ্ছিক লাইভ কনটেক্সট)
                </label>
                <select
                  value={newLeadId}
                  onChange={(e) => setNewLeadId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white focus:outline-none focus:border-[#0F1E36]"
                >
                  <option value="">নির্দিষ্ট লিড নির্বাচন করুন (ঐচ্ছিক)</option>
                  {leads.slice(0, 60).map((l) => (
                    <option key={l.lead_id} value={l.lead_id}>
                      {l.full_name} — {l.target_country || 'N/A'} ({l.stage})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  লিংকড ভিসা ফাইল (ঐচ্ছিক লাইভ কনটেক্সট)
                </label>
                <select
                  value={newStudentId}
                  onChange={(e) => setNewStudentId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white focus:outline-none focus:border-[#0F1E36]"
                >
                  <option value="">নির্দিষ্ট ভিসা ফাইল নির্বাচন করুন (ঐচ্ছিক)</option>
                  {students.slice(0, 60).map((s) => (
                    <option key={s.student_id} value={s.student_id}>
                      {s.student_id} · {s.full_name} ({s.target_country})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* AI Agent Selector */}
            <div className="space-y-2.5 pt-2 border-t border-slate-200">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-[#0F1E36]">
                  AI এজেন্ট পার্টিসিপ্যান্ট নির্বাচন ({newAiIds.length} জন নির্বাচিত)
                </p>
                <span className="text-[11px] text-slate-500">
                  General Manager প্রধান সমন্বয়ক হিসেবে সর্বদা যুক্ত থাকবেন
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {agents.map((agent) => {
                  const checked = newAiIds.includes(agent.id);
                  const locked = agent.id === 'general_manager';
                  return (
                    <label
                      key={agent.id}
                      className={`flex items-start gap-2.5 p-2.5 rounded-md border text-xs cursor-pointer transition-colors ${
                        checked
                          ? 'border-[#0F1E36] bg-[#F8FAFC]'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        disabled={locked}
                        onChange={() =>
                          setNewAiIds((prev) => toggleInList(prev, agent.id, 'general_manager'))
                        }
                        className="mt-0.5 accent-[#0F1E36]"
                      />
                      <span className="min-w-0">
                        <span className="block font-medium text-[#0F1E36] truncate">
                          {agent.nameEn}
                        </span>
                        <span className="block text-[11px] text-slate-500 truncate">
                          {agent.nameBn}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Human Staff Selector */}
            <div className="space-y-2.5 pt-2 border-t border-slate-200">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-[#0F1E36]">
                  হিউম্যান স্টাফ ও কলিং এজেন্ট যুক্ত করুন ({newHumanIds.length} জন)
                </p>
                <span className="text-[11px] text-slate-500">
                  আমন্ত্রিত স্টাফরা পোর্টালে লগইন করে সরাসরি নোট দিতে পারবেন
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {humanStaffDirectory.map((person) => {
                  const checked = newHumanIds.includes(person.id);
                  return (
                    <label
                      key={person.id}
                      className={`flex items-start gap-2.5 p-2.5 rounded-md border text-xs cursor-pointer transition-colors ${
                        checked
                          ? 'border-[#D49B2A] bg-[#FFFBEB]/50'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => setNewHumanIds((prev) => toggleInList(prev, person.id))}
                        className="mt-0.5 accent-[#0F1E36]"
                      />
                      <span className="min-w-0">
                        <span className="block font-medium text-[#0F1E36] truncate">
                          {person.name}
                        </span>
                        <span className="block text-[11px] text-slate-500 truncate">
                          {person.role} · {person.department}
                        </span>
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
              <button
                type="submit"
                disabled={!canRun || submittingCreate || !newTitle.trim()}
                className="px-5 py-2.5 rounded-md bg-[#0F1E36] hover:bg-[#193054] disabled:opacity-50 text-white text-sm font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <MessageSquarePlus className="w-4 h-4 text-[#D49B2A]" />
                <span>{submittingCreate ? 'মিটিং রুম চালু হচ্ছে...' : 'মিটিং রুম চালু করুন'}</span>
              </button>
            </div>
          </form>
        </section>
      ) : (
        <div className="space-y-5 min-w-0">
          {/* Active Boardroom Header & Roster */}
          <section className="bg-white border border-slate-200 rounded-md p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-mono tabular-nums mb-1">
                  <span>{selectedMeeting.id}</span>
                  <span aria-hidden="true">·</span>
                  <span
                    className={
                      selectedMeeting.status === 'active'
                        ? 'text-[#16A34A] font-sans font-medium'
                        : 'text-slate-600 font-sans font-medium'
                    }
                  >
                    {selectedMeeting.status === 'active' ? 'চলমান মিটিং' : 'সমাপ্ত মিটিং'}
                  </span>
                  {selectedMeeting.linkedCountry ? (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-sans">দেশ: {selectedMeeting.linkedCountry}</span>
                    </>
                  ) : null}
                  {selectedMeeting.linkedStudentId ? (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>ফাইল: {selectedMeeting.linkedStudentId}</span>
                    </>
                  ) : null}
                </div>
                <h3 className="text-lg font-semibold text-[#0F1E36]">{selectedMeeting.title}</h3>
                {selectedMeeting.agenda ? (
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {selectedMeeting.agenda}
                  </p>
                ) : null}
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => void onRefreshWorkspace()}
                  className="px-2.5 py-1.5 rounded-md border border-slate-200 hover:border-slate-300 text-xs text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>রিফ্রেশ</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    void copyText(
                      'wa_invite',
                      buildWhatsAppInviteSummary(selectedMeeting),
                      'হোয়াটসঅ্যাপ মিটিং ব্রিফ'
                    )
                  }
                  className="px-2.5 py-1.5 rounded-md border border-slate-200 hover:border-slate-300 text-xs text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  {copiedKey === 'wa_invite' ? (
                    <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                  ) : (
                    <ClipboardCopy className="w-3.5 h-3.5" />
                  )}
                  <span>স্টাফ ইনভাইট কপি</span>
                </button>
                {canRun ? (
                  <button
                    type="button"
                    onClick={() => (showRosterEditor ? setShowRosterEditor(false) : openRosterEditor())}
                    className="px-2.5 py-1.5 rounded-md border border-slate-200 hover:border-[#0F1E36] text-xs font-medium text-[#0F1E36] inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>পার্টিসিপ্যান্ট</span>
                  </button>
                ) : null}
                {canRun && selectedMeeting.status === 'active' ? (
                  <button
                    type="button"
                    disabled={generatingMinutes || !geminiConfigured}
                    onClick={() => void handleEndAndMinutes()}
                    className="px-3.5 py-1.5 rounded-md bg-[#D49B2A] hover:bg-[#BE8922] disabled:opacity-50 text-[#0F1E36] text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>
                      {generatingMinutes ? 'Minutes তৈরি হচ্ছে...' : 'End Meeting & Generate Minutes'}
                    </span>
                  </button>
                ) : null}
                {canRun && selectedMeeting.status === 'ended' ? (
                  <button
                    type="button"
                    disabled={reopening}
                    onClick={() => void handleReopenMeeting()}
                    className="px-3 py-1.5 rounded-md bg-[#0F1E36] hover:bg-[#193054] text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-[#D49B2A]" />
                    <span>{reopening ? 'চালু হচ্ছে...' : 'মিটিং রিজিউম করুন'}</span>
                  </button>
                ) : null}
              </div>
            </div>

            {/* Clickable AI Participants for quick @mention + Human attendees line */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-medium text-slate-500 mr-1">
                  AI এজেন্ট (@ ক্লিক করে টার্গেট করুন):
                </span>
                {activeMeetingAgents.map((agent) => (
                  <button
                    key={agent.id}
                    type="button"
                    onClick={() => insertMentionAgent(agent)}
                    title={`@${agent.nameEn} মেনশন করুন`}
                    className="px-2.5 py-1 rounded-md border border-slate-200 bg-[#F8FAFC] hover:border-[#0F1E36] text-xs text-[#0F1E36] inline-flex items-center gap-1 transition-colors whitespace-nowrap"
                  >
                    <AtSign className="w-3 h-3 text-[#D49B2A]" />
                    <span>{agent.nameEn}</span>
                  </button>
                ))}
              </div>
              <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="font-medium text-slate-500">হিউম্যান অংশগ্রহণকারী:</span>
                <span>
                  {selectedMeeting.createdByName} ({selectedMeeting.createdByRole})
                </span>
                {selectedMeeting.humanParticipants.map((h) => (
                  <span key={h.id} className="inline-flex items-center gap-1">
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span>
                      {h.name} ({h.role})
                    </span>
                  </span>
                ))}
              </div>
            </div>

            {/* Inline Roster Editor */}
            {showRosterEditor ? (
              <div className="pt-4 border-t border-slate-200 space-y-4">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-[#0F1E36]">
                    মিটিং চলাকালীন পার্টিসিপ্যান্ট যোগ / বাদ দিন
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowRosterEditor(false)}
                    className="text-slate-400 hover:text-slate-700"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-medium text-slate-500">AI এজেন্টসমূহ</p>
                    <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-md p-2 space-y-1">
                      {agents.map((a) => (
                        <label
                          key={a.id}
                          className="flex items-center gap-2 text-xs text-slate-700 py-1 px-1.5 hover:bg-slate-50 rounded cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={editAiIds.includes(a.id)}
                            disabled={a.id === 'general_manager'}
                            onChange={() =>
                              setEditAiIds((prev) => toggleInList(prev, a.id, 'general_manager'))
                            }
                            className="accent-[#0F1E36]"
                          />
                          <span className="truncate">
                            {a.nameEn} — {a.nameBn}
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-medium text-slate-500">
                      হিউম্যান স্টাফ ও কলিং এজেন্ট
                    </p>
                    <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-md p-2 space-y-1">
                      {humanStaffDirectory.map((p) => (
                        <label
                          key={p.id}
                          className="flex items-center gap-2 text-xs text-slate-700 py-1 px-1.5 hover:bg-slate-50 rounded cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={editHumanIds.includes(p.id)}
                            onChange={() =>
                              setEditHumanIds((prev) => toggleInList(prev, p.id))
                            }
                            className="accent-[#0F1E36]"
                          />
                          <span className="truncate">
                            {p.name} ({p.role})
                          </span>
                        </label>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowRosterEditor(false)}
                    className="px-3 py-1.5 rounded-md border border-slate-200 text-xs text-slate-600"
                  >
                    বাতিল
                  </button>
                  <button
                    type="button"
                    disabled={savingRoster}
                    onClick={() => void handleSaveRoster()}
                    className="px-4 py-1.5 rounded-md bg-[#0F1E36] text-white text-xs font-medium disabled:opacity-50"
                  >
                    {savingRoster ? 'সংরক্ষণ হচ্ছে...' : 'রোস্টার সংরক্ষণ করুন'}
                  </button>
                </div>
              </div>
            ) : null}
          </section>

          {/* Boardroom Transcript & Composer */}
          <section className="bg-white border border-slate-200 rounded-md overflow-hidden">
            <div className="max-h-[480px] overflow-y-auto divide-y divide-slate-100 p-5 space-y-4">
              {selectedMeeting.messages.map((msg) => {
                if (msg.senderType === 'system') {
                  return (
                    <div
                      key={msg.id}
                      className="pt-3 first:pt-0 text-xs text-slate-500 flex items-center justify-between gap-3"
                    >
                      <span>{msg.content}</span>
                      <span className="font-mono tabular-nums text-[11px] shrink-0">
                        {formatShortTime(msg.createdAt)}
                      </span>
                    </div>
                  );
                }

                const isHuman = msg.senderType === 'human';
                return (
                  <article key={msg.id} className="pt-4 first:pt-0 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`font-semibold ${
                            isHuman ? 'text-[#0F1E36]' : 'text-[#9A6D14]'
                          }`}
                        >
                          {msg.senderName}
                        </span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span className="text-slate-500">{msg.senderRole}</span>
                        {msg.modelUsed ? (
                          <>
                            <span aria-hidden="true" className="text-slate-300">
                              ·
                            </span>
                            <span className="font-mono text-[11px] text-slate-400">
                              {msg.modelUsed}
                            </span>
                          </>
                        ) : null}
                      </div>
                      <span className="font-mono tabular-nums text-[11px] text-slate-400">
                        {formatShortTime(msg.createdAt)}
                      </span>
                    </div>

                    <div
                      className={`rounded-md p-3.5 text-sm leading-relaxed whitespace-pre-wrap ${
                        isHuman
                          ? 'bg-[#F8FAFC] text-[#0F1E36] border border-slate-200'
                          : 'bg-white text-slate-800 border border-slate-200'
                      }`}
                    >
                      {msg.content}
                    </div>

                    {msg.actionHighlights && msg.actionHighlights.length > 0 ? (
                      <div className="text-xs text-slate-600 pl-1 space-y-1">
                        <p className="font-medium text-[#0F1E36]">প্রস্তাবিত করণীয়:</p>
                        <ul className="list-disc pl-4 space-y-0.5">
                          {msg.actionHighlights.map((item, idx) => (
                            <li key={idx}>{item}</li>
                          ))}
                        </ul>
                      </div>
                    ) : null}

                    {msg.riskFlags && msg.riskFlags.length > 0 ? (
                      <div className="text-xs text-[#9A3412] bg-[#FFF7ED] border border-[#FED7AA] rounded-md px-3 py-2 space-y-0.5">
                        <p className="font-semibold flex items-center gap-1.5">
                          <ShieldAlert className="w-3.5 h-3.5" />
                          <span>ঝুঁকি / কমপ্লায়েন্স সতর্কতা</span>
                        </p>
                        {msg.riskFlags.map((flag, idx) => (
                          <p key={idx}>- {flag}</p>
                        ))}
                      </div>
                    ) : null}
                  </article>
                );
              })}

              {sendingMsg ? (
                <div className="pt-4 text-xs text-slate-600 flex items-center gap-2">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-[#D49B2A]" />
                  <span>
                    {composerMode === 'human_note'
                      ? 'হিউম্যান নোট সংরক্ষণ করা হচ্ছে...'
                      : messageText.includes('@') || explicitTargetAgentId
                      ? 'নির্বাচিত স্পেশালিস্ট AI এজেন্ট লাইভ ডেটা বিশ্লেষণ করছে...'
                      : 'General Manager (AI Coordinator) সমন্বিত উত্তর প্রস্তুত করছেন...'}
                  </span>
                </div>
              ) : null}
              <div ref={transcriptEndRef} />
            </div>

            {/* Composer */}
            {selectedMeeting.status === 'active' ? (
              <form
                onSubmit={submitMessage}
                className="border-t border-slate-200 bg-[#F8FAFC] p-4 space-y-3 relative"
              >
                {/* @mention Autocomplete Popover */}
                {mentionQuery !== null && mentionCandidates.length > 0 ? (
                  <div className="bg-white border border-slate-200 rounded-md shadow-sm divide-y divide-slate-100 max-h-52 overflow-y-auto">
                    <div className="px-3 py-1.5 text-[11px] text-slate-500 bg-slate-50">
                      নির্দিষ্ট AI স্পেশালিস্ট @mention করুন (Enter বা ক্লিক)
                    </div>
                    {mentionCandidates.map((agent, idx) => (
                      <button
                        key={agent.id}
                        type="button"
                        onClick={() => insertMentionAgent(agent)}
                        className={`w-full text-left px-3 py-2 text-xs flex items-center justify-between gap-2 ${
                          idx === mentionIndex ? 'bg-[#F8FAFC] font-semibold text-[#0F1E36]' : 'text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <span>
                          @{agent.nameEn} <span className="text-slate-500">({agent.nameBn})</span>
                        </span>
                        <span className="text-[11px] text-slate-400 font-mono">{agent.id}</span>
                      </button>
                    ))}
                  </div>
                ) : null}

                {/* Controls Row */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center p-0.5 bg-white border border-slate-200 rounded-md">
                    <button
                      type="button"
                      disabled={!canRun}
                      onClick={() => setComposerMode('ai_assisted')}
                      className={`px-2.5 py-1 text-xs rounded font-medium transition-colors whitespace-nowrap ${
                        composerMode === 'ai_assisted'
                          ? 'bg-[#0F1E36] text-white'
                          : 'text-slate-600 hover:text-[#0F1E36] disabled:opacity-40'
                      }`}
                    >
                      AI সমন্বয়ক / @mention
                    </button>
                    <button
                      type="button"
                      onClick={() => setComposerMode('human_note')}
                      className={`px-2.5 py-1 text-xs rounded font-medium transition-colors whitespace-nowrap ${
                        composerMode === 'human_note'
                          ? 'bg-[#0F1E36] text-white'
                          : 'text-slate-600 hover:text-[#0F1E36]'
                      }`}
                    >
                      শুধু হিউম্যান নোট (০ API কল)
                    </button>
                  </div>

                  {composerMode === 'ai_assisted' ? (
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <select
                        value={explicitTargetAgentId}
                        onChange={(e) => setExplicitTargetAgentId(e.target.value)}
                        className="px-2.5 py-1 border border-slate-200 rounded-md bg-white text-xs text-slate-700"
                      >
                        <option value="">ডিফল্ট: General Manager (অথবা @mention)</option>
                        {activeMeetingAgents.map((a) => (
                          <option key={a.id} value={a.id}>
                            সরাসরি প্রশ্ন: {a.nameEn}
                          </option>
                        ))}
                      </select>
                      <select
                        value={modelTier}
                        onChange={(e) => setModelTier(e.target.value === 'pro' ? 'pro' : 'fast')}
                        className="px-2 py-1 border border-slate-200 rounded-md bg-white text-xs font-mono text-slate-700"
                      >
                        <option value="fast">Fast ({geminiModels.fastModel})</option>
                        <option value="pro">Pro ({geminiModels.proModel})</option>
                      </select>
                      <label className="inline-flex items-center gap-1.5 text-slate-600 cursor-pointer whitespace-nowrap">
                        <input
                          type="checkbox"
                          checked={includeLiveContext}
                          onChange={(e) => setIncludeLiveContext(e.target.checked)}
                          className="accent-[#0F1E36]"
                        />
                        <span>লাইভ ডেটা</span>
                      </label>
                    </div>
                  ) : (
                    <span className="text-[11px] text-slate-500">
                      প্রেরক: {currentUser.name} ({currentUser.role})
                    </span>
                  )}
                </div>

                <div className="flex items-end gap-2">
                  <textarea
                    ref={textareaRef}
                    rows={2}
                    value={messageText}
                    onChange={(e) => handleComposerChange(e.target.value)}
                    onKeyDown={handleComposerKeyDown}
                    placeholder={
                      composerMode === 'human_note'
                        ? 'টিমের জন্য আপনার আপডেট বা নোট লিখুন (Ctrl+Enter পাঠাতে)...'
                        : 'সাধারণ প্রশ্ন লিখুন (General Manager উত্তর দেবেন) অথবা @Visa Counselor / @Developer Agent লিখুন...'
                    }
                    className="flex-1 px-3 py-2 text-sm bg-white border border-slate-200 rounded-md focus:outline-none focus:border-[#0F1E36] resize-y"
                  />
                  <button
                    type="submit"
                    disabled={sendingMsg || !messageText.trim()}
                    className="px-4 py-2.5 rounded-md bg-[#0F1E36] hover:bg-[#193054] disabled:opacity-50 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                  >
                    <Send className="w-3.5 h-3.5 text-[#D49B2A]" />
                    <span>{sendingMsg ? 'পাঠানো হচ্ছে...' : 'পাঠান'}</span>
                  </button>
                </div>
              </form>
            ) : (
              <div className="border-t border-slate-200 bg-[#F8FAFC] px-5 py-3 text-xs text-slate-600 flex items-center justify-between">
                <span>মিটিংটি সমাপ্ত হয়েছে। নিচে Meeting Minutes ও Action Items দেখুন।</span>
                {canRun ? (
                  <button
                    type="button"
                    onClick={() => void handleReopenMeeting()}
                    className="text-[#0F1E36] font-medium underline"
                  >
                    পুনরায় চালু করুন
                  </button>
                ) : null}
              </div>
            )}
          </section>

          {/* Automated Meeting Minutes & Action Items */}
          {selectedMeeting.minutes ? (
            <section className="bg-white border border-slate-200 rounded-md p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-200">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-mono tabular-nums mb-1">
                    <span>Meeting Minutes</span>
                    {selectedMeeting.minutes.minutesTaskId ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>টাস্ক: {selectedMeeting.minutes.minutesTaskId}</span>
                      </>
                    ) : null}
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        selectedMeeting.minutes.requiresApproval
                          ? 'font-sans text-[#9A6D14] font-medium'
                          : 'font-sans text-[#16A34A] font-medium'
                      }
                    >
                      {minutesTaskRecord?.approval_status === 'approved'
                        ? 'অনুমোদিত'
                        : selectedMeeting.minutes.requiresApproval
                        ? 'অ্যাডমিন অনুমোদন প্রয়োজন'
                        : 'সংরক্ষিত'}
                    </span>
                  </div>
                  <h4 className="text-base font-semibold text-[#0F1E36]">
                    {selectedMeeting.minutes.title}
                  </h4>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      void copyText(
                        'minutes_copy',
                        buildMinutesExportText(selectedMeeting),
                        'Meeting Minutes'
                      )
                    }
                    className="px-2.5 py-1.5 rounded-md border border-slate-200 hover:border-slate-300 text-xs text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    {copiedKey === 'minutes_copy' ? (
                      <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                    ) : (
                      <ClipboardCopy className="w-3.5 h-3.5" />
                    )}
                    <span>কপি</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      printTextReportSafe(
                        selectedMeeting.minutes!.title,
                        `Wasia World · ${selectedMeeting.id} · ${selectedMeeting.minutes!.generatedAt.slice(0, 10)}`,
                        buildMinutesExportText(selectedMeeting)
                      )
                    }
                    className="px-2.5 py-1.5 rounded-md border border-slate-200 hover:border-slate-300 text-xs text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>প্রিন্ট / PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      downloadTextFile(
                        `wasia-meeting-minutes-${selectedMeeting.id}.txt`,
                        buildMinutesExportText(selectedMeeting)
                      )
                    }
                    className="px-2.5 py-1.5 rounded-md border border-slate-200 hover:border-slate-300 text-xs text-slate-700 inline-flex items-center gap-1.5 whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>.txt</span>
                  </button>
                  {canApprove &&
                  selectedMeeting.minutes.minutesTaskId &&
                  minutesTaskRecord &&
                  minutesTaskRecord.approval_status !== 'approved' ? (
                    <button
                      type="button"
                      onClick={() => void onApproveTask(selectedMeeting.minutes!.minutesTaskId!)}
                      className="px-3 py-1.5 rounded-md bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>অনুমোদন দিন</span>
                    </button>
                  ) : null}
                </div>
              </div>

              <div className="space-y-2">
                <h5 className="text-xs font-semibold text-[#0F1E36]">কার্যনির্বাহী সারসংক্ষেপ</h5>
                <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                  {selectedMeeting.minutes.executiveSummaryBn}
                </p>
              </div>

              {selectedMeeting.minutes.keyDecisionsBn.length > 0 ? (
                <div className="space-y-1.5 pt-3 border-t border-slate-100">
                  <h5 className="text-xs font-semibold text-[#0F1E36]">মূল সিদ্ধান্তসমূহ</h5>
                  <ol className="list-decimal pl-5 space-y-1 text-sm text-slate-700">
                    {selectedMeeting.minutes.keyDecisionsBn.map((d, i) => (
                      <li key={i}>{d}</li>
                    ))}
                  </ol>
                </div>
              ) : null}

              {/* Action Items Table */}
              <div className="space-y-2.5 pt-3 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <h5 className="text-xs font-semibold text-[#0F1E36]">
                    Action Items ({selectedMeeting.minutes.actionItems.length}টি)
                  </h5>
                  <span className="text-[11px] text-slate-500">
                    ১ ক্লিকে সংশ্লিষ্ট AI এজেন্ট বা Tech ডিপার্টমেন্টে হ্যান্ডওভার করুন
                  </span>
                </div>
                <div className="overflow-x-auto border border-slate-200 rounded-md">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-[#F8FAFC] border-b border-slate-200 text-slate-600">
                      <tr>
                        <th className="px-3 py-2.5 font-medium">দায়িত্বপ্রাপ্ত</th>
                        <th className="px-3 py-2.5 font-medium">ডিপার্টমেন্ট</th>
                        <th className="px-3 py-2.5 font-medium">করণীয় ও নোট</th>
                        <th className="px-3 py-2.5 font-medium">অগ্রাধিকার</th>
                        <th className="px-3 py-2.5 font-medium text-right">অ্যাকশন</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selectedMeeting.minutes.actionItems.map((item) => {
                        const isTechItem =
                          TECH_AGENT_IDS.has(item.ownerId) ||
                          /tech|dev|qa|security|automation|টেক|সিস্টেম/i.test(
                            `${item.department} ${item.ownerName}`
                          );
                        return (
                          <tr key={item.id} className="hover:bg-slate-50/70">
                            <td className="px-3 py-2.5 align-top whitespace-nowrap">
                              <div className="font-medium text-[#0F1E36]">{item.ownerName}</div>
                              <div className="text-[11px] text-slate-500">
                                {item.ownerType === 'ai' ? 'AI এজেন্ট' : 'হিউম্যান স্টাফ'}
                              </div>
                            </td>
                            <td className="px-3 py-2.5 align-top text-slate-600 whitespace-nowrap">
                              {item.department}
                            </td>
                            <td className="px-3 py-2.5 align-top text-slate-800 max-w-md">
                              <p className="leading-snug">{item.task}</p>
                              {item.note ? (
                                <p className="text-[11px] text-slate-500 mt-0.5">নোট: {item.note}</p>
                              ) : null}
                              {item.requiresApproval ? (
                                <p className="text-[11px] text-[#9A6D14] mt-0.5 font-medium">
                                  অ্যাডমিন অনুমোদন সাপেক্ষ
                                </p>
                              ) : null}
                            </td>
                            <td className="px-3 py-2.5 align-top whitespace-nowrap">
                              <span className={priorityColorClass(item.priority)}>
                                {priorityLabelBn(item.priority)}
                              </span>
                            </td>
                            <td className="px-3 py-2.5 align-top text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                {isTechItem ? (
                                  <button
                                    type="button"
                                    onClick={() => handleActionItemHandover(item, true)}
                                    className="px-2.5 py-1 rounded border border-slate-200 hover:border-[#0F1E36] text-[11px] font-medium text-[#0F1E36] inline-flex items-center gap-1"
                                  >
                                    <Wrench className="w-3 h-3 text-[#D49B2A]" />
                                    <span>Tech চেইনে পাঠান</span>
                                  </button>
                                ) : null}
                                {item.ownerType === 'ai' ? (
                                  <button
                                    type="button"
                                    onClick={() => handleActionItemHandover(item, false)}
                                    className="px-2.5 py-1 rounded border border-slate-200 hover:border-[#0F1E36] text-[11px] font-medium text-[#0F1E36] inline-flex items-center gap-1"
                                  >
                                    <span>এজেন্টে ওপেন</span>
                                    <ArrowUpRight className="w-3 h-3" />
                                  </button>
                                ) : null}
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {selectedMeeting.minutes.risksAndComplianceBn.length > 0 ? (
                <div className="bg-[#FFF7ED] border border-[#FED7AA] rounded-md p-4 space-y-1">
                  <p className="text-xs font-semibold text-[#9A3412] flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4" />
                    <span>ঝুঁকি ও কমপ্লায়েন্স সতর্কতা</span>
                  </p>
                  {selectedMeeting.minutes.risksAndComplianceBn.map((r, i) => (
                    <p key={i} className="text-xs text-[#7C2D12]">
                      - {r}
                    </p>
                  ))}
                </div>
              ) : null}

              {selectedMeeting.minutes.nextMeetingRecommendationBn ? (
                <div className="text-xs text-slate-600 pt-2 border-t border-slate-100">
                  <span className="font-semibold text-[#0F1E36]">পরবর্তী ফলো-আপ: </span>
                  {selectedMeeting.minutes.nextMeetingRecommendationBn}
                </div>
              ) : null}
            </section>
          ) : null}
        </div>
      )}
    </div>
  );
}
