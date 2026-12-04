'use client';

import { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Download,
  Play,
  Printer,
  RefreshCw,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import type { AiStructuredAgentOutput } from '@/lib/ai-team/registry';
import type {
  DevQaSecurityBundle,
  TechAuditScopeId,
  TechDiagnosticsReport,
  TechIncidentEntry,
  TechScopeDefinition,
} from '@/lib/ai-team/techOps';
import type { AiTaskRecord } from '@/lib/types';

interface AiTechEngineeringPanelProps {
  diagnostics: TechDiagnosticsReport | null;
  techAuditScopes: TechScopeDefinition[];
  initialFocusNote?: string;
  geminiConfigured: boolean;
  canRun: boolean;
  canApprove: boolean;
  onPostAction: <T = Record<string, unknown>>(
    action: string,
    payload: Record<string, unknown>
  ) => Promise<{ ok: boolean; error?: string } & T>;
  onRefreshWorkspace: () => Promise<void>;
  onApproveTask: (taskId: string) => Promise<void>;
  onClearInitialFocus?: () => void;
  onToast: (type: 'ok' | 'err', text: string) => void;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function printTechReportSafe(title: string, subtitle: string, body: string) {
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
  )}</h1><p class="meta">${escapeHtml(subtitle)}</p><pre>${escapeHtml(body)}</pre></body></html>`);
  doc.close();
  iframe.contentWindow?.focus();
  iframe.contentWindow?.print();
  setTimeout(() => {
    if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
  }, 1500);
}

function downloadText(filename: string, content: string) {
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

export function AiTechEngineeringPanel({
  diagnostics: initialDiagnostics,
  techAuditScopes,
  initialFocusNote,
  geminiConfigured,
  canRun,
  canApprove,
  onPostAction,
  onRefreshWorkspace,
  onApproveTask,
  onClearInitialFocus,
  onToast,
}: AiTechEngineeringPanelProps) {
  const [liveDiag, setLiveDiag] = useState<TechDiagnosticsReport | null>(initialDiagnostics);
  const [runningDiag, setRunningDiag] = useState(false);
  const [runningPing, setRunningPing] = useState(false);

  // Incident Root-Cause Analysis
  const [analyzingIncidentId, setAnalyzingIncidentId] = useState('');
  const [incidentAnalysis, setIncidentAnalysis] = useState<{
    incidentTitle: string;
    output: AiStructuredAgentOutput;
  } | null>(null);

  // 3-Stage Dev -> QA -> Security Chain
  const [scopeId, setScopeId] = useState<TechAuditScopeId>('full_health');
  const [focusNote, setFocusNote] = useState('');
  const [runningChain, setRunningChain] = useState(false);
  const [chainResult, setChainResult] = useState<{
    task: AiTaskRecord;
    output: AiStructuredAgentOutput & { dev_qa_security_bundle: DevQaSecurityBundle };
  } | null>(null);
  const [activeChainTab, setActiveChainTab] = useState<'dev' | 'qa' | 'security' | 'all'>('dev');
  const [copiedKey, setCopiedKey] = useState('');

  useEffect(() => {
    if (initialDiagnostics) setLiveDiag(initialDiagnostics);
  }, [initialDiagnostics]);

  useEffect(() => {
    if (initialFocusNote) {
      setFocusNote(initialFocusNote);
      setScopeId('custom_feature');
      onClearInitialFocus?.();
    }
  }, [initialFocusNote, onClearInitialFocus]);

  const handleRunDiagnostics = async (withGeminiPing: boolean) => {
    if (withGeminiPing) setRunningPing(true);
    else setRunningDiag(true);
    try {
      const res = await onPostAction<{ diagnostics?: TechDiagnosticsReport }>(
        'run_tech_diagnostics',
        { runGeminiPing: withGeminiPing }
      );
      if (!res.ok || !res.diagnostics) {
        onToast('err', res.error || 'সিস্টেম ডায়াগনস্টিকস চালানো যায়নি।');
        return;
      }
      setLiveDiag(res.diagnostics);
      onToast(
        res.diagnostics.gemini.ping && !res.diagnostics.gemini.ping.ok ? 'err' : 'ok',
        res.diagnostics.gemini.ping
          ? res.diagnostics.gemini.ping.messageBn
          : `লাইভ সিস্টেম ডায়াগনস্টিকস সম্পন্ন (${res.diagnostics.sheets.latencyMs}ms)।`
      );
    } finally {
      setRunningDiag(false);
      setRunningPing(false);
    }
  };

  const handleAnalyzeIncident = async (incident: TechIncidentEntry) => {
    if (!canRun || !geminiConfigured) return;
    setAnalyzingIncidentId(incident.id);
    try {
      const res = await onPostAction<{
        task?: AiTaskRecord;
        output?: AiStructuredAgentOutput;
      }>('analyze_tech_incident', {
        incidentTitle: incident.title,
        incidentDetail: incident.detail,
      });
      if (!res.ok || !res.output) {
        onToast('err', res.error || 'এরর বিশ্লেষণ করা যায়নি।');
        return;
      }
      setIncidentAnalysis({ incidentTitle: incident.title, output: res.output });
      onToast('ok', 'AI রুট-কজ বিশ্লেষণ ও সমাধান গাইড প্রস্তুত হয়েছে।');
      await onRefreshWorkspace();
    } finally {
      setAnalyzingIncidentId('');
    }
  };

  const handleRunChain = async () => {
    if (!canRun || !geminiConfigured || runningChain) return;
    setRunningChain(true);
    try {
      const res = await onPostAction<{
        task?: AiTaskRecord;
        output?: AiStructuredAgentOutput & { dev_qa_security_bundle: DevQaSecurityBundle };
      }>('run_dev_qa_security_chain', {
        scopeId,
        focusNote: focusNote.trim(),
      });
      if (!res.ok || !res.task || !res.output) {
        onToast('err', res.error || 'Dev → QA → Security অডিট চেইন চালানো যায়নি।');
        return;
      }
      setChainResult({ task: res.task, output: res.output });
      setActiveChainTab('dev');
      onToast(
        'ok',
        '৩-ধাপের Dev → QA → Security অডিট সম্পন্ন ও অ্যাপ্রুভালের জন্য সংরক্ষিত হয়েছে।'
      );
      await onRefreshWorkspace();
    } finally {
      setRunningChain(false);
    }
  };

  const handleCopy = async (key: string, text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      onToast('ok', `${label} কপি হয়েছে।`);
      setTimeout(() => setCopiedKey(''), 1800);
    } catch {
      onToast('err', 'কপি করা যায়নি।');
    }
  };

  const overallToneClass =
    liveDiag?.healthSummary.overallStatus === 'healthy'
      ? 'text-[#16A34A]'
      : liveDiag?.healthSummary.overallStatus === 'degraded'
      ? 'text-[#DC2626]'
      : 'text-[#D97706]';

  return (
    <div className="space-y-6">
      {/* Live System Health & Diagnostics */}
      <section className="bg-white border border-slate-200 rounded-md p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
              <Activity className="w-3.5 h-3.5 text-[#D49B2A]" />
              <span>রিয়েল-টাইম সার্ভার হেলথ ও ডায়াগনস্টিকস</span>
              {liveDiag ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className={`font-medium ${overallToneClass}`}>
                    {liveDiag.healthSummary.overallLabelBn}
                  </span>
                </>
              ) : null}
            </div>
            <h3 className="text-base font-semibold text-[#0F1E36]">
              Google Sheets, Gemini AI, Meta ওয়েবহুক ও সিস্টেম কানেক্টিভিটি
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={runningDiag}
              onClick={() => void handleRunDiagnostics(false)}
              className="px-3 py-1.5 rounded-md border border-slate-200 hover:border-[#0F1E36] text-xs font-medium text-[#0F1E36] inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${runningDiag ? 'animate-spin' : ''}`} />
              <span>{runningDiag ? 'যাচাই চলছে...' : 'হেলথ রিফ্রেশ'}</span>
            </button>
            {canRun ? (
              <button
                type="button"
                disabled={runningPing || !geminiConfigured}
                onClick={() => void handleRunDiagnostics(true)}
                className="px-3.5 py-1.5 rounded-md bg-[#0F1E36] hover:bg-[#193054] disabled:opacity-50 text-white text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5 text-[#D49B2A]" />
                <span>{runningPing ? 'Gemini পিং চলছে...' : 'লাইভ Gemini পিং টেস্ট'}</span>
              </button>
            ) : null}
          </div>
        </div>

        {liveDiag ? (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="p-4 rounded-md bg-[#F8FAFC] border border-slate-200 space-y-1">
                <p className="text-xs text-slate-500">Google Sheets সিঙ্ক</p>
                <p
                  className={`text-sm font-semibold ${
                    liveDiag.sheets.connected ? 'text-[#16A34A]' : 'text-[#D97706]'
                  }`}
                >
                  {liveDiag.sheets.connected ? 'লাইভ সংযুক্ত' : 'লোকাল ফলব্যাক মোড'}
                </p>
                <p className="text-xs text-slate-600 font-mono tabular-nums">
                  রেসপন্স: {liveDiag.sheets.latencyMs}ms · লিড {liveDiag.sheets.counts.leads}
                </p>
              </div>

              <div className="p-4 rounded-md bg-[#F8FAFC] border border-slate-200 space-y-1">
                <p className="text-xs text-slate-500">Gemini AI ইঞ্জিন</p>
                <p
                  className={`text-sm font-semibold ${
                    liveDiag.gemini.configured ? 'text-[#16A34A]' : 'text-[#DC2626]'
                  }`}
                >
                  {liveDiag.gemini.configured ? 'কনফিগার্ড ও প্রস্তুত' : 'API Key অনুপস্থিত'}
                </p>
                <p className="text-xs text-slate-600 font-mono truncate">
                  {liveDiag.gemini.fastModel}
                  {liveDiag.gemini.ping ? ` · ${liveDiag.gemini.ping.durationMs}ms` : ''}
                </p>
              </div>

              <div className="p-4 rounded-md bg-[#F8FAFC] border border-slate-200 space-y-1">
                <p className="text-xs text-slate-500">Meta ও Auto-Triage</p>
                <p className="text-sm font-semibold text-[#0F1E36]">
                  FB: {liveDiag.integrations.facebookConfigured ? 'চালু' : 'বন্ধ'} · IG:{' '}
                  {liveDiag.integrations.instagramConfigured ? 'চালু' : 'বন্ধ'}
                </p>
                <p className="text-xs text-slate-600">
                  Webhook: {liveDiag.integrations.webhookConfigured ? 'সক্রিয়' : 'সেট নেই'} · Auto-Triage:{' '}
                  {liveDiag.integrations.autoTriageEnabled ? 'চালু' : 'বন্ধ'}
                </p>
              </div>

              <div className="p-4 rounded-md bg-[#F8FAFC] border border-slate-200 space-y-1">
                <p className="text-xs text-slate-500">অপারেশনাল অ্যালার্ট</p>
                <p
                  className={`text-sm font-semibold font-mono tabular-nums ${
                    liveDiag.healthSummary.failedAiTasksCount > 0
                      ? 'text-[#DC2626]'
                      : 'text-[#16A34A]'
                  }`}
                >
                  ফেইল্ড টাস্ক: {liveDiag.healthSummary.failedAiTasksCount}
                </p>
                <p className="text-xs text-slate-600 font-mono tabular-nums">
                  পেন্ডিং অ্যাপ্রুভাল: {liveDiag.healthSummary.pendingApprovalsCount} · ইনসিডেন্ট:{' '}
                  {liveDiag.healthSummary.openIncidentsCount}
                </p>
              </div>
            </div>

            {liveDiag.gemini.ping ? (
              <div
                className={`rounded-md px-4 py-2.5 text-xs border ${
                  liveDiag.gemini.ping.ok
                    ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'
                    : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
                }`}
              >
                <span className="font-semibold">লাইভ Gemini পিং ফলাফল: </span>
                {liveDiag.gemini.ping.messageBn}
              </div>
            ) : null}

            {/* Live Record Counts Strip */}
            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600 font-mono tabular-nums">
              <span className="font-sans font-medium text-slate-500">ডেটা ভলিউম:</span>
              <span>দেশ {liveDiag.sheets.counts.countries}</span>
              <span>লিড {liveDiag.sheets.counts.leads}</span>
              <span>ভিসা ফাইল {liveDiag.sheets.counts.students}</span>
              <span>পেমেন্ট {liveDiag.sheets.counts.payments}</span>
              <span>পার্টনার লেজার {liveDiag.sheets.counts.partnerLedger}</span>
              <span>স্টাফ {liveDiag.sheets.counts.employees}</span>
              <span>হাজিরা {liveDiag.sheets.counts.attendance}</span>
              <span>কলিং কিউ {liveDiag.sheets.counts.callingQueue}</span>
              <span>AI টাস্ক {liveDiag.sheets.counts.aiTasks}</span>
              <span>KB {liveDiag.sheets.counts.knowledgeBase}</span>
              <span>অডিট {liveDiag.sheets.counts.auditLogs}</span>
            </div>
          </>
        ) : (
          <p className="text-xs text-slate-500">ডায়াগনস্টিকস ডেটা লোড হচ্ছে...</p>
        )}
      </section>

      {/* Recent Errors & 1-Click AI Root-Cause Triage */}
      <section className="bg-white border border-slate-200 rounded-md p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
          <div>
            <h3 className="text-sm font-semibold text-[#0F1E36]">
              সাম্প্রতিক এরর ও ইনসিডেন্ট ট্রেজ
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              ফেইল্ড AI টাস্ক বা অডিট সতর্কতায় এক ক্লিকে DevOps &amp; Security এজেন্ট দিয়ে রুট-কজ বিশ্লেষণ চালান।
            </p>
          </div>
        </div>

        {!liveDiag || liveDiag.recentIncidents.length === 0 ? (
          <div className="p-4 rounded-md bg-[#F8FAFC] border border-slate-200 text-xs text-[#166534] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>সাম্প্রতিক লগে কোনো ফেইল্ড AI টাস্ক বা সিস্টেম এরর পাওয়া যায়নি।</span>
          </div>
        ) : (
          <div className="divide-y divide-slate-100 border border-slate-200 rounded-md">
            {liveDiag.recentIncidents.map((inc) => (
              <div
                key={inc.id}
                className="p-3.5 flex flex-wrap items-start justify-between gap-3 hover:bg-slate-50/70"
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <AlertTriangle
                      className={`w-3.5 h-3.5 shrink-0 ${
                        inc.severity === 'error' ? 'text-[#DC2626]' : 'text-[#D97706]'
                      }`}
                    />
                    <span className="font-semibold text-[#0F1E36]">{inc.title}</span>
                    <span className="text-[11px] font-mono text-slate-400">
                      {inc.timestamp ? inc.timestamp.slice(0, 16).replace('T', ' ') : ''}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 line-clamp-2">{inc.detail}</p>
                </div>
                {canRun ? (
                  <button
                    type="button"
                    disabled={analyzingIncidentId === inc.id || !geminiConfigured}
                    onClick={() => void handleAnalyzeIncident(inc)}
                    className="px-3 py-1.5 rounded-md border border-slate-200 hover:border-[#0F1E36] text-xs font-medium text-[#0F1E36] whitespace-nowrap shrink-0 disabled:opacity-50"
                  >
                    {analyzingIncidentId === inc.id
                      ? 'বিশ্লেষণ চলছে...'
                      : 'AI রুট-কজ বিশ্লেষণ'}
                  </button>
                ) : null}
              </div>
            ))}
          </div>
        )}

        {incidentAnalysis ? (
          <div className="bg-[#F8FAFC] border border-slate-200 rounded-md p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-xs font-semibold text-[#0F1E36]">
                রুট-কজ বিশ্লেষণ: {incidentAnalysis.output.title}
              </h4>
              <button
                type="button"
                onClick={() =>
                  void handleCopy(
                    'inc_copy',
                    incidentAnalysis.output.deliverable_text ||
                      incidentAnalysis.output.executive_summary,
                    'রুট-কজ রিপোর্ট'
                  )
                }
                className="px-2.5 py-1 rounded border border-slate-200 bg-white text-xs text-slate-700 inline-flex items-center gap-1"
              >
                {copiedKey === 'inc_copy' ? (
                  <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                ) : (
                  <ClipboardCopy className="w-3.5 h-3.5" />
                )}
                <span>কপি</span>
              </button>
            </div>
            <p className="text-xs text-slate-700 whitespace-pre-wrap leading-relaxed">
              {incidentAnalysis.output.deliverable_text || incidentAnalysis.output.executive_summary}
            </p>
          </div>
        ) : null}
      </section>

      {/* 3-Stage Engineering Audit Chain: Developer -> QA -> DevOps & Security */}
      <section className="bg-white border border-slate-200 rounded-md p-6 space-y-5">
        <div className="pb-4 border-b border-slate-200">
          <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
            <Wrench className="w-3.5 h-3.5 text-[#D49B2A]" />
            <span>৩-ধাপের ইঞ্জিনিয়ারিং ও নিরাপত্তা অডিট চেইন</span>
          </div>
          <h3 className="text-base font-semibold text-[#0F1E36]">
            Developer → QA Tester → DevOps &amp; Security Guard
          </h3>
          <p className="text-xs text-slate-600 mt-1">
            এক ক্লিকে আর্কিটেকচার স্পেক, রিগ্রেশন QA চেকলিস্ট এবং RBAC/প্রাইভেসি নিরাপত্তা অডিট তৈরি করুন (নিরাপত্তা সুপারিশে Super Admin অনুমোদন নীতিমালা বজায় থাকবে)।
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              অডিট স্কোপ নির্বাচন করুন
            </label>
            <select
              value={scopeId}
              onChange={(e) => setScopeId(e.target.value as TechAuditScopeId)}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md bg-white focus:outline-none focus:border-[#0F1E36]"
            >
              {techAuditScopes.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.labelBn}
                </option>
              ))}
            </select>
            <p className="text-[11px] text-slate-500 mt-1">
              {techAuditScopes.find((s) => s.id === scopeId)?.summaryBn}
            </p>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              নির্দিষ্ট ফিচার, বাগ বা মিটিং অ্যাকশন নোট (ঐচ্ছিক)
            </label>
            <input
              type="text"
              value={focusNote}
              onChange={(e) => setFocusNote(e.target.value)}
              placeholder="যেমন: /track পেজে পাসপোর্ট ভ্যালিডেশন বা Meta লিড সিঙ্ক অপ্টিমাইজেশন"
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-md focus:outline-none focus:border-[#0F1E36]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-slate-500">
            ফলাফল স্বয়ংক্রিয়ভাবে AiTasks-এ সংরক্ষিত হবে এবং সিকিউরিটি চেকের জন্য needs_approval স্ট্যাটাস পাবে।
          </span>
          <button
            type="button"
            disabled={!canRun || !geminiConfigured || runningChain}
            onClick={() => void handleRunChain()}
            className="px-4 py-2 rounded-md bg-[#0F1E36] hover:bg-[#193054] disabled:opacity-50 text-white text-xs font-medium inline-flex items-center gap-2 whitespace-nowrap transition-colors"
          >
            <ShieldCheck className="w-4 h-4 text-[#D49B2A]" />
            <span>
              {runningChain
                ? '৩-ধাপের Dev → QA → Security অডিট চলছে...'
                : 'Dev → QA → Security চেইন চালান'}
            </span>
          </button>
        </div>

        {chainResult ? (
          <div className="pt-5 border-t border-slate-200 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs text-slate-500 font-mono">
                  টাস্ক: {chainResult.task.id} · স্ট্যাটাস:{' '}
                  <span className="font-sans text-[#9A6D14] font-medium">
                    {chainResult.task.approval_status === 'approved'
                      ? 'অনুমোদিত'
                      : 'অ্যাপ্রুভাল পেন্ডিং'}
                  </span>
                </p>
                <h4 className="text-sm font-semibold text-[#0F1E36] mt-0.5">
                  {chainResult.output.title}
                </h4>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    void handleCopy(
                      'chain_copy',
                      chainResult.output.deliverable_text,
                      '৩-ধাপের টেক অডিট রিপোর্ট'
                    )
                  }
                  className="px-2.5 py-1.5 rounded-md border border-slate-200 text-xs text-slate-700 inline-flex items-center gap-1"
                >
                  {copiedKey === 'chain_copy' ? (
                    <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                  ) : (
                    <ClipboardCopy className="w-3.5 h-3.5" />
                  )}
                  <span>কপি</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    printTechReportSafe(
                      chainResult.output.title,
                      `Wasia World Tech Engineering Audit · ${chainResult.task.id}`,
                      chainResult.output.deliverable_text
                    )
                  }
                  className="px-2.5 py-1.5 rounded-md border border-slate-200 text-xs text-slate-700 inline-flex items-center gap-1"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>প্রিন্ট / PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadText(
                      `wasia-tech-audit-${chainResult.task.id}.txt`,
                      chainResult.output.deliverable_text
                    )
                  }
                  className="px-2.5 py-1.5 rounded-md border border-slate-200 text-xs text-slate-700 inline-flex items-center gap-1"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>.txt</span>
                </button>
                {canApprove && chainResult.task.approval_status !== 'approved' ? (
                  <button
                    type="button"
                    onClick={() => void onApproveTask(chainResult.task.id)}
                    className="px-3 py-1.5 rounded-md bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-medium inline-flex items-center gap-1"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>অনুমোদন দিন</span>
                  </button>
                ) : null}
              </div>
            </div>

            {/* Segmented Stage View */}
            <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#F8FAFC] border border-slate-200 rounded-md">
              {(
                [
                  { id: 'dev', label: '১) Developer স্পেক' },
                  { id: 'qa', label: '২) QA চেকলিস্ট' },
                  { id: 'security', label: '৩) DevOps ও Security' },
                  { id: 'all', label: 'সম্পূর্ণ রিপোর্ট' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveChainTab(tab.id)}
                  className={`px-3 py-1.5 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                    activeChainTab === tab.id
                      ? 'bg-[#0F1E36] text-white'
                      : 'text-slate-600 hover:text-[#0F1E36]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="bg-[#F8FAFC] border border-slate-200 rounded-md p-4 text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
              {activeChainTab === 'dev'
                ? chainResult.output.dev_qa_security_bundle.developer_output.deliverable_text
                : activeChainTab === 'qa'
                ? chainResult.output.dev_qa_security_bundle.qa_output.deliverable_text
                : activeChainTab === 'security'
                ? chainResult.output.dev_qa_security_bundle.security_output.deliverable_text
                : chainResult.output.deliverable_text}
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
