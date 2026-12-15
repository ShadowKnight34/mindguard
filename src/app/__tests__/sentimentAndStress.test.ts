import { describe, it, expect } from 'vitest';
import { analyzeSentimentRuleBased, detectLanguage } from '../services/sentimentAnalysis';
import { SENTIMENT_EVAL_DATASET } from '../data/sentimentEvalDataset';
import { analyzeStressPatterns, aggregateByDay, hasConcerningReflection } from '../services/stressDetection';
import type { MoodEntry } from '../types';

function makeEntry(daysAgo: number, moodScore: number, stressLevel: number | null = null, reflection: string | null = null): MoodEntry {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return {
    id: `m-${daysAgo}-${moodScore}`,
    user_id: 'test-user',
    mood_score: moodScore,
    mood_label: moodScore <= 2 ? 'low' : moodScore === 3 ? 'neutral' : 'good',
    stress_level: stressLevel,
    energy_level: 3,
    sleep_quality: 3,
    stressors: ['Academic pressure'],
    reflection,
    ai_consent_given: false,
    created_at: d.toISOString(),
    updated_at: d.toISOString(),
  };
}

describe('Multilingual Sentiment Analysis (Rule-Based Fallback)', () => {
  it('handles English, Bahasa Melayu, and mixed-language inputs', () => {
    expect(analyzeSentimentRuleBased('I feel calm and grateful today').sentiment_label).toBe('positive');
    expect(analyzeSentimentRuleBased('Saya sangat penat dan tertekan').sentiment_label).toBe('negative');
    expect(analyzeSentimentRuleBased('Penat sangat today, too many deadlines').sentiment_label).toBe('negative');
    expect(detectLanguage('Saya rasa tenang hari ini')).toBe('ms');
    expect(detectLanguage('Penat sangat today, too many deadlines')).toBe('mixed');
  });

  it('handles negation properly and never fabricates confidence', () => {
    const res = analyzeSentimentRuleBased('I am not happy today');
    expect(res.sentiment_label).toBe('negative');
    expect(res.is_fallback).toBe(true);
    expect(res.confidence).toBeNull();
  });

  it('handles short/invalid inputs gracefully', () => {
    expect(analyzeSentimentRuleBased('ok').sentiment_label).toBe('uncertain');
    expect(analyzeSentimentRuleBased('').sentiment_label).toBe('uncertain');
  });

  it('evaluates labelled dataset and computes accuracy >= 75%', () => {
    const labels = ['positive', 'neutral', 'negative'] as const;
    const matrix: Record<string, Record<string, number>> = {
      positive: { positive: 0, neutral: 0, negative: 0, uncertain: 0 },
      neutral: { positive: 0, neutral: 0, negative: 0, uncertain: 0 },
      negative: { positive: 0, neutral: 0, negative: 0, uncertain: 0 },
    };
    let correct = 0;
    for (const sample of SENTIMENT_EVAL_DATASET) {
      const pred = analyzeSentimentRuleBased(sample.text).sentiment_label;
      matrix[sample.expected][pred] = (matrix[sample.expected][pred] ?? 0) + 1;
      if (pred === sample.expected) correct++;
    }
    const accuracy = correct / SENTIMENT_EVAL_DATASET.length;
    const metrics = labels.map((l) => {
      const tp = matrix[l][l];
      const fp = labels.reduce((s, o) => s + (o === l ? 0 : matrix[o][l]), 0);
      const fn = Object.values(matrix[l]).reduce((a, b) => a + b, 0) - tp;
      const precision = tp + fp > 0 ? Number((tp / (tp + fp)).toFixed(3)) : 0;
      const recall = tp + fn > 0 ? Number((tp / (tp + fn)).toFixed(3)) : 0;
      const f1 = precision + recall > 0 ? Number(((2 * precision * recall) / (precision + recall)).toFixed(3)) : 0;
      return { label: l, precision, recall, f1, tp, fp, fn };
    });
    console.log('FALLBACK_EVAL_ACCURACY:', Number(accuracy.toFixed(3)), 'METRICS:', JSON.stringify(metrics));
    expect(accuracy).toBeGreaterThanOrEqual(0.75);
  });
});

describe('Early Stress Pattern Detection', () => {
  it('aggregates multiple same-day check-ins to prevent false alerts', () => {
    const entries = [makeEntry(0, 1, 9), makeEntry(0, 2, 8), makeEntry(0, 1, 9)];
    const agg = aggregateByDay(entries, 7);
    expect(agg).toHaveLength(1);
    const summary = analyzeStressPatterns(entries);
    expect(summary.insights.some((i) => i.id === 'insufficient-history')).toBe(true);
  });

  it('detects consecutive high-stress days and repeated low mood', () => {
    const entries = [
      makeEntry(0, 2, 8),
      makeEntry(1, 2, 8),
      makeEntry(2, 1, 9),
      makeEntry(3, 3, 5),
    ];
    const summary = analyzeStressPatterns(entries);
    expect(summary.insights.some((i) => i.id === 'repeated-low-mood')).toBe(true);
    expect(summary.insights.some((i) => i.id === 'consecutive-high-stress')).toBe(true);
  });

  it('detects concerning reflections for supportive outreach', () => {
    expect(hasConcerningReflection('I feel like I want to hurt myself')).toBe(true);
    expect(hasConcerningReflection('Had a busy day at university')).toBe(false);
  });
});
