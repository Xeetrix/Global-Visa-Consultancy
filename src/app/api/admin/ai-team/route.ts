import { NextResponse } from 'next/server';
import { extractBearerSession } from '@/lib/auth';
import {
  deleteAiKnowledgeRecord,
  deleteAiTaskRecord,
  deleteCallingQueueRecord,
  getAdminBundle,
  getAiTeamWorkspaceData,
  getAllEmployeesForAuth,
  recordAuditLog,
  updateAiTaskApproval,
  upsertAiKnowledgeRecord,
  upsertAiTaskRecord,
  upsertCallingQueueRecord,
} from '@/lib/dataStore';
import { hasPermission, resolvePermissionsForEmployee } from '@/lib/permissions';
import { sanitizeUserFacingError } from '@/lib/security';
import { isGeminiConfigured, resolveGeminiModel, runGeminiStructuredAgent } from '@/lib/ai-team/geminiClient';
import {
  AI_AGENT_REGISTRY,
  AI_DEPARTMENTS,
  buildAgentSystemInstruction,
  getAgentById,
  resolveApprovalPolicy,
  selectRelevantKnowledgeEntries,
} from '@/lib/ai-team/registry';
import type {
  AiKnowledgeCategory,
  CallingQueueStatus,
  PermissionKey,
} from '@/lib/types';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

async function authenticateAdmin(request: Request): Promise<
  | {
      ok: true;
      session: { email: string; name: string; role: string };
      permissions: PermissionKey[];
    }
  | { ok: false; response: NextResponse }
> {
  const session = extractBearerSession(request);
  if (!session) {
    return {
      ok: false,
      response: NextResponse.json({ ok: false, error: 'Unauthorized' }, { status: 401 }),
    };
  }

  const employees = await getAllEmployeesForAuth();
  const matchedEmp = employees.find(
    (e) => e.email.toLowerCase() === session.email.toLowerCase()
  );

  if (matchedEmp && matchedEmp.status === 'Inactive') {
    return {
      ok: false,
      response: NextResponse.json({ ok: false, error: 'Account deactivated.' }, { status: 403 }),
    };
  }

  const permissions =
    session.role === 'Super Admin'
      ? resolvePermissionsForEmployee({ role: 'Super Admin' })
      : matchedEmp
      ? resolvePermissionsForEmployee(matchedEmp)
      : session.permissions;

  return {
    ok: true,
    session: { email: session.email, name: session.fullName || session.email, role: session.role },
    permissions,
  };
}

function serializeAgentsForClient() {
  return AI_AGENT_REGISTRY.map((agent) => ({
    id: agent.id,
    nameEn: agent.nameEn,
    nameBn: agent.nameBn,
    titleEn: agent.titleEn,
    titleBn: agent.titleBn,
    department: agent.department,
    reportsTo: agent.reportsTo,
    defaultModel: agent.defaultModel,
    requiresApproval: agent.requiresApproval,
    approvalReasonBn: agent.approvalReasonBn || '',
    subRoles: agent.subRoles || [],
    humanDirectReports: agent.humanDirectReports || [],
    responsibilitiesBn: agent.responsibilitiesBn,
    quickPrompts: agent.quickPrompts,
  }));
}

