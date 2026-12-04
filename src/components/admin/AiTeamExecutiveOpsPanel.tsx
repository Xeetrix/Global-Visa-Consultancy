'use client';

import { FormEvent, useMemo, useState } from 'react';
import {
  Briefcase,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Code2,
  Download,
  FileSpreadsheet,
  Printer,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Users,
  Wrench,
} from 'lucide-react';
import type { AiTaskRecord } from '@/lib/types';
import type { AiStructuredAgentOutput } from '@/lib/ai-team/registry';
import type {
  DevQaAuditScopeId,
  DevQaChainedBundle,
  DevQaScopeDefinition,
  ExecutiveMetricsDigest,
} from '@/lib/ai-team/executiveOps';

interface AiTeamExecutiveOpsPanelProps {
  executiveMetrics: ExecutiveMetricsDigest | null;
  devQaScopes: DevQaScopeDefinition[];
  aiTasks: AiTaskRecord[];
  canRun: boolean;
  canApprove: boolean;
  autoRunningCeoBrief: boolean;
  onTriggerCeoBrief: (focusNote?: string) => Promise<AiTaskRecord | null>;
  onPostAction: <T>(
    action: string,
    payload: Record<string, unknown>
  ) => Promise<{ ok: boolean; error?: string } & T>;
  onApproveTask: (taskId: string, decision: 'approve_task' | 'reject_task') => Promise<void>;
  onRefreshWorkspace: () => Promise<void>;
  onToast: (type: 'ok' | 'err', text: string) => void;
}

function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function parseTaskJson<T = AiStructuredAgentOutput>(raw: string): T | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function formatBriefAsPlainText(
  task: AiTaskRecord,
  output: AiStructuredAgentOutput,
  metrics?: ExecutiveMetricsDigest | null
): string {
  const lines: string[] = [
    '====================================================',
    'WASIA WORLD — GLOBAL VISA CONSULTANCY',
    output.title || 'CEO Daily Executive Brief',
    `তারিখ ও সময়: ${task.created_at.replace('T', ' ').slice(0, 16)} | টাস্ক আইডি: ${task.id}`,
    '====================================================',
    '',
  ];

  if (metrics) {
    lines.push('--- লাইভ অপারেশনাল সারসংক্ষেপ ---');
    lines.push(metrics.summaryTextBn);
    lines.push('');
  }

  lines.push('--- এক্সিকিউটিভ সারসংক্ষেপ ---');
  lines.push(output.executive_summary || '');
  lines.push('');

  if (output.deliverable_text) {
    lines.push('--- বিস্তারিত এক্সিকিউটিভ ব্রিফ ---');
    lines.push(output.deliverable_text);
    lines.push('');
  }

  if (output.action_items.length > 0) {
    lines.push('--- আজকের অগ্রাধিকার করণীয় ---');
    output.action_items.forEach((item, idx) => lines.push(`${idx + 1}. ${item}`));
    lines.push('');
  }

  if (output.risks_or_compliance_flags.length > 0) {
    lines.push('--- ঝুঁকি ও কমপ্লায়েন্স সতর্কতা ---');
    output.risks_or_compliance_flags.forEach((flag) => lines.push(`• ${flag}`));
    lines.push('');
  }

  return lines.join('\n');
}

