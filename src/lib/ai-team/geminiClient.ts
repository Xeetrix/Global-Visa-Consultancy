import { GoogleGenAI, Type } from '@google/genai';
import type { AiStructuredAgentOutput, GeminiModelTier } from './registry';

export const DEFAULT_GEMINI_MODEL = 'gemini-4-hydrogen';

const DEPRECATED_MODEL_PATTERNS = [
  /^gemini-1\.5-/i,
  /^gemini-2\.0-/i,
  /^gemini-2\.5-/i,
  /^gemini-pro$/i,
];

const STRUCTURED_AGENT_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description: 'প্রতিবেদন বা টাস্ক আউটপুটের সংক্ষিপ্ত ও স্পষ্ট বাংলা শিরোনাম।',
    },
    executive_summary: {
      type: Type.STRING,
      description: 'মূল সিদ্ধান্ত, বিশ্লেষণ বা ফলাফলের ২-৪ বাক্যের বাংলা সারসংক্ষেপ।',
    },
    action_items: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: 'ধাপে ধাপে বাস্তবায়নযোগ্য বাংলা করণীয় তালিকা (৩-৭টি সুনির্দিষ্ট ধাপ)।',
    },
    risks_or_compliance_flags: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        'ভিসা নীতিমালা, আইনি ঝুঁকি, নকল ডকুমেন্ট সতর্কতা বা অপারেশনাল ঝুঁকির তালিকা (না থাকলে খালি অ্যারে)।',
    },
    deliverable_text: {
      type: Type.STRING,
      description:
        'সম্পূর্ণ ব্যবহারযোগ্য মূল আউটপুট—যেমন কলিং স্ক্রিপ্ট, সোশ্যাল পোস্ট/অ্যাড কপি, সিইও ডেইলি রিপোর্ট, চেকলিস্ট বা কমপ্লায়েন্স অডিট নোট (বাংলায়)।',
    },
    recommended_next_agent: {
      type: Type.STRING,
      description:
        'পরবর্তী ধাপে Wasia World টিমের কোন এজেন্ট বা হিউম্যান রোলের কাজ করা উচিত তার নাম ও সংক্ষিপ্ত কারণ।',
    },
    confidence_note: {
      type: Type.STRING,
      description:
        'কোন বিষয়গুলো অফিসিয়াল অ্যাম্বাসি বা অ্যাডমিন ভেরিফিকেশন সাপেক্ষ তা উল্লেখ করে সংক্ষিপ্ত নোট।',
    },
  },
  required: [
    'title',
    'executive_summary',
    'action_items',
    'risks_or_compliance_flags',
    'deliverable_text',
    'recommended_next_agent',
    'confidence_note',
  ],
};

function sanitizeModelId(candidate: string | undefined): string {
  const cleaned = (candidate || '').trim();
  if (!cleaned) return DEFAULT_GEMINI_MODEL;
  if (DEPRECATED_MODEL_PATTERNS.some((pattern) => pattern.test(cleaned))) {
    return DEFAULT_GEMINI_MODEL;
  }
  return cleaned;
}

export function isGeminiConfigured(
  env: Record<string, string | undefined> = process.env
): boolean {
  return Boolean(env.GEMINI_API_KEY?.trim());
}

export function getConfiguredGeminiModels(
  env: Record<string, string | undefined> = process.env
): {
  fastModel: string;
  proModel: string;
  defaultModel: string;
} {
  return {
    fastModel: sanitizeModelId(env.GEMINI_MODEL_FAST),
    proModel: sanitizeModelId(env.GEMINI_MODEL_PRO),
    defaultModel: DEFAULT_GEMINI_MODEL,
  };
}

/**
 * Resolves a semantic tier ('fast' | 'pro') or explicit model ID using
 * server environment overrides (GEMINI_MODEL_FAST, GEMINI_MODEL_PRO),
 * always falling back to active model `gemini-4-hydrogen` and stripping deprecated IDs.
 */
