import { supabase } from '../utils/supabase';
import type { SentimentAnalysisResult, SentimentLabel } from '../types';

export function parseStoredProvider(modelUsed: string | null | undefined): string | undefined {
  if (!modelUsed) return undefined;
  if (modelUsed.startsWith('groq:')) return 'groq';
  if (modelUsed.startsWith('huggingface:')) return 'huggingface';
  return undefined;
}

export function formatSentimentSourceLabel(sentiment: SentimentAnalysisResult): string {
  if (sentiment.is_fallback) return 'Rule-Based Fallback';
  if (sentiment.provider === 'groq') return 'Live AI (Groq)';
  if (sentiment.provider === 'huggingface') return 'Live AI (Hugging Face)';
  return 'External AI (Unverified Source)';
}

const POSITIVE_EN = new Set([
  'happy', 'calm', 'grateful', 'thankful', 'relieved', 'proud', 'peaceful', 'good',
  'great', 'better', 'relaxed', 'hopeful', 'excited', 'joy', 'joyful', 'confident',
  'energetic', 'refreshed', 'supported', 'loved', 'optimistic', 'smile', 'well',
]);

const NEGATIVE_EN = new Set([
  'sad', 'stressed', 'anxious', 'overwhelmed', 'tired', 'exhausted', 'depressed',
  'worried', 'angry', 'frustrated', 'lonely', 'hopeless', 'burnout', 'burnt',
  'panic', 'scared', 'nervous', 'bad', 'worse', 'worst', 'terrible', 'crying',
  'fail', 'failing', 'pressure', 'insomnia', 'helpless', 'upset', 'hurt',
]);

const POSITIVE_MS = new Set([
  'gembira', 'tenang', 'bersyukur', 'syukur', 'lega', 'bangga', 'bahagia', 'baik',
  'seronok', 'semangat', 'sihat', 'aman', 'selesa', 'ok', 'oke', 'positif', 'senyum',
  'berjaya', 'cukup', 'puas', 'kuat',
]);

const NEGATIVE_MS = new Set([
  'sedih', 'stres', 'tertekan', 'penat', 'letih', 'risau', 'bimbang', 'marah',
  'kecewa', 'sunyi', 'takut', 'gelisah', 'teruk', 'murung', 'menangis', 'gagal',
  'susah', 'beban', 'sakit', 'lemah', 'kacau', 'pening', 'serabut', 'putus',
]);

const NEGATIONS = new Set([
  'not', "don't", 'dont', "can't", 'cant', 'never', 'no', 'neither', 'hardly',
  'tak', 'tidak', 'bukan', 'tiada', 'kurang', 'jangan', 'belum',
]);

export function detectLanguage(text: string): 'en' | 'ms' | 'mixed' | 'unknown' {
  const tokens = tokenize(text);
  if (tokens.length === 0) return 'unknown';

  let enHits = 0;
  let msHits = 0;

  const msCommon = new Set([
    'saya', 'aku', 'hari', 'ini', 'ni', 'yang', 'dan', 'untuk', 'dengan', 'sangat',
    'tak', 'tidak', 'ada', 'rasa', 'macam', 'sebab', 'minggu', 'kerja', 'tidur',
    ...POSITIVE_MS,
    ...NEGATIVE_MS,
  ]);
  const enCommon = new Set([
    'i', 'am', 'feel', 'feeling', 'today', 'this', 'the', 'and', 'for', 'with',
    'very', 'not', 'have', 'week', 'work', 'sleep', 'because', 'my',
    ...POSITIVE_EN,
    ...NEGATIVE_EN,
  ]);

  for (const t of tokens) {
    if (msCommon.has(t)) msHits++;
    if (enCommon.has(t)) enHits++;
  }

  if (enHits > 0 && msHits > 0) return 'mixed';
  if (msHits > enHits) return 'ms';
  if (enHits > 0) return 'en';
  return 'unknown';
}

export function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}'\s-]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

/**
 * Clearly labelled rule-based multilingual fallback (English, Bahasa Melayu, Mixed).
 * Never fabricates model confidence (confidence is always null).
 */