function printExecutiveBriefViaIframe(
  task: AiTaskRecord,
  output: AiStructuredAgentOutput,
  metrics?: ExecutiveMetricsDigest | null
): boolean {
  if (typeof document === 'undefined') return false;
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');

  const safeTitle = escapeHtml(output.title || 'CEO Daily Executive Brief');
  const safeDate = escapeHtml(task.created_at.replace('T', ' ').slice(0, 16));
  const safeSummary = escapeHtml(output.executive_summary || '');
  const safeBody = escapeHtml(output.deliverable_text || '').replaceAll('\n', '<br />');
  const actionsHtml = output.action_items
    .map((a) => `<li>${escapeHtml(a)}</li>`)
    .join('');
  const risksHtml = output.risks_or_compliance_flags
    .map((r) => `<li>${escapeHtml(r)}</li>`)
    .join('');

  const metricsHtml = metrics
    ? `<table class="metrics">
        <tr>
          <td><strong>মোট / আজকের লিড</strong><br/>${metrics.totalLeads} / ${metrics.todayLeads}</td>
          <td><strong>অ্যাক্টিভ ভিসা ফাইল</strong><br/>${metrics.activeVisaFiles}</td>
          <td><strong>ভেরিফায়েড আয়</strong><br/>৳${Math.round(metrics.verifiedRevenueBdt).toLocaleString('en-US')}</td>
          <td><strong>ক্লায়েন্ট বকেয়া</strong><br/>৳${Math.round(metrics.totalClientDueBdt).toLocaleString('en-US')}</td>
          <td><strong>পেন্ডিং অ্যাপ্রুভাল</strong><br/>${metrics.pendingApprovalsCount}</td>
        </tr>
      </table>`
    : '';

  const html = `<!doctype html>
<html lang="bn">
<head>
  <meta charset="utf-8" />
  <title>${safeTitle} — Wasia World</title>
  <style>
    @page { size: A4; margin: 16mm; }
    body { font-family: system-ui, -apple-system, sans-serif; color: #0F1E36; line-height: 1.6; font-size: 12px; }
    .header { border-bottom: 2px solid #D49B2A; padding-bottom: 10px; margin-bottom: 16px; }
    .brand { font-size: 11px; letter-spacing: 0.1em; color: #9A6D14; text-transform: uppercase; font-weight: 700; }
    h1 { margin: 4px 0 4px; font-size: 20px; color: #0F1E36; }
    .meta { font-size: 11px; color: #475569; }
    .metrics { width: 100%; border-collapse: collapse; margin: 14px 0; }
    .metrics td { border: 1px solid #CBD5E1; padding: 8px; font-size: 11px; vertical-align: top; }
    h2 { font-size: 13px; color: #0F1E36; margin: 16px 0 6px; border-bottom: 1px solid #E2E8F0; padding-bottom: 3px; }
    .body-box { background: #F8FAFC; border: 1px solid #E2E8F0; padding: 12px; border-radius: 6px; }
    .risk-box { background: #FFFBEB; border: 1px solid #FDE68A; padding: 10px 12px; border-radius: 6px; margin-top: 12px; }
    ul, ol { margin: 6px 0 0 18px; padding: 0; }
    li { margin-bottom: 4px; }
  </style>
</head>
<body>
  <div class="header">
    <div class="brand">Wasia World — Global Visa Consultancy</div>
    <h1>${safeTitle}</h1>
    <div class="meta">তারিখ ও সময়: ${safeDate} · টাস্ক আইডি: ${escapeHtml(task.id)}</div>
  </div>
  ${metricsHtml}
  <h2>এক্সিকিউটিভ সারসংক্ষেপ</h2>
  <p>${safeSummary}</p>
  <h2>বিস্তারিত ব্রিফ ও ডিপার্টমেন্ট বিশ্লেষণ</h2>
  <div class="body-box">${safeBody}</div>
  ${actionsHtml ? `<h2>অগ্রাধিকার করণীয়</h2><ol>${actionsHtml}</ol>` : ''}
  ${risksHtml ? `<div class="risk-box"><strong>ঝুঁকি ও কমপ্লায়েন্স সতর্কতা</strong><ul>${risksHtml}</ul></div>` : ''}
</body>
</html>`;

  iframe.srcdoc = html;
  document.body.appendChild(iframe);

  iframe.onload = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      window.setTimeout(() => {
        if (iframe.parentNode) iframe.parentNode.removeChild(iframe);
      }, 1500);
    }
  };
  return true;
}