export function resolveGeminiModel(
  requested?: string,
  fallbackTier: GeminiModelTier = 'fast',
  env: Record<string, string | undefined> = process.env
): { tier: GeminiModelTier; modelId: string } {
  const configured = getConfiguredGeminiModels(env);
  const raw = (requested || '').trim();

  if (raw === 'pro') {
    return { tier: 'pro', modelId: configured.proModel };
  }
  if (raw === 'fast') {
    return { tier: 'fast', modelId: configured.fastModel };
  }
  if (raw && !DEPRECATED_MODEL_PATTERNS.some((p) => p.test(raw))) {
    return { tier: fallbackTier, modelId: raw };
  }

  return fallbackTier === 'pro'
    ? { tier: 'pro', modelId: configured.proModel }
    : { tier: 'fast', modelId: configured.fastModel };
}

/**
 * Translates raw Gemini SDK / HTTP / JSON errors into clean, human-readable Bengali messages.
 * Never returns raw JSON payloads to the admin UI.
 */
export function formatGeminiErrorBn(err: unknown, modelId?: string): string {
  const raw = err instanceof Error ? err.message : String(err || '');
  const trimmed = raw.trim();

  // Preserve already-clean Bengali domain errors we explicitly created
  if (/[\u0980-\u09FF]/.test(trimmed) && !trimmed.startsWith('{') && !trimmed.includes('"error"')) {
    return trimmed;
  }

  const lower = trimmed.toLowerCase();
  const activeModelLabel = modelId || DEFAULT_GEMINI_MODEL;

  if (
    lower.includes('404') ||
    lower.includes('not_found') ||
    lower.includes('not found') ||
    lower.includes('is not found for api version')
  ) {
    return `AI মডেল (${activeModelLabel}) বর্তমানে পাওয়া যায়নি (404)। সার্ভারে GEMINI_MODEL_FAST / GEMINI_MODEL_PRO সচল মডেল (যেমন: ${DEFAULT_GEMINI_MODEL}) দিয়ে সেট আছে কি না যাচাই করুন।`;
  }

  if (
    lower.includes('403') ||
    lower.includes('401') ||
    lower.includes('permission_denied') ||
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('unauthorized')
  ) {
    return 'সার্ভারের GEMINI_API_KEY সঠিক নয় বা এই মডেলের জন্য অনুমোদিত নয়। Settings → Secrets প্যানেলে API কী যাচাই করুন।';
  }

  if (
    lower.includes('429') ||
    lower.includes('resource_exhausted') ||
    lower.includes('quota') ||
    lower.includes('rate limit')
  ) {
    return 'Gemini API-এর বর্তমান ব্যবহার সীমা (Quota / Rate Limit) পূর্ণ হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন অথবা আপনার API কী-র কোটা যাচাই করুন।';
  }

  if (lower.includes('400') || lower.includes('invalid_argument')) {
    return 'AI রিকোয়েস্টের ইনপুট বা মডেল কনফিগারেশন গ্রহণযোগ্য হয়নি। অনুগ্রহ করে নির্দেশনাটি সংক্ষিপ্ত করে পুনরায় চেষ্টা করুন।';
  }

  if (
    lower.includes('503') ||
    lower.includes('500') ||
    lower.includes('unavailable') ||
    lower.includes('deadline_exceeded') ||
    lower.includes('timeout') ||
    lower.includes('fetch failed') ||
    lower.includes('econnreset')
  ) {
    return 'Gemini সার্ভার সাময়িকভাবে ব্যস্ত বা নেটওয়ার্ক সংযোগ বিচ্ছিন্ন হয়েছে। কয়েক সেকেন্ড পর আবার চেষ্টা করুন।';
  }

  return 'AI এজেন্টের রেসপন্স তৈরি করতে সাময়িক ত্রুটি হয়েছে। অনুগ্রহ করে কিছুক্ষণ পর আবার চেষ্টা করুন।';
}

export interface GeminiAgentRunResult {
  model: string;
  tier: GeminiModelTier;
  output: AiStructuredAgentOutput;
  rawJson: string;
  tokensOrCostNote: string;
  durationMs: number;
}

function isTransientGeminiError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err || '')).toLowerCase();
  return (
    msg.includes('503') ||
    msg.includes('unavailable') ||
    msg.includes('deadline_exceeded') ||
    msg.includes('fetch failed') ||
    msg.includes('econnreset')
  );
}

