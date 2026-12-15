export type AIProvider = 'groq' | 'huggingface';

export interface ProviderConfig {
  provider: AIProvider;
  configured: boolean;
  sentimentModel: string;
  companionModel: string;
}

export function getProviderConfig(env: {
  AI_PROVIDER?: string;
  GROQ_API_KEY?: string;
  GROQ_MODEL?: string;
  HUGGINGFACE_API_KEY?: string;
}): ProviderConfig {
  const rawProvider = (env.AI_PROVIDER ?? 'groq').trim().toLowerCase();
  const provider: AIProvider = rawProvider === 'huggingface' ? 'huggingface' : 'groq';

  if (provider === 'huggingface') {
    return {
      provider: 'huggingface',
      configured: Boolean(env.HUGGINGFACE_API_KEY?.trim()),
      sentimentModel: 'cardiffnlp/twitter-xlm-roberta-base-sentiment',
      companionModel: 'meta-llama/Llama-3.1-8B-Instruct',
    };
  }

  const groqModel = env.GROQ_MODEL?.trim() || 'openai/gpt-oss-20b';
  return {
    provider: 'groq',
    configured: Boolean(env.GROQ_API_KEY?.trim()),
    sentimentModel: groqModel,
    companionModel: groqModel,
  };
}

export interface RateLimitConfig {
  globalRpm: number;
  userRpm: number;
  globalRpd: number;
  userRpd: number;
}

export function getRateLimitConfig(env: {
  GROQ_GLOBAL_RPM?: string;
  GROQ_USER_RPM?: string;
  GROQ_GLOBAL_RPD?: string;
  GROQ_USER_RPD?: string;
}): RateLimitConfig {
  const parsePositive = (val: string | undefined, fallback: number, maxCap: number) => {
    const n = Number(val);
    if (!Number.isFinite(n) || n < 1) return fallback;
    return Math.min(Math.floor(n), maxCap);
  };
  return {
    globalRpm: parsePositive(env.GROQ_GLOBAL_RPM, 10, 10),
    userRpm: parsePositive(env.GROQ_USER_RPM, 5, 10),
    globalRpd: parsePositive(env.GROQ_GLOBAL_RPD, 90, 100),
    userRpd: parsePositive(env.GROQ_USER_RPD, 30, 100),
  };
}

export interface UpstreamStatusInfo {
  retryable: boolean;
  code: string;
  retryAfterMs: number | null;
}

export function classifyUpstreamStatus(
  status: number,
  retryAfterHeader?: string | null,
): UpstreamStatusInfo {
  // Never retry auth or billing or not-found errors
  if (status === 401 || status === 403) {
    return { retryable: false, code: 'upstream_auth_error', retryAfterMs: null };
  }
  if (status === 402) {
    return { retryable: false, code: 'upstream_billing_required', retryAfterMs: null };
  }
  if (status === 404) {
    return { retryable: false, code: 'upstream_model_not_found', retryAfterMs: null };
  }

  let retryAfterMs: number | null = null;
  if (retryAfterHeader) {
    const parsedSec = Number(retryAfterHeader);
    if (Number.isFinite(parsedSec) && parsedSec > 0) {
      retryAfterMs = Math.min(Math.round(parsedSec * 1000), 2500);
    }
  }

  if (status === 429) {
    // Do not auto-retry 429 to conserve Groq's 100 RPD daily quota
    return { retryable: false, code: 'upstream_rate_limited', retryAfterMs: retryAfterMs ?? 60000 };
  }
  if (status === 500 || status === 502 || status === 503) {
    return { retryable: true, code: 'upstream_unavailable', retryAfterMs: retryAfterMs ?? 600 };
  }

  return { retryable: false, code: 'upstream_error', retryAfterMs: null };
}

export function parseGroqSentimentJson(
  rawContent: string,
): { sentiment_label: 'positive' | 'neutral' | 'negative' } | null {
  if (!rawContent || typeof rawContent !== 'string') return null;
  const trimmed = rawContent.trim();
  const jsonMatch = trimmed.match(/\{[\s\S]*\}/);
  if (!jsonMatch) return null;

  try {
    const parsed = JSON.parse(jsonMatch[0]) as { sentiment_label?: unknown; sentiment?: unknown };
    const candidate =
      typeof parsed.sentiment_label === 'string'
        ? parsed.sentiment_label.toLowerCase().trim()
        : typeof parsed.sentiment === 'string'
        ? parsed.sentiment.toLowerCase().trim()
        : '';

    if (candidate === 'positive' || candidate === 'neutral' || candidate === 'negative') {
      return { sentiment_label: candidate };
    }
    return null;
  } catch {
    return null;
  }
}

export function extractCompanionCompletion(data: unknown): {
  reply: string;
  finish_reason: string | null;
  truncated: boolean;
} | null {
  const obj = data as {
    choices?: Array<{ message?: { content?: unknown }; finish_reason?: unknown }>;
  } | null;
  const choice = obj?.choices?.[0];
  const reply = typeof choice?.message?.content === 'string' ? choice.message.content.trim() : '';
  if (!reply) return null;
  const finish_reason = typeof choice?.finish_reason === 'string' ? choice.finish_reason : null;
  return {
    reply,
    finish_reason,
    truncated: finish_reason === 'length',
  };
}