export function AiTeamExecutiveOpsPanel({
  executiveMetrics,
  devQaScopes,
  aiTasks,
  canRun,
  canApprove,
  autoRunningCeoBrief,
  onTriggerCeoBrief,
  onPostAction,
  onApproveTask,
  onRefreshWorkspace,
  onToast,
}: AiTeamExecutiveOpsPanelProps) {
  const [ceoFocusNote, setCeoFocusNote] = useState('');
  const [latestCeoTask, setLatestCeoTask] = useState<AiTaskRecord | null>(null);
  const [copiedKey, setCopiedKey] = useState('');

  // Finance Intelligence state
  const [financeFocus, setFinanceFocus] = useState('');
  const [runningFinance, setRunningFinance] = useState(false);
  const [latestFinanceTask, setLatestFinanceTask] = useState<AiTaskRecord | null>(null);

  // HR Intelligence state
  const [hrFocus, setHrFocus] = useState('');
  const [runningHr, setRunningHr] = useState(false);
  const [latestHrTask, setLatestHrTask] = useState<AiTaskRecord | null>(null);

  // Dev + QA Chained Audit state
  const [devQaScope, setDevQaScope] = useState<DevQaAuditScopeId>('full_health');
  const [devQaFocus, setDevQaFocus] = useState('');
  const [runningDevQa, setRunningDevQa] = useState(false);
  const [latestDevQaTask, setLatestDevQaTask] = useState<AiTaskRecord | null>(null);
  const [devQaOutputTab, setDevQaOutputTab] = useState<'developer' | 'qa'>('developer');

  // Auto-resolve most recent saved tasks of each type from AiTasks if not freshly run in session
  const resolvedCeoTask = useMemo(() => {
    if (latestCeoTask) return latestCeoTask;
    return (
      aiTasks.find(
        (t) =>
          t.assigned_agent === 'general_manager' &&
          (t.input_summary.includes('CEO Daily Brief') ||
            t.output_json.includes('"ceo_daily_brief"'))
      ) || null
    );
  }, [latestCeoTask, aiTasks]);

  const resolvedFinanceTask = useMemo(() => {
    if (latestFinanceTask) {
      return aiTasks.find((t) => t.id === latestFinanceTask.id) || latestFinanceTask;
    }
    return aiTasks.find((t) => t.assigned_agent === 'finance_manager') || null;
  }, [latestFinanceTask, aiTasks]);

  const resolvedHrTask = useMemo(() => {
    if (latestHrTask) return latestHrTask;
    return aiTasks.find((t) => t.assigned_agent === 'hr_manager') || null;
  }, [latestHrTask, aiTasks]);

  const resolvedDevQaTask = useMemo(() => {
    if (latestDevQaTask) return latestDevQaTask;
    return (
      aiTasks.find(
        (t) =>
          t.output_json.includes('"dev_qa_audit_chain"') ||
          t.input_summary.includes('Dev + QA Chain')
      ) || null
    );
  }, [latestDevQaTask, aiTasks]);

  const ceoOutput = resolvedCeoTask ? parseTaskJson<AiStructuredAgentOutput>(resolvedCeoTask.output_json) : null;
  const financeOutput = resolvedFinanceTask
    ? parseTaskJson<AiStructuredAgentOutput>(resolvedFinanceTask.output_json)
    : null;
  const hrOutput = resolvedHrTask
    ? parseTaskJson<AiStructuredAgentOutput>(resolvedHrTask.output_json)
    : null;
  const devQaOutput = resolvedDevQaTask
    ? parseTaskJson<AiStructuredAgentOutput & { dev_qa_bundle?: DevQaChainedBundle }>(
        resolvedDevQaTask.output_json
      )
    : null;

  const handleCopy = async (key: string, text: string) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? '' : prev)), 2200);
    } catch {
      onToast('err', 'ক্লিপবোর্ডে কপি করা যায়নি।');
    }
  };

  const handleDownloadCeoTxt = () => {
    if (!resolvedCeoTask || !ceoOutput) return;
    const text = formatBriefAsPlainText(resolvedCeoTask, ceoOutput, executiveMetrics);
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `wasia-world-ceo-brief-${executiveMetrics?.dateIso || new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    onToast('ok', 'CEO Daily Brief টেক্সট ফাইল ডাউনলোড হয়েছে।');
  };

  const handlePrintCeoPdf = () => {
    if (!resolvedCeoTask || !ceoOutput) return;
    const ok = printExecutiveBriefViaIframe(resolvedCeoTask, ceoOutput, executiveMetrics);
    if (!ok) {
      onToast('err', 'প্রিন্ট প্রিভিউ খোলা যায়নি।');
    }
  };

  const handleGenerateCeoSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const task = await onTriggerCeoBrief(ceoFocusNote.trim() || undefined);
    if (task) {
      setLatestCeoTask(task);
      setCeoFocusNote('');
    }
  };

  const handleRunFinance = async (e: FormEvent) => {
    e.preventDefault();
    if (!canRun) return;
    setRunningFinance(true);
    try {
      const res = await onPostAction<{ task?: AiTaskRecord }>('executive_finance_intel', {
        focusNote: financeFocus.trim() || undefined,
      });
      if (!res.ok) {
        onToast('err', res.error || 'Finance রিকনসিলিয়েশন রিপোর্ট ব্যর্থ হয়েছে।');
        return;
      }
      if (res.task) setLatestFinanceTask(res.task);
      setFinanceFocus('');
      onToast(
        'ok',
        'Finance Manager রিকনসিলিয়েশন ও ক্যাশ-ফ্লো রিপোর্ট তৈরি হয়েছে (অ্যাডমিন অ্যাপ্রুভাল পেন্ডিং)।'
      );
      await onRefreshWorkspace();
    } finally {
      setRunningFinance(false);
    }
  };

  const handleRunHr = async (e: FormEvent) => {
    e.preventDefault();
    if (!canRun) return;
    setRunningHr(true);
    try {
      const res = await onPostAction<{ task?: AiTaskRecord }>('executive_hr_intel', {
        focusNote: hrFocus.trim() || undefined,
      });
      if (!res.ok) {
        onToast('err', res.error || 'HR পারফরম্যান্স রিপোর্ট ব্যর্থ হয়েছে।');
        return;
      }
      if (res.task) setLatestHrTask(res.task);
      setHrFocus('');
      onToast('ok', 'HR হাজিরা ও হিউম্যান কলিং টিম পারফরম্যান্স নোট তৈরি হয়েছে।');
      await onRefreshWorkspace();
    } finally {
      setRunningHr(false);
    }
  };

  const handleRunDevQa = async (e: FormEvent) => {
    e.preventDefault();
    if (!canRun) return;
    setRunningDevQa(true);
    try {
      const res = await onPostAction<{ task?: AiTaskRecord }>('executive_dev_qa_chain', {
        scopeId: devQaScope,
        focusNote: devQaFocus.trim() || undefined,
      });
      if (!res.ok) {
        onToast('err', res.error || 'Dev + QA চেইন অডিট ব্যর্থ হয়েছে।');
        return;
      }
      if (res.task) {
        setLatestDevQaTask(res.task);
        setDevQaOutputTab('developer');
      }
      onToast('ok', 'Developer স্পেক ও QA টেস্ট চেকলিস্ট চেইন সফলভাবে সম্পন্ন হয়েছে।');
      await onRefreshWorkspace();
    } finally {
      setRunningDevQa(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* ==================================================================== */}
      {/* SECTION 1: AUTOMATED CEO DAILY BRIEFING & ACTION DIGEST              */}
      {/* ==================================================================== */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <p className="font-mono text-[11px] font-semibold text-[#9A6D14]">
              GENERAL MANAGER · EXECUTIVE COMMAND BRIEFING
            </p>
            <h3 className="mt-0.5 font-serif text-xl font-semibold text-[#0F1E36]">
              CEO Daily Executive Brief &amp; Action Digest
            </h3>
            <p className="mt-1 text-xs text-slate-600 max-w-2xl">
              আজকের লিড, কলিং কিউ, ভিসা ফাইল প্রোগ্রেস, পাসপোর্ট/কমপ্লায়েন্স অ্যালার্ট, ভেরিফায়েড আয়-বকেয়া এবং পেন্ডিং অ্যাপ্রুভাল টাস্ক একসাথে বিশ্লেষণ করে এক ক্লিকে বাংলা এক্সিকিউটিভ ব্রিফ তৈরি করে।
            </p>
          </div>
          <form onSubmit={handleGenerateCeoSubmit} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
            <input
              value={ceoFocusNote}
              onChange={(e) => setCeoFocusNote(e.target.value)}
              placeholder="বিশেষ ফোকাস (ঐচ্ছিক)..."
              className="min-h-[40px] w-full sm:w-52 rounded-lg border border-slate-300 bg-[#F8FAFC] px-3 text-xs text-[#0F1E36] focus:border-[#D49B2A] focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={!canRun || autoRunningCeoBrief}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-[#D49B2A] hover:bg-[#BC8720] disabled:opacity-60 px-4 py-2 text-xs font-semibold text-[#091324] whitespace-nowrap cursor-pointer"
            >
              {autoRunningCeoBrief ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" />
              )}
              <span>
                {autoRunningCeoBrief
                  ? 'CEO ব্রিফ তৈরি হচ্ছে...'
                  : "Generate Today's CEO Brief"}
              </span>
            </button>
          </form>
        </div>

        {/* Live Pre-Computed Operational Pulse Strip */}
        {executiveMetrics ? (
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4 pb-4 border-b border-slate-200">
            <div>
              <p className="text-[11px] text-slate-500">মোট / আজকের লিড</p>
              <p className="mt-1 font-mono text-base font-semibold text-[#0F1E36] tabular-nums">
                {executiveMetrics.totalLeads} / +{executiveMetrics.todayLeads}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">ভিসা ফাইল / পাসপোর্ট ঝুঁকি</p>
              <p className="mt-1 font-mono text-base font-semibold text-[#0F1E36] tabular-nums">
                {executiveMetrics.activeVisaFiles}{' '}
                <span
                  className={
                    executiveMetrics.passportRiskAlerts.length > 0
                      ? 'text-[#DC2626] text-xs'
                      : 'text-[#16A34A] text-xs'
                  }
                >
                  ({executiveMetrics.passportRiskAlerts.length} অ্যালার্ট)
                </span>
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">ভেরিফায়েড আয়</p>
              <p className="mt-1 font-mono text-base font-semibold text-[#16A34A] tabular-nums">
                ৳{Math.round(executiveMetrics.verifiedRevenueBdt).toLocaleString('en-US')}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">ক্লায়েন্ট বকেয়া (Due)</p>
              <p className="mt-1 font-mono text-base font-semibold text-[#9A6D14] tabular-nums">
                ৳{Math.round(executiveMetrics.totalClientDueBdt).toLocaleString('en-US')}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">আগ্রহী / ক্লোজার কল</p>
              <p className="mt-1 font-mono text-base font-semibold text-[#0F1E36] tabular-nums">
                {executiveMetrics.callingInterested} / {executiveMetrics.callingHandedToCloser}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-500">অ্যাপ্রুভাল পেন্ডিং</p>
              <p
                className={`mt-1 font-mono text-base font-semibold tabular-nums ${
                  executiveMetrics.pendingApprovalsCount > 0 ? 'text-[#9A6D14]' : 'text-[#16A34A]'
                }`}
              >
                {executiveMetrics.pendingApprovalsCount}
              </p>
            </div>
          </div>
        ) : null}

        {/* CEO Brief Output Reader + Copy / Print-PDF / Download .txt */}
        {resolvedCeoTask && ceoOutput ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="font-serif text-base sm:text-lg font-semibold text-[#0F1E36]">
                  {ceoOutput.title}
                </h4>
                <p className="font-mono text-[11px] text-slate-500 mt-0.5">
                  {resolvedCeoTask.id} · {resolvedCeoTask.created_at.replace('T', ' ').slice(0, 16)} ·{' '}
                  {resolvedCeoTask.tokens_or_cost_note}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    void handleCopy(
                      'ceo-brief',
                      formatBriefAsPlainText(resolvedCeoTask, ceoOutput, executiveMetrics)
                    )
                  }
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-slate-200 bg-white hover:border-[#0F1E36] px-3 py-1.5 text-xs font-medium text-[#0F1E36] cursor-pointer"
                >
                  {copiedKey === 'ceo-brief' ? (
                    <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                  ) : (
                    <ClipboardCopy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedKey === 'ceo-brief' ? 'কপি হয়েছে' : 'কপি'}</span>
                </button>
                <button
                  type="button"
                  onClick={handlePrintCeoPdf}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-slate-200 bg-white hover:border-[#0F1E36] px-3 py-1.5 text-xs font-medium text-[#0F1E36] cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>প্রিন্ট / PDF</span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadCeoTxt}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md bg-[#0F1E36] hover:bg-[#193052] px-3 py-1.5 text-xs font-semibold text-[#F3E5C2] cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>টেক্সট ডাউনলোড (.txt)</span>
                </button>
              </div>
            </div>

            <p className="text-sm text-slate-700 leading-relaxed">{ceoOutput.executive_summary}</p>

            {ceoOutput.deliverable_text ? (
              <div className="whitespace-pre-wrap rounded-lg border border-slate-200 bg-[#F8FAFC] p-4 text-xs sm:text-sm leading-relaxed text-[#0F1E36]">
                {ceoOutput.deliverable_text}
              </div>
            ) : null}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {ceoOutput.action_items.length > 0 ? (
                <div className="rounded-lg border border-slate-200 bg-white p-4 space-y-2">
                  <p className="text-xs font-semibold text-[#0F1E36]">
                    CEO-এর অগ্রাধিকার করণীয়
                  </p>
                  <ol className="list-decimal pl-5 space-y-1 text-xs text-slate-700">
                    {ceoOutput.action_items.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ol>
                </div>
              ) : null}

              {ceoOutput.risks_or_compliance_flags.length > 0 ? (
                <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-4 space-y-2">
                  <p className="text-xs font-semibold text-amber-950 flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5 text-amber-700" />
                    <span>কমপ্লায়েন্স ও অপারেশনাল সতর্কতা</span>
                  </p>
                  <ul className="list-disc pl-5 space-y-1 text-xs text-amber-950">
                    {ceoOutput.risks_or_compliance_flags.map((flag, i) => (
                      <li key={i}>{flag}</li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-slate-300 bg-[#F8FAFC] p-6 text-center space-y-1.5">
            <Briefcase className="w-6 h-6 text-slate-400 mx-auto" />
            <p className="text-sm font-semibold text-[#0F1E36]">
              আজকের CEO Daily Executive Brief এখনো তৈরি করা হয়নি
            </p>
            <p className="text-xs text-slate-500">
              উপরের &ldquo;Generate Today&apos;s CEO Brief&rdquo; বাটনে ক্লিক করলেই লাইভ ডেটা থেকে সম্পূর্ণ বাংলা ব্রিফ তৈরি হবে।
            </p>
          </div>
        )}
      </section>

      {/* ==================================================================== */}
      {/* SECTION 2: FINANCE MANAGER & HR MANAGER OPERATIONAL INTELLIGENCE     */}
      {/* ==================================================================== */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Finance Manager Intelligence Card */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200">
              <div>
                <p className="font-mono text-[11px] font-semibold text-[#9A6D14]">
                  FINANCE MANAGER · CASH-FREE &amp; DUE INTELLIGENCE
                </p>
                <h4 className="mt-0.5 font-serif text-base font-semibold text-[#0F1E36]">
                  ফিন্যান্স রিকনসিলিয়েশন ও ক্যাশ-ফ্লো অ্যালার্ট
                </h4>
              </div>
              <FileSpreadsheet className="w-5 h-5 text-[#D49B2A] shrink-0" />
            </div>

            {executiveMetrics ? (
              <div className="grid grid-cols-3 gap-3 rounded-lg border border-slate-200 bg-[#F8FAFC] p-3 text-xs">
                <div>
                  <p className="text-[11px] text-slate-500">পেন্ডিং রিসিট</p>
                  <p className="mt-0.5 font-mono font-semibold text-[#0F1E36] tabular-nums">
                    {executiveMetrics.pendingReceiptsCount}টি
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500">বকেয়া ফাইল</p>
                  <p className="mt-0.5 font-mono font-semibold text-[#9A6D14] tabular-nums">
                    {executiveMetrics.dueFilesCount}টি
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-500">পার্টনার প্রদেয়</p>
                  <p className="mt-0.5 font-mono font-semibold text-[#0F1E36] tabular-nums">
                    ৳{Math.round(executiveMetrics.partnerPendingPayableBdt).toLocaleString('en-US')}
                  </p>
                </div>
              </div>
            ) : null}

            <form onSubmit={handleRunFinance} className="flex flex-col sm:flex-row gap-2">
              <input
                value={financeFocus}
                onChange={(e) => setFinanceFocus(e.target.value)}
                placeholder="যেমন: ইউরোপ বকেয়া ফাইল বা bKash রিকনসিলিয়েশন..."
                className="min-h-[38px] flex-1 rounded-lg border border-slate-300 bg-[#F8FAFC] px-3 text-xs text-[#0F1E36] focus:border-[#D49B2A] focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={!canRun || runningFinance}
                className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#0F1E36] hover:bg-[#193052] disabled:opacity-60 px-3.5 py-1.5 text-xs font-semibold text-[#F3E5C2] cursor-pointer"
              >
                {runningFinance ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                )}
                <span>{runningFinance ? 'বিশ্লেষণ চলছে...' : 'রিকনসিলিয়েশন রিপোর্ট'}</span>
              </button>
            </form>

            {resolvedFinanceTask && financeOutput ? (
              <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-4 space-y-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[#0F1E36]">{financeOutput.title}</span>
                  <span
                    className={`font-semibold ${
                      resolvedFinanceTask.approval_status === 'approved'
                        ? 'text-[#16A34A]'
                        : resolvedFinanceTask.approval_status === 'rejected'
                        ? 'text-[#DC2626]'
                        : 'text-[#9A6D14]'
                    }`}
                  >
                    {resolvedFinanceTask.approval_status === 'approved'
                      ? 'অনুমোদিত'
                      : resolvedFinanceTask.approval_status === 'rejected'
                      ? 'বাতিল'
                      : 'অ্যাপ্রুভাল পেন্ডিং'}
                  </span>
                </div>
                <p className="text-slate-700 leading-relaxed">{financeOutput.executive_summary}</p>
                {financeOutput.deliverable_text ? (
                  <div className="max-h-56 overflow-y-auto whitespace-pre-wrap rounded border border-slate-200 bg-white p-3 text-[#0F1E36] leading-relaxed">
                    {financeOutput.deliverable_text}
                  </div>
                ) : null}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopy('finance-intel', financeOutput.deliverable_text || financeOutput.executive_summary)
                    }
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-[#0F1E36] cursor-pointer"
                  >
                    {copiedKey === 'finance-intel' ? (
                      <Check className="w-3 h-3 text-[#16A34A]" />
                    ) : (
                      <ClipboardCopy className="w-3 h-3" />
                    )}
                    <span>{copiedKey === 'finance-intel' ? 'কপি হয়েছে' : 'রিপোর্ট কপি'}</span>
                  </button>
                  {canApprove &&
                  (resolvedFinanceTask.status === 'needs_approval' ||
                    resolvedFinanceTask.approval_status === 'pending') ? (
                    <button
                      type="button"
                      onClick={() => void onApproveTask(resolvedFinanceTask.id, 'approve_task')}
                      className="inline-flex min-h-[30px] items-center gap-1 rounded bg-[#16A34A] hover:bg-[#15803D] px-2.5 py-1 text-[11px] font-semibold text-white cursor-pointer"
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      <span>অনুমোদন দিন</span>
                    </button>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>

          <p className="text-[11px] text-[#9A6D14] pt-2 border-t border-slate-100">
            ফিন্যান্স রিপোর্ট সর্বদা <span className="font-mono">needs_approval</span> স্ট্যাটাসে সেভ হয় (শুধুমাত্র bKash ও Bank Transfer রিকনসিলিয়েশন)।
          </p>
        </section>

        {/* HR Manager Intelligence Card */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 flex flex-col justify-between space-y-4">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200">
              <div>
                <p className="font-mono text-[11px] font-semibold text-[#9A6D14]">
                  HR MANAGER · ATTENDANCE &amp; CALLING TEAM PERFORMANCE
                </p>
                <h4 className="mt-0.5 font-serif text-base font-semibold text-[#0F1E36]">
                  হাজিরা ও হিউম্যান কলিং টিম (১, ২, ৩) ইনসেন্টিভ নোট
                </h4>
              </div>
              <Users className="w-5 h-5 text-[#D49B2A] shrink-0" />
            </div>

            {executiveMetrics ? (
              <div className="grid grid-cols-3 gap-3 rounded-lg border border-slate-200 bg-[#F8FAFC] p-3 text-xs">
                {executiveMetrics.humanCallingStats.map((slot) => (
                  <div key={slot.agent}>
                    <p className="text-[11px] text-slate-500 truncate">
                      {slot.agent.replace('Human ', '')}
                    </p>
                    <p className="mt-0.5 font-mono font-semibold text-[#0F1E36] tabular-nums">
                      {slot.called}/{slot.total}{' '}
                      <span className="text-[11px] text-[#16A34A]">
                        ({slot.interestedOrHanded} হট)
                      </span>
                    </p>
                  </div>
                ))}
              </div>
            ) : null}

            <form onSubmit={handleRunHr} className="flex flex-col sm:flex-row gap-2">
              <input
                value={hrFocus}
                onChange={(e) => setHrFocus(e.target.value)}
                placeholder="যেমন: লেট অ্যাটেনডেন্স ও মাসিক ইনসেন্টিভ সুপারিশ..."
                className="min-h-[38px] flex-1 rounded-lg border border-slate-300 bg-[#F8FAFC] px-3 text-xs text-[#0F1E36] focus:border-[#D49B2A] focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={!canRun || runningHr}
                className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#0F1E36] hover:bg-[#193052] disabled:opacity-60 px-3.5 py-1.5 text-xs font-semibold text-[#F3E5C2] cursor-pointer"
              >
                {runningHr ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Users className="w-3.5 h-3.5" />
                )}
                <span>{runningHr ? 'HR রিপোর্ট চলছে...' : 'HR ও ইনসেন্টিভ নোট'}</span>
              </button>
            </form>

            {resolvedHrTask && hrOutput ? (
              <div className="rounded-lg border border-slate-200 bg-[#F8FAFC] p-4 space-y-2.5 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[#0F1E36]">{hrOutput.title}</span>
                  <span className="font-mono text-[11px] text-slate-500">
                    {resolvedHrTask.created_at.slice(0, 10)}
                  </span>
                </div>
                <p className="text-slate-700 leading-relaxed">{hrOutput.executive_summary}</p>
                {hrOutput.deliverable_text ? (
                  <div className="max-h-56 overflow-y-auto whitespace-pre-wrap rounded border border-slate-200 bg-white p-3 text-[#0F1E36] leading-relaxed">
                    {hrOutput.deliverable_text}
                  </div>
                ) : null}
                <button
                  type="button"
                  onClick={() =>
                    void handleCopy('hr-intel', hrOutput.deliverable_text || hrOutput.executive_summary)
                  }
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-[#0F1E36] cursor-pointer"
                >
                  {copiedKey === 'hr-intel' ? (
                    <Check className="w-3 h-3 text-[#16A34A]" />
                  ) : (
                    <ClipboardCopy className="w-3 h-3" />
                  )}
                  <span>{copiedKey === 'hr-intel' ? 'কপি হয়েছে' : 'HR নোট কপি'}</span>
                </button>
              </div>
            ) : null}
          </div>

          <p className="text-[11px] text-slate-500 pt-2 border-t border-slate-100">
            আজকের হাজিরা: উপস্থিত {executiveMetrics?.presentStaffCount ?? 0} · লেট{' '}
            {executiveMetrics?.lateStaffCount ?? 0} · চেক-ইন বাকি{' '}
            {executiveMetrics?.missingStaffNames.length ?? 0}
          </p>
        </section>
      </div>

      {/* ==================================================================== */}
      {/* SECTION 3: DEVELOPER AGENT -> QA / TESTER CHAINED AUDIT RUNNER       */}
      {/* ==================================================================== */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-slate-200">
          <div>
            <p className="font-mono text-[11px] font-semibold text-[#9A6D14]">
              TECH &amp; QA DEPARTMENT · CHAINED AUDIT RUNNER
            </p>
            <h3 className="mt-0.5 font-serif text-lg font-semibold text-[#0F1E36]">
              System Health, Bug Audit &amp; Feature Spec (Developer → QA চেইন)
            </h3>
            <p className="mt-1 text-xs text-slate-600">
              এক ক্লিকে Developer Agent (বাগ অডিট, এজ-কেস ও টেকনিক্যাল স্পেক) এবং QA / Tester Agent (রিগ্রেশন টেস্ট চেকলিস্ট) চেইন করে চালান।
            </p>
          </div>
          <Code2 className="w-5 h-5 text-[#D49B2A] shrink-0" />
        </div>

        <form onSubmit={handleRunDevQa} className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
          <div className="lg:col-span-4">
            <label className="mb-1 block text-xs font-semibold text-[#0F1E36]">
              অডিট স্কোপ নির্বাচন করুন
            </label>
            <select
              value={devQaScope}
              onChange={(e) => setDevQaScope(e.target.value as DevQaAuditScopeId)}
              className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-[#F8FAFC] px-3 text-xs text-[#0F1E36] focus:border-[#D49B2A] focus:bg-white focus:outline-none"
            >
              {devQaScopes.map((sc) => (
                <option key={sc.id} value={sc.id}>
                  {sc.labelBn}
                </option>
              ))}
            </select>
          </div>
          <div className="lg:col-span-5">
            <label className="mb-1 block text-xs font-semibold text-[#0F1E36]">
              নির্দিষ্ট ফিচার আইডিয়া, বাগ বা রুট ফোকাস (ঐচ্ছিক)
            </label>
            <input
              value={devQaFocus}
              onChange={(e) => setDevQaFocus(e.target.value)}
              placeholder="যেমন: WhatsApp অটোমেটেড স্ট্যাটাস আপডেট বা /track মোবাইল ভিউ..."
              className="min-h-[40px] w-full rounded-lg border border-slate-300 bg-[#F8FAFC] px-3 text-xs text-[#0F1E36] focus:border-[#D49B2A] focus:bg-white focus:outline-none"
            />
          </div>
          <div className="lg:col-span-3">
            <button
              type="submit"
              disabled={!canRun || runningDevQa}
              className="w-full inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg bg-[#D49B2A] hover:bg-[#BC8720] disabled:opacity-60 px-4 py-2 text-xs font-semibold text-[#091324] cursor-pointer"
            >
              {runningDevQa ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Wrench className="w-3.5 h-3.5" />
              )}
              <span>{runningDevQa ? 'Dev → QA চেইন চলছে...' : 'Dev + QA চেইন রান করুন'}</span>
            </button>
          </div>
        </form>

        {resolvedDevQaTask && devQaOutput ? (
          <div className="space-y-4 pt-2 border-t border-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-1 rounded-lg bg-[#F8FAFC] p-1 border border-slate-200">
                <button
                  type="button"
                  onClick={() => setDevQaOutputTab('developer')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                    devQaOutputTab === 'developer'
                      ? 'bg-[#0F1E36] text-[#F3E5C2]'
                      : 'text-slate-600 hover:text-[#0F1E36]'
                  }`}
                >
                  ১) Developer স্পেক ও বাগ অডিট
                </button>
                <button
                  type="button"
                  onClick={() => setDevQaOutputTab('qa')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                    devQaOutputTab === 'qa'
                      ? 'bg-[#0F1E36] text-[#F3E5C2]'
                      : 'text-slate-600 hover:text-[#0F1E36]'
                  }`}
                >
                  ২) QA / Tester চেকলিস্ট
                </button>
              </div>
              <button
                type="button"
                onClick={() =>
                  void handleCopy('dev-qa-chain', devQaOutput.deliverable_text || devQaOutput.executive_summary)
                }
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-md border border-slate-200 bg-white hover:border-[#0F1E36] px-3 py-1.5 text-xs font-medium text-[#0F1E36] cursor-pointer"
              >
                {copiedKey === 'dev-qa-chain' ? (
                  <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                ) : (
                  <ClipboardCopy className="w-3.5 h-3.5" />
                )}
                <span>{copiedKey === 'dev-qa-chain' ? 'সম্পূর্ণ রিপোর্ট কপি হয়েছে' : 'সম্পূর্ণ রিপোর্ট কপি'}</span>
              </button>
            </div>

            {(() => {
              const bundle = devQaOutput.dev_qa_bundle;
              const activeSection =
                bundle && devQaOutputTab === 'qa'
                  ? bundle.qa_output
                  : bundle && devQaOutputTab === 'developer'
                  ? bundle.developer_output
                  : devQaOutput;

              return (
                <div className="space-y-3">
                  <p className="text-sm font-semibold text-[#0F1E36]">{activeSection.title}</p>
                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                    {activeSection.executive_summary}
                  </p>
                  {activeSection.deliverable_text ? (
                    <div className="whitespace-pre-wrap rounded-lg border border-slate-200 bg-[#F8FAFC] p-4 text-xs sm:text-sm leading-relaxed text-[#0F1E36]">
                      {activeSection.deliverable_text}
                    </div>
                  ) : null}
                  {activeSection.action_items.length > 0 ? (
                    <ol className="list-decimal pl-5 space-y-1 text-xs text-slate-700">
                      {activeSection.action_items.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ol>
                  ) : null}
                </div>
              );
            })()}
          </div>
        ) : null}
      </section>
    </div>
  );
}