export async function runGeminiStructuredAgent(params: {
  model: GeminiModelTier | string;
  systemInstruction: string;
  userPrompt: string;
}): Promise<GeminiAgentRunResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      'সার্ভারে GEMINI_API_KEY কনফিগার করা নেই। AI এজেন্ট চালানোর জন্য এনভায়রনমেন্ট ভেরিয়েবলে GEMINI_API_KEY সেট করুন।'
    );
  }

  const fallbackTier: GeminiModelTier = params.model === 'pro' ? 'pro' : 'fast';
  const resolved = resolveGeminiModel(params.model, fallbackTier);

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const startedAt = Date.now();
  let response;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      response = await ai.models.generateContent({
        model: resolved.modelId,
        contents: params.userPrompt,
        config: {
          systemInstruction: params.systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: STRUCTURED_AGENT_RESPONSE_SCHEMA,
        },
      });
      break;
    } catch (err) {
      if (attempt === 0 && isTransientGeminiError(err)) {
        await new Promise((r) => setTimeout(r, 700));
        continue;
      }
      throw new Error(formatGeminiErrorBn(err, resolved.modelId));
    }
  }

  const durationMs = Date.now() - startedAt;
  const rawText = (response?.text || '').trim();
  if (!rawText) {
    throw new Error('Gemini API থেকে কোনো টেক্সট আউটপুট পাওয়া যায়নি। অনুগ্রহ করে পুনরায় চেষ্টা করুন।');
  }

  let parsed: Partial<AiStructuredAgentOutput>;
  try {
    parsed = JSON.parse(rawText) as Partial<AiStructuredAgentOutput>;
  } catch {
    throw new Error('Gemini API থেকে প্রাপ্ত আউটপুট বৈধ JSON ফরম্যাটে ছিল না। অনুগ্রহ করে পুনরায় চেষ্টা করুন।');
  }

  const output: AiStructuredAgentOutput = {
    title: String(parsed.title || 'AI এজেন্ট প্রতিবেদন'),
    executive_summary: String(parsed.executive_summary || ''),
    action_items: Array.isArray(parsed.action_items)
      ? parsed.action_items.map((item) => String(item))
      : [],
    risks_or_compliance_flags: Array.isArray(parsed.risks_or_compliance_flags)
      ? parsed.risks_or_compliance_flags.map((item) => String(item))
      : [],
    deliverable_text: String(parsed.deliverable_text || ''),
    recommended_next_agent: String(parsed.recommended_next_agent || ''),
    confidence_note: String(parsed.confidence_note || ''),
  };

  const usage = response?.usageMetadata;
  const promptTokens = usage?.promptTokenCount ?? 0;
  const outputTokens = usage?.candidatesTokenCount ?? 0;
  const totalTokens = usage?.totalTokenCount ?? promptTokens + outputTokens;

  const tokensOrCostNote = `${resolved.modelId} | in:${promptTokens} out:${outputTokens} total:${totalTokens} tokens | ${(
    durationMs / 1000
  ).toFixed(1)}s`;

  return {
    model: resolved.modelId,
    tier: resolved.tier,
    output,
    rawJson: JSON.stringify(output),
    tokensOrCostNote,
    durationMs,
  };
}

/**
 * Lightweight server-side connectivity & latency probe for the Tech Department Diagnostics panel.
 */
export async function pingGeminiModel(tier: GeminiModelTier = 'fast'): Promise<{
  ok: boolean;
  model: string;
  durationMs: number;
  messageBn: string;
}> {
  const resolved = resolveGeminiModel(tier, tier);
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return {
      ok: false,
      model: resolved.modelId,
      durationMs: 0,
      messageBn: 'সার্ভারে GEMINI_API_KEY কনফিগার করা নেই।',
    };
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const startedAt = Date.now();
  try {
    const res = await ai.models.generateContent({
      model: resolved.modelId,
      contents: 'Reply with a single word: OK',
    });
    const durationMs = Date.now() - startedAt;
    const text = (res.text || '').trim();
    return {
      ok: Boolean(text),
      model: resolved.modelId,
      durationMs,
      messageBn: text
        ? `Gemini সংযোগ সচল (${resolved.modelId} · ${durationMs}ms)।`
        : 'Gemini API থেকে ফাঁকা উত্তর এসেছে।',
    };
  } catch (err) {
    return {
      ok: false,
      model: resolved.modelId,
      durationMs: Date.now() - startedAt,
      messageBn: formatGeminiErrorBn(err, resolved.modelId),
    };
  }
}

