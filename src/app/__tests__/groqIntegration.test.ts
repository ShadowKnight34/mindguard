import { describe, it, expect, vi, afterEach } from 'vitest';
import {
  getProviderConfig,
  getRateLimitConfig,
  classifyUpstreamStatus,
  parseGroqSentimentJson,
} from '../../../supabase/functions/server/ai_helpers';
import {
  analyzeSentiment,
  formatSentimentSourceLabel,
  parseStoredProvider,
} from '../services/sentimentAnalysis';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('Groq Provider Configuration & Resilience Helpers', () => {
  it('defaults to groq with openai/gpt-oss-20b and supports explicit legacy huggingface', () => {
    const def = getProviderConfig({ GROQ_API_KEY: 'gsk_test_key' });
    expect(def.provider).toBe('groq');
    expect(def.configured).toBe(true);
    expect(def.sentimentModel).toBe('openai/gpt-oss-20b');
    expect(def.companionModel).toBe('openai/gpt-oss-20b');

    const custom = getProviderConfig({ GROQ_API_KEY: 'gsk_test', GROQ_MODEL: 'llama-3.3-70b-versatile' });
    expect(custom.sentimentModel).toBe('llama-3.3-70b-versatile');

    const legacy = getProviderConfig({ AI_PROVIDER: 'huggingface', HUGGINGFACE_API_KEY: 'hf_test' });
    expect(legacy.provider).toBe('huggingface');
    expect(legacy.configured).toBe(true);
  });

  it('validates structured sentiment JSON and rejects invalid output', () => {
    expect(parseGroqSentimentJson('{"sentiment_label":"positive"}')).toEqual({ sentiment_label: 'positive' });
    expect(parseGroqSentimentJson('{"sentiment_label":"negative"}')).toEqual({ sentiment_label: 'negative' });
    expect(parseGroqSentimentJson('{"sentiment_label":"neutral"}')).toEqual({ sentiment_label: 'neutral' });
    expect(parseGroqSentimentJson('{"sentiment_label":"excited"}')).toBeNull();
    expect(parseGroqSentimentJson('not json at all')).toBeNull();
    expect(parseGroqSentimentJson('')).toBeNull();
  });

  it('classifies upstream HTTP errors and never retries auth/billing/404', () => {
    expect(classifyUpstreamStatus(401).retryable).toBe(false);
    expect(classifyUpstreamStatus(402).retryable).toBe(false);
    expect(classifyUpstreamStatus(403).retryable).toBe(false);
    expect(classifyUpstreamStatus(404).retryable).toBe(false);

    const rateLimit = classifyUpstreamStatus(429, '2');
    expect(rateLimit.retryable).toBe(false);
    expect(rateLimit.code).toBe('upstream_rate_limited');
    expect(rateLimit.retryAfterMs).toBe(2000);

    expect(classifyUpstreamStatus(502).retryable).toBe(true);
    expect(classifyUpstreamStatus(503).retryable).toBe(true);
  });
});

describe('Sentiment Client Contract with Groq & Fallback', () => {
  it('enforces consent before calling server endpoint', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch');
    const res = await analyzeSentiment('I feel calm today', {
      consentGiven: false,
      accessToken: 'jwt-token',
    });
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(res.is_fallback).toBe(true);
    expect(res.provider).toBe('rule-based');
  });

  it('falls back gracefully on HTTP 429 or 502 without fabricating confidence', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ error: 'Rate limit exceeded', fallback_required: true }), { status: 429 }),
    );
    const res = await analyzeSentiment('Saya sangat penat hari ini', {
      consentGiven: true,
      accessToken: 'jwt-token',
    });
    expect(res.is_fallback).toBe(true);
    expect(res.sentiment_label).toBe('negative');
    expect(res.confidence).toBeNull();
  });

  it('falls back cleanly if upstream returns invalid sentiment label', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ sentiment_label: 'invalid_label', is_fallback: false }), { status: 200 }),
    );
    const res = await analyzeSentiment('I feel calm and grateful', {
      consentGiven: true,
      accessToken: 'jwt-token',
    });
    expect(res.is_fallback).toBe(true);
    expect(res.sentiment_label).toBe('positive');
  });

  it('parses configurable global and per-user rate limits within Groq free-tier bounds', () => {
    expect(getRateLimitConfig({})).toEqual({
      globalRpm: 10,
      userRpm: 5,
      globalRpd: 90,
      userRpd: 30,
    });
    expect(getRateLimitConfig({ GROQ_GLOBAL_RPM: '8', GROQ_USER_RPM: '4', GROQ_GLOBAL_RPD: '80', GROQ_USER_RPD: '20' })).toEqual({
      globalRpm: 8,
      userRpm: 4,
      globalRpd: 80,
      userRpd: 20,
    });
    expect(getRateLimitConfig({ GROQ_GLOBAL_RPM: '999', GROQ_USER_RPM: '-1' })).toEqual({
      globalRpm: 10,
      userRpm: 5,
      globalRpd: 90,
      userRpd: 30,
    });
  });

  it('never attributes historical sentiment records to Groq without stored provenance', () => {
    expect(parseStoredProvider('groq:openai/gpt-oss-20b')).toBe('groq');
    expect(parseStoredProvider('huggingface:cardiffnlp/twitter-xlm-roberta-base-sentiment')).toBe('huggingface');
    expect(parseStoredProvider('openai/gpt-oss-20b')).toBeUndefined();
    expect(parseStoredProvider('cardiffnlp/twitter-xlm-roberta-base-sentiment')).toBeUndefined();

    expect(
      formatSentimentSourceLabel({
        sentiment_label: 'positive',
        confidence: null,
        emotions: [],
        model_used: 'openai/gpt-oss-20b',
        is_fallback: false,
        language_detected: 'en',
      }),
    ).toBe('External AI (Unverified Source)');

    expect(
      formatSentimentSourceLabel({
        sentiment_label: 'positive',
        confidence: null,
        emotions: [],
        provider: 'groq',
        model_used: 'groq:openai/gpt-oss-20b',
        is_fallback: false,
        language_detected: 'en',
      }),
    ).toBe('Live AI (Groq)');

    expect(
      formatSentimentSourceLabel({
        sentiment_label: 'negative',
        confidence: null,
        emotions: [],
        model_used: 'rule-based-multilingual-fallback',
        is_fallback: true,
        language_detected: 'ms',
      }),
    ).toBe('Rule-Based Fallback');
  });
});
