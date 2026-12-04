import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AI_AGENT_REGISTRY,
  AI_DEPARTMENTS,
  buildAgentSystemInstruction,
  getAgentById,
  getDirectReports,
  resolveApprovalPolicy,
  selectRelevantKnowledgeEntries,
} from './registry';
import type { AiKnowledgeEntry } from '../types';

test('AI Team Registry includes every required organogram role with valid reporting lines', () => {
  const requiredIds = [
    'general_manager',
    'sales_marketing_manager',
    'social_media_manager',
    'researcher',
    'content_planner',
    'writer',
    'designer',
    'video_editor_main',
    'social_moderator',
    'calling_team_lead',
    'finance_manager',
    'hr_manager',
    'developer_agent',
    'qa_tester_agent',
    'devops_security_agent',
    'automation_architect_agent',
    'documentation_visa_manager',
    'visa_counselor',
    'country_experts',
    'legal_compliance_agent',
    'main_receptionist',
    'sales_closer',
    'visa_file_tracker',
  ];

  for (const id of requiredIds) {
    assert.ok(getAgentById(id), `Expected agent "${id}" to exist in registry`);
  }

  // Every agent's reportsTo must either be null (general_manager) or point to a real agent
  for (const agent of AI_AGENT_REGISTRY) {
    if (agent.reportsTo !== null) {
      assert.ok(
        getAgentById(agent.reportsTo),
        `Agent "${agent.id}" reports to unknown parent "${agent.reportsTo}"`
      );
      assert.notEqual(agent.reportsTo, agent.id, `Agent "${agent.id}" cannot report to itself`);
    }
  }

  assert.equal(getDirectReports(null).length, 1);
  assert.equal(getDirectReports(null)[0]?.id, 'general_manager');
  assert.equal(AI_DEPARTMENTS.length, 7);
});

test('Specialized sub-roles and human direct reports match Wasia World hybrid organogram', () => {
  const videoEditor = getAgentById('video_editor_main');
  assert.deepEqual(
    videoEditor?.subRoles?.map((r) => r.id),
    ['reels_editor', 'long_video_editor', 'subtitle_editor']
  );

  const countryExperts = getAgentById('country_experts');
  assert.deepEqual(
    countryExperts?.subRoles?.map((r) => r.id),
    ['europe_expert', 'gulf_expert', 'canada_expert', 'uk_expert', 'usa_expert', 'asia_expert']
  );

  const callingLead = getAgentById('calling_team_lead');
  assert.deepEqual(callingLead?.humanDirectReports, [
    'Human Calling Agent 1',
    'Human Calling Agent 2',
    'Human Calling Agent 3',
  ]);
});

test('Human-in-the-Loop approval policy enforces needs_approval on Finance, Compliance & Public Content', () => {
  const mustRequireApproval = [
    'finance_manager',
    'legal_compliance_agent',
    'devops_security_agent',
    'social_media_manager',
    'content_planner',
    'writer',
    'designer',
    'video_editor_main',
    'social_moderator',
  ];

  for (const id of mustRequireApproval) {
    const agent = getAgentById(id)!;
    const policy = resolveApprovalPolicy(agent);
    assert.equal(policy.status, 'needs_approval', `${id} must require approval`);
    assert.equal(policy.approvalStatus, 'pending', `${id} must start with pending approval`);
  }

  const gmPolicy = resolveApprovalPolicy(getAgentById('general_manager')!);
  assert.equal(gmPolicy.status, 'completed');
  assert.equal(gmPolicy.approvalStatus, 'auto');
});

test('Knowledge Base selector prioritizes active matching country/visa rules and injects Bengali instructions', () => {
  const entries: AiKnowledgeEntry[] = [
    {
      id: 'kb-1',
      category: 'visa_rule',
      country_or_region: 'Germany',
      visa_type: 'Work Visa',
      title: 'Germany Opportunity Card & Work Permit',
      content: 'Valid contract & recognized qualification needed.',
      last_verified_at: '2026-12-01',
      is_active: true,
    },
    {
      id: 'kb-2',
      category: 'compliance_policy',
      country_or_region: 'Global',
      visa_type: 'All',
      title: 'Zero Fake Document Policy',
      content: 'Reject altered bank statements immediately.',
      last_verified_at: '2026-12-01',
      is_active: false,
    },
  ];

  const matched = selectRelevantKnowledgeEntries(entries, {
    country: 'Germany',
    visaType: 'Work Visa',
    department: 'documentation_visa',
  });
  assert.equal(matched.length, 1);
  assert.equal(matched[0]?.id, 'kb-1');

  const instruction = buildAgentSystemInstruction(getAgentById('country_experts')!, {
    subRoleId: 'europe_expert',
    knowledgeEntries: matched,
  });
  assert.match(instruction, /ইউরোপ এক্সপার্ট/);
  assert.match(instruction, /Germany Opportunity Card/);
  assert.match(instruction, /বাংলায়/);
});

test('Gemini model resolver defaults to gemini-4-hydrogen, honors env overrides, and rejects deprecated models', async () => {
  const {
    DEFAULT_GEMINI_MODEL,
    formatGeminiErrorBn,
    getConfiguredGeminiModels,
    resolveGeminiModel,
  } = await import('./geminiClient');

  assert.equal(DEFAULT_GEMINI_MODEL, 'gemini-4-hydrogen');
  assert.deepEqual(getConfiguredGeminiModels({}), {
    fastModel: 'gemini-4-hydrogen',
    proModel: 'gemini-4-hydrogen',
    defaultModel: 'gemini-4-hydrogen',
  });

  // Honors custom active overrides
  const custom = resolveGeminiModel('pro', 'fast', {
    GEMINI_MODEL_FAST: 'gemini-3.1-flash-lite',
    GEMINI_MODEL_PRO: 'gemini-4-neon',
  });
  assert.equal(custom.modelId, 'gemini-4-neon');

  // Automatically neutralizes deprecated 2.5/2.0/1.5 IDs to prevent 404 NOT_FOUND
  const safeFromDeprecated = resolveGeminiModel('gemini-2.5-pro', 'pro', {
    GEMINI_MODEL_PRO: 'gemini-2.5-pro',
  });
  assert.equal(safeFromDeprecated.modelId, 'gemini-4-hydrogen');

  // Translates raw 404 / 429 JSON payloads into clean Bengali errors
  const bn404 = formatGeminiErrorBn(
    new Error('{"error":{"code":404,"message":"models/gemini-2.5-pro is not found","status":"NOT_FOUND"}}'),
    'gemini-4-hydrogen'
  );
  assert.match(bn404, /404/);
  assert.equal(bn404.includes('{"error"'), false);

  const bn429 = formatGeminiErrorBn(new Error('429 RESOURCE_EXHAUSTED quota exceeded'));
  assert.match(bn429, /কোটা|সীমা/);
});

