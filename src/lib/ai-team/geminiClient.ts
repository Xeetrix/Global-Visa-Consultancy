import { GoogleGenAI, Type } from '@google/genai';
import type { AiStructuredAgentOutput, GeminiModelTier } from './registry';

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

export function isGeminiConfigured(env: NodeJS.ProcessEnv = process.env): boolean {
  return Boolean(env.GEMINI_API_KEY?.trim());
}

export function resolveGeminiModel(requested?: string, fallback: GeminiModelTier = 'gemini-2.5-flash'): GeminiModelTier {
  if (requested === 'gemini-2.5-pro') return 'gemini-2.5-pro';
  if (requested === 'gemini-2.5-flash') return 'gemini-2.5-flash';
  return fallback;
}

export interface GeminiAgentRunResult {
  model: GeminiModelTier;
  output: AiStructuredAgentOutput;
  rawJson: string;
  tokensOrCostNote: string;
  durationMs: number;
}

export async function runGeminiStructuredAgent(params: {
  model: GeminiModelTier;
  systemInstruction: string;
  userPrompt: string;
}): Promise<GeminiAgentRunResult> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new Error(
      'সার্ভারে GEMINI_API_KEY কনফিগার করা নেই। AI এজেন্ট চালানোর জন্য এনভায়রনমেন্ট ভেরিয়েবলে GEMINI_API_KEY সেট করুন।'
    );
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
  const response = await ai.models.generateContent({
    model: params.model,
    contents: params.userPrompt,
    config: {
      systemInstruction: params.systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: STRUCTURED_AGENT_RESPONSE_SCHEMA,
      temperature: params.model === 'gemini-2.5-pro' ? 0.35 : 0.45,
    },
  });

  const durationMs = Date.now() - startedAt;
  const rawText = (response.text || '').trim();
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

  const usage = response.usageMetadata;
  const promptTokens = usage?.promptTokenCount ?? 0;
  const outputTokens = usage?.candidatesTokenCount ?? 0;
  const totalTokens = usage?.totalTokenCount ?? promptTokens + outputTokens;

  const tokensOrCostNote = `${params.model} | in:${promptTokens} out:${outputTokens} total:${totalTokens} tokens | ${(
    durationMs / 1000
  ).toFixed(1)}s`;

  return {
    model: params.model,
    output,
    rawJson: JSON.stringify(output),
    tokensOrCostNote,
    durationMs,
  };
}