export function analyzeSentimentRuleBased(text: string): SentimentAnalysisResult {
  const trimmed = text.trim();
  const language_detected = detectLanguage(trimmed);

  if (trimmed.length < 3) {
    return {
      sentiment_label: 'uncertain',
      confidence: null,
      emotions: [],
      model_used: 'rule-based-multilingual-fallback',
      is_fallback: true,
      language_detected,
      explanation: 'Input is too short to determine sentiment.',
    };
  }

  const tokens = tokenize(trimmed);
  let posScore = 0;
  let negScore = 0;

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    const prev1 = i > 0 ? tokens[i - 1] : '';
    const prev2 = i > 1 ? tokens[i - 2] : '';
    const isNegated = NEGATIONS.has(prev1) || NEGATIONS.has(prev2);

    const isPos = POSITIVE_EN.has(token) || POSITIVE_MS.has(token);
    const isNeg = NEGATIVE_EN.has(token) || NEGATIVE_MS.has(token);

    if (isPos) {
      if (isNegated) negScore += 1;
      else posScore += 1;
    } else if (isNeg) {
      if (isNegated) posScore += 0.5; // e.g., "not sad" -> mild positive/neutral
      else negScore += 1;
    }
  }

  let sentiment_label: SentimentLabel = 'neutral';
  let explanation = 'No strong emotional keywords detected.';

  if (posScore > 0 && negScore > 0 && Math.abs(posScore - negScore) < 0.75) {
    sentiment_label = 'uncertain';
    explanation = 'Mixed positive and negative cues detected (rule-based fallback).';
  } else if (posScore > negScore) {
    sentiment_label = 'positive';
    explanation = 'Positive emotional cues detected (rule-based fallback).';
  } else if (negScore > posScore) {
    sentiment_label = 'negative';
    explanation = 'Negative or stressed emotional cues detected (rule-based fallback).';
  }

  return {
    sentiment_label,
    confidence: null,
    emotions: [],
    provider: 'rule-based',
    model_used: 'rule-based-multilingual-fallback',
    is_fallback: true,
    language_detected,
    explanation,
  };
}

/**
 * Modular AI Sentiment Analysis Service.
 * - Requires explicit user consent before sending text to external server-side AI.
 * - Uses Supabase Edge Function -> HuggingFace XLM-RoBERTa when available.
 * - Falls back to clearly labelled rule-based multilingual analyzer on timeout/failure/offline.
 */
export async function analyzeSentiment(
  text: string,
  options: { consentGiven: boolean; accessToken?: string | null }
): Promise<SentimentAnalysisResult> {
  const trimmed = text.trim();
  const language_detected = detectLanguage(trimmed);

  if (trimmed.length < 3) {
    return {
      sentiment_label: 'uncertain',
      confidence: null,
      emotions: [],
      model_used: 'input-validation',
      is_fallback: true,
      language_detected,
      explanation: 'Please enter at least 3 characters for analysis.',
    };
  }

  if (!options.consentGiven || !supabase || !options.accessToken) {
    return analyzeSentimentRuleBased(trimmed);
  }

  try {
    const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 16000);

    const response = await fetch(
      `${supabaseUrl}/functions/v1/make-server-ce76f329/analyze-sentiment`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${options.accessToken}`,
        },
        body: JSON.stringify({ text: trimmed, consent: true }),
        signal: controller.signal,
      }
    );
    clearTimeout(timeoutId);

    if (!response.ok) {
      return analyzeSentimentRuleBased(trimmed);
    }

    const data = await response.json();
    const validLabels = new Set(['positive', 'neutral', 'negative', 'uncertain']);
    if (!validLabels.has(data?.sentiment_label)) {
      return analyzeSentimentRuleBased(trimmed);
    }

    return {
      sentiment_label: data.sentiment_label,
      confidence: typeof data.confidence === 'number' ? data.confidence : null,
      emotions: Array.isArray(data.emotions) ? data.emotions : [],
      provider: typeof data.provider === 'string' ? data.provider : 'groq',
      model_used: data.model_used ?? 'openai/gpt-oss-20b',
      is_fallback: Boolean(data.is_fallback),
      language_detected,
    };
  } catch {
    return analyzeSentimentRuleBased(trimmed);
  }
}