export async function GET(request: Request) {
  const auth = await authenticateAdmin(request);
  if (!auth.ok) return auth.response;

  const canView = hasPermission(auth.permissions, [
    'ai_team.view',
    'ai_team.run_tasks',
    'ai_team.approve_tasks',
    'ai_team.calling_queue',
    'ai_team.manage_kb',
  ]);
  if (!canView) {
    return NextResponse.json(
      { ok: false, error: 'Permission denied: AI Team HQ access required.' },
      { status: 403 }
    );
  }

  try {
    const workspace = await getAiTeamWorkspaceData();
    const pendingApprovals = workspace.aiTasks.filter(
      (t) => t.status === 'needs_approval' || t.approval_status === 'pending'
    ).length;
    const callingPending = workspace.callingQueue.filter(
      (c) => c.call_status === 'pending' || c.call_status === 'follow_up'
    ).length;
    const activeKbCount = workspace.aiKnowledgeBase.filter((k) => k.is_active).length;

    return NextResponse.json(
      {
        ok: true,
        data: {
          geminiConfigured: isGeminiConfigured(),
          connected: workspace.connected,
          departments: AI_DEPARTMENTS,
          agents: serializeAgentsForClient(),
          aiTasks: workspace.aiTasks,
          callingQueue: workspace.callingQueue,
          aiKnowledgeBase: workspace.aiKnowledgeBase,
          summary: {
            totalAgents: AI_AGENT_REGISTRY.length,
            totalTasks: workspace.aiTasks.length,
            pendingApprovals,
            callingPending,
            activeKbCount,
          },
        },
      },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  } catch (err) {
    console.error('[AI Team GET error]', err);
    return NextResponse.json(
      { ok: false, error: sanitizeUserFacingError(err, 'Failed to load AI Team HQ workspace.') },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const auth = await authenticateAdmin(request);
  if (!auth.ok) return auth.response;

  let body: { action?: string; payload?: Record<string, unknown> };
  try {
    body = (await request.json()) as { action?: string; payload?: Record<string, unknown> };
  } catch {
    return NextResponse.json({ ok: false, error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const action = String(body.action || '').trim();
  const payload = body.payload || {};

  try {
    // 1. RUN ANY AI AGENT TASK VIA GEMINI
    if (action === 'run_agent') {
      if (!hasPermission(auth.permissions, 'ai_team.run_tasks')) {
        return NextResponse.json(
          { ok: false, error: 'Permission denied: ai_team.run_tasks required.' },
          { status: 403 }
        );
      }

      const agentId = String(payload.agentId || '').trim();
      const promptText = String(payload.prompt || '').trim();
      const country = String(payload.country || '').trim();
      const visaType = String(payload.visaType || '').trim();
      const subRoleId = String(payload.subRoleId || '').trim();
      const includeLiveSnapshot = payload.includeLiveSnapshot !== false;

      const agent = getAgentById(agentId);
      if (!agent) {
        return NextResponse.json({ ok: false, error: 'Invalid AI agent selected.' }, { status: 400 });
      }
      if (!promptText || promptText.length < 4) {
        return NextResponse.json(
          { ok: false, error: 'টাস্কের নির্দেশনা (Prompt) কমপক্ষে ৪ অক্ষরের হতে হবে।' },
          { status: 400 }
        );
      }

      const selectedModel = resolveGeminiModel(
        typeof payload.modelOverride === 'string' ? payload.modelOverride : undefined,
        agent.defaultModel
      );

      const workspace = await getAiTeamWorkspaceData();
      const matchedKb = selectRelevantKnowledgeEntries(workspace.aiKnowledgeBase, {
        country,
        visaType,
        department: agent.department,
      });

      const systemInstruction = buildAgentSystemInstruction(agent, {
        subRoleId: subRoleId || undefined,
        knowledgeEntries: matchedKb,
      });

      const contextLines: string[] = [];
      if (country) contextLines.push(`লক্ষ্য দেশ / অঞ্চল: ${country}`);
      if (visaType) contextLines.push(`ভিসার ধরন: ${visaType}`);

      if (includeLiveSnapshot) {
        try {
          const bundle = await getAdminBundle();
          const verifiedPaymentsTotal = bundle.payments
            .filter((p) => p.status === 'Verified')
            .reduce((sum, p) => sum + Number(p.amount_bdt || 0), 0);
          const pendingCalls = workspace.callingQueue.filter((c) => c.call_status === 'pending').length;
          const activeCountries = bundle.countries
            .filter((c) => c.status === 'Active')
            .map((c) => c.name_en)
            .slice(0, 12)
            .join(', ');

          contextLines.push(
            `Wasia World লাইভ অপারেশন স্ন্যাপশট (রেফারেন্স ডেটা): সক্রিয় দেশ (${bundle.countries.filter((c) => c.status === 'Active').length}টি: ${activeCountries || 'নির্ধারিত নয়'}), মোট CRM লিড: ${bundle.leads.length}, সক্রিয় ফাইল: ${bundle.students.length}, ভেরিফায়েড পেমেন্ট মোট: ৳${verifiedPaymentsTotal.toLocaleString('en-US')}, পেন্ডিং কলিং কিউ: ${pendingCalls}, মোট স্টাফ: ${bundle.employees.length}।`
          );
        } catch {
          // Proceed cleanly without live snapshot if unavailable
        }
      }

      const fullPrompt = [
        contextLines.length > 0 ? `প্রাসঙ্গিক কনটেক্সট:\n${contextLines.join('\n')}` : '',
        `অ্যাডমিনের নির্দেশনা:\n${promptText}`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const inputSummary = [
        subRoleId ? `[${subRoleId}]` : '',
        country ? `${country}` : '',
        visaType ? `${visaType}` : '',
        promptText.slice(0, 220),
      ]
        .filter(Boolean)
        .join(' · ');

      try {
        const result = await runGeminiStructuredAgent({
          model: selectedModel,
          systemInstruction,
          userPrompt: fullPrompt,
        });

        const policy = resolveApprovalPolicy(agent);
        const savedTask = await upsertAiTaskRecord({
          assigned_agent: agent.id,
          department: agent.department,
          triggered_by: `${auth.session.name} (${auth.session.email})`,
          input_summary: inputSummary,
          output_json: result.rawJson,
          status: policy.status,
          approval_status: policy.approvalStatus,
          tokens_or_cost_note: result.tokensOrCostNote,
        });

        await recordAuditLog({
          actor_email: auth.session.email,
          actor_name: auth.session.name,
          action: 'ai_team.run_agent',
          target: savedTask.id,
          summary: `Ran ${agent.nameEn} (${result.model}) -> ${savedTask.status}`,
        });

        return NextResponse.json({
          ok: true,
          task: savedTask,
          parsedOutput: result.output,
          usedKnowledgeCount: matchedKb.length,
        });
      } catch (geminiErr) {
        const errMessage =
          geminiErr instanceof Error ? geminiErr.message : 'Gemini API call failed.';
        const failedTask = await upsertAiTaskRecord({
          assigned_agent: agent.id,
          department: agent.department,
          triggered_by: `${auth.session.name} (${auth.session.email})`,
          input_summary: inputSummary,
          output_json: JSON.stringify({ error: errMessage }),
          status: 'failed',
          approval_status: 'auto',
          tokens_or_cost_note: `${selectedModel} | failed`,
        });

        return NextResponse.json(
          {
            ok: false,
            error: errMessage,
            task: failedTask,
          },
          { status: isGeminiConfigured() ? 502 : 503 }
        );
      }
    }

    // 2. APPROVE OR REJECT AN AI TASK
    if (action === 'approve_task' || action === 'reject_task') {
      if (!hasPermission(auth.permissions, 'ai_team.approve_tasks')) {
        return NextResponse.json(
          { ok: false, error: 'Permission denied: ai_team.approve_tasks required.' },
          { status: 403 }
        );
      }
      const taskId = String(payload.taskId || '').trim();
      if (!taskId) {
        return NextResponse.json({ ok: false, error: 'Task ID is required.' }, { status: 400 });
      }
      const decision = action === 'approve_task' ? 'approved' : 'rejected';
      const updated = await updateAiTaskApproval(taskId, decision);
      if (!updated) {
        return NextResponse.json({ ok: false, error: 'AI task not found.' }, { status: 404 });
      }
      await recordAuditLog({
        actor_email: auth.session.email,
        actor_name: auth.session.name,
        action: `ai_team.${action}`,
        target: taskId,
        summary: `Marked AI task ${taskId} (${updated.assigned_agent}) as ${decision}.`,
      });
      return NextResponse.json({ ok: true, task: updated });
    }

    // 3. DELETE AI TASK
    if (action === 'delete_task') {
      if (!hasPermission(auth.permissions, 'ai_team.approve_tasks')) {
        return NextResponse.json(
          { ok: false, error: 'Permission denied: ai_team.approve_tasks required.' },
          { status: 403 }
        );
      }
      const taskId = String(payload.taskId || '').trim();
      if (!taskId) {
        return NextResponse.json({ ok: false, error: 'Task ID is required.' }, { status: 400 });
      }
      await deleteAiTaskRecord(taskId);
      return NextResponse.json({ ok: true, deleted: true });
    }

    // 4. CALLING QUEUE CRUD
    if (action === 'upsert_calling_item') {
      if (!hasPermission(auth.permissions, 'ai_team.calling_queue')) {
        return NextResponse.json(
          { ok: false, error: 'Permission denied: ai_team.calling_queue required.' },
          { status: 403 }
        );
      }
      const clientName = String(payload.client_name || '').trim();
      const phone = String(payload.phone || '').trim();
      if (!clientName || !phone) {
        return NextResponse.json(
          { ok: false, error: 'ক্লায়েন্টের নাম ও ফোন নম্বর আবশ্যক।' },
          { status: 400 }
        );
      }
      const saved = await upsertCallingQueueRecord({
        id: typeof payload.id === 'string' ? payload.id : undefined,
        date: typeof payload.date === 'string' ? payload.date : undefined,
        lead_id: typeof payload.lead_id === 'string' ? payload.lead_id : '',
        client_name: clientName,
        phone,
        visa_type: typeof payload.visa_type === 'string' ? payload.visa_type : 'Work Visa',
        country: typeof payload.country === 'string' ? payload.country : '',
        assigned_human_agent:
          typeof payload.assigned_human_agent === 'string'
            ? payload.assigned_human_agent
            : 'Human Calling Agent 1',
        ai_call_script: typeof payload.ai_call_script === 'string' ? payload.ai_call_script : '',
        call_status: (typeof payload.call_status === 'string'
          ? payload.call_status
          : 'pending') as CallingQueueStatus,
        call_notes: typeof payload.call_notes === 'string' ? payload.call_notes : '',
      });
      await recordAuditLog({
        actor_email: auth.session.email,
        actor_name: auth.session.name,
        action: 'ai_team.upsert_calling_item',
        target: saved.id,
        summary: `Updated CallingQueue for ${saved.client_name} (${saved.assigned_human_agent} · ${saved.call_status}).`,
      });
      return NextResponse.json({ ok: true, item: saved });
    }

    if (action === 'delete_calling_item') {
      if (!hasPermission(auth.permissions, 'ai_team.calling_queue')) {
        return NextResponse.json(
          { ok: false, error: 'Permission denied: ai_team.calling_queue required.' },
          { status: 403 }
        );
      }
      const id = String(payload.id || '').trim();
      if (!id) {
        return NextResponse.json({ ok: false, error: 'Queue item ID is required.' }, { status: 400 });
      }
      await deleteCallingQueueRecord(id);
      return NextResponse.json({ ok: true, deleted: true });
    }

    // 5. GENERATE AI CALL SCRIPT FOR A SPECIFIC CALLING QUEUE ITEM
    if (action === 'generate_call_script') {
      if (
        !hasPermission(auth.permissions, 'ai_team.calling_queue') ||
        !hasPermission(auth.permissions, 'ai_team.run_tasks')
      ) {
        return NextResponse.json(
          {
            ok: false,
            error: 'Permission denied: ai_team.calling_queue and ai_team.run_tasks required.',
          },
          { status: 403 }
        );
      }
      const itemId = String(payload.id || '').trim();
      const workspace = await getAiTeamWorkspaceData();
      const target = workspace.callingQueue.find((c) => c.id === itemId);
      if (!target) {
        return NextResponse.json(
          { ok: false, error: 'Calling queue item not found.' },
          { status: 404 }
        );
      }
      const leadAgent = getAgentById('calling_team_lead')!;
      const matchedKb = selectRelevantKnowledgeEntries(workspace.aiKnowledgeBase, {
        country: target.country,
        visaType: target.visa_type,
        department: 'sales_marketing',
      });
      const systemInstruction = buildAgentSystemInstruction(leadAgent, {
        knowledgeEntries: matchedKb,
      });
      const userPrompt = `ক্লায়েন্টের নাম: ${target.client_name}
দেশ: ${target.country || 'উল্লেখ নেই'}
ভিসার ধরন: ${target.visa_type || 'উল্লেখ নেই'}
অ্যাসাইনকৃত হিউম্যান কলিং এজেন্ট: ${target.assigned_human_agent}
আগের নোট: ${target.call_notes || 'নেই'}

এই ক্লায়েন্টকে ফোন করার জন্য একটি আন্তরিক, স্বচ্ছ ও সংক্ষিপ্ত বাংলা কলিং স্ক্রিপ্ট তৈরি করো (শুভেচ্ছা, ৩টি যাচাই প্রশ্ন, সম্ভাব্য আপত্তির উত্তর ও অফিস ভিজিট/কাউন্সেলিং বুকিং ক্লোজিং সহ)।`;

      const result = await runGeminiStructuredAgent({
        model: 'gemini-2.5-flash',
        systemInstruction,
        userPrompt,
      });

      const updatedQueueItem = await upsertCallingQueueRecord({
        ...target,
        ai_call_script: result.output.deliverable_text || result.output.executive_summary,
      });

      const savedTask = await upsertAiTaskRecord({
        assigned_agent: leadAgent.id,
        department: leadAgent.department,
        triggered_by: `${auth.session.name} (${auth.session.email})`,
        input_summary: `কল স্ক্রিপ্ট: ${target.client_name} (${target.country} · ${target.visa_type})`,
        output_json: result.rawJson,
        status: 'completed',
        approval_status: 'auto',
        tokens_or_cost_note: result.tokensOrCostNote,
      });

      return NextResponse.json({
        ok: true,
        item: updatedQueueItem,
        task: savedTask,
      });
    }

    // 6. AI KNOWLEDGE BASE CRUD
    if (action === 'upsert_kb') {
      if (!hasPermission(auth.permissions, 'ai_team.manage_kb')) {
        return NextResponse.json(
          { ok: false, error: 'Permission denied: ai_team.manage_kb required.' },
          { status: 403 }
        );
      }
      const title = String(payload.title || '').trim();
      const content = String(payload.content || '').trim();
      if (!title || !content) {
        return NextResponse.json(
          { ok: false, error: 'শিরোনাম ও বিস্তারিত নীতিমালা/তথ্য আবশ্যক।' },
          { status: 400 }
        );
      }
      const saved = await upsertAiKnowledgeRecord({
        id: typeof payload.id === 'string' ? payload.id : undefined,
        category: (typeof payload.category === 'string'
          ? payload.category
          : 'visa_rule') as AiKnowledgeCategory,
        country_or_region:
          typeof payload.country_or_region === 'string' ? payload.country_or_region : 'Global',
        visa_type: typeof payload.visa_type === 'string' ? payload.visa_type : 'All',
        title,
        content,
        last_verified_at:
          typeof payload.last_verified_at === 'string' && payload.last_verified_at.trim()
            ? payload.last_verified_at.trim()
            : new Date().toISOString().slice(0, 10),
        is_active: payload.is_active !== false,
      });

      await recordAuditLog({
        actor_email: auth.session.email,
        actor_name: auth.session.name,
        action: 'ai_team.upsert_kb',
        target: saved.id,
        summary: `Saved AI Knowledge Base entry "${saved.title}" (${saved.category}).`,
      });
      return NextResponse.json({ ok: true, entry: saved });
    }

    if (action === 'delete_kb') {
      if (!hasPermission(auth.permissions, 'ai_team.manage_kb')) {
        return NextResponse.json(
          { ok: false, error: 'Permission denied: ai_team.manage_kb required.' },
          { status: 403 }
        );
      }
      const id = String(payload.id || '').trim();
      if (!id) {
        return NextResponse.json({ ok: false, error: 'Knowledge entry ID is required.' }, { status: 400 });
      }
      await deleteAiKnowledgeRecord(id);
      return NextResponse.json({ ok: true, deleted: true });
    }

    return NextResponse.json({ ok: false, error: `Unknown AI Team action: ${action}` }, { status: 400 });
  } catch (err) {
    console.error('[AI Team POST error]', action, err);
    return NextResponse.json(
      { ok: false, error: sanitizeUserFacingError(err, 'AI Team action failed.') },
      { status: 500 }
    );
  }
}
