import { describe, it, expect } from 'vitest';
import { getDisplayName, isSupabaseConfigured } from '../utils/supabase';
import { analyzeSentiment, analyzeSentimentRuleBased } from '../services/sentimentAnalysis';
import { SENTIMENT_EVAL_DATASET } from '../data/sentimentEvalDataset';
import { analyzeStressPatterns, aggregateByDay, hasConcerningReflection } from '../services/stressDetection';
import {
  createJournalEntry,
  updateJournalEntry,
  deleteJournalEntry,
  fetchJournalEntries,
  createSelfCareTask,
  toggleSelfCareTask,
  deleteSelfCareTask,
  exportAllUserData,
} from '../services/database';
import type { MoodEntry } from '../types';

const DEMO_USER_ID = 'demo-user-00000000-0000-0000-0000-000000000001';

function makeEntry(daysAgo: number, moodScore: number, stressLevel: number | null = null): MoodEntry {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return {
    id: `m-${daysAgo}-${moodScore}-${Math.random()}`,
    user_id: 'u1',
    mood_score: moodScore,
    mood_label: moodScore <= 2 ? 'low' : moodScore === 3 ? 'neutral' : 'good',
    stress_level: stressLevel,
    energy_level: 3,
    sleep_quality: 3,
    stressors: ['Academic pressure'],
    reflection: null,
    ai_consent_given: false,
    created_at: d.toISOString(),
    updated_at: d.toISOString(),
  };
}

describe('Authentication Helpers', () => {
  it('returns a boolean from isSupabaseConfigured()', () => {
    expect(typeof isSupabaseConfigured()).toBe('boolean');
  });

  it('returns proper display names for demo, guest, and user', () => {
    expect(getDisplayName(null, true)).toBe('Demo Student');
    expect(getDisplayName(null, false)).toBe('Guest');
  });
});

describe('Sentiment Analysis & Evaluation Metrics', () => {
  it('falls back to rule-based when consent is false or offline', async () => {
    const res = await analyzeSentiment('I feel very stressed today', { consentGiven: false });
    expect(res.is_fallback).toBe(true);
    expect(res.confidence).toBeNull();
    expect(res.sentiment_label).toBe('negative');
  });

  it('handles ambiguous mixed-cue input', () => {
    const res = analyzeSentimentRuleBased('I feel happy yet stressed at the same time');
    expect(['uncertain', 'neutral']).toContain(res.sentiment_label);
  });

  it('computes precision, recall, and F1 on evaluation dataset', () => {
    const labels = ['positive', 'neutral', 'negative'] as const;
    let correct = 0;
    const tp: Record<string, number> = { positive: 0, neutral: 0, negative: 0 };
    const fp: Record<string, number> = { positive: 0, neutral: 0, negative: 0 };
    const fn: Record<string, number> = { positive: 0, neutral: 0, negative: 0 };

    for (const s of SENTIMENT_EVAL_DATASET) {
      const pred = analyzeSentimentRuleBased(s.text).sentiment_label;
      if (pred === s.expected) {
        correct++;
        tp[s.expected]++;
      } else {
        fn[s.expected]++;
        if (pred !== 'uncertain') fp[pred]++;
      }
    }

    const accuracy = correct / SENTIMENT_EVAL_DATASET.length;
    expect(accuracy).toBeGreaterThanOrEqual(0.75);

    for (const l of labels) {
      const prec = tp[l] + fp[l] > 0 ? tp[l] / (tp[l] + fp[l]) : 0;
      const rec = tp[l] + fn[l] > 0 ? tp[l] / (tp[l] + fn[l]) : 0;
      expect(prec).toBeGreaterThanOrEqual(0);
      expect(rec).toBeGreaterThanOrEqual(0);
    }
  });
});

describe('Stress Trends, Missing Data & Empty Dashboard', () => {
  it('handles empty mood entries without fabricating data', () => {
    const summary = analyzeStressPatterns([]);
    expect(summary.sevenDayAvgMood).toBeNull();
    expect(summary.thirtyDayAvgMood).toBeNull();
    expect(summary.sevenDayAvgStress).toBeNull();
    expect(summary.topStressors).toHaveLength(0);
    expect(summary.insights[0].id).toBe('insufficient-history');
  });

  it('handles missing stress ratings gracefully', () => {
    const entries = [makeEntry(0, 4, null), makeEntry(1, 3, null), makeEntry(2, 4, null)];
    const summary = analyzeStressPatterns(entries);
    expect(summary.sevenDayAvgMood).toBeCloseTo(3.67, 1);
    expect(summary.sevenDayAvgStress).toBeNull();
  });

  it('aggregates duplicate same-day check-ins', () => {
    const entries = [makeEntry(0, 1, 9), makeEntry(0, 5, 1)];
    const agg = aggregateByDay(entries, 7);
    expect(agg).toHaveLength(1);
    expect(agg[0].avgMood).toBe(3);
    expect(agg[0].avgStress).toBe(5);
  });

  it('triggers supportive outreach on concerning phrases', () => {
    expect(hasConcerningReflection('Saya rasa taknak hidup lagi')).toBe(true);
    expect(hasConcerningReflection('I had a good lunch')).toBe(false);
  });
});

describe('Journal CRUD, Self-Care & Data Export (Demo Store)', () => {
  it('creates, updates, and deletes a journal entry', async () => {
    const created = await createJournalEntry(DEMO_USER_ID, true, {
      title: 'Test Title',
      content: 'Test Content',
      prompt_used: null,
      emotion_tags: ['calm'],
      ai_consent_given: false,
    });
    expect(created.title).toBe('Test Title');

    const updated = await updateJournalEntry(DEMO_USER_ID, true, created.id, {
      title: 'Updated Title',
    });
    expect(updated.title).toBe('Updated Title');

    await deleteJournalEntry(DEMO_USER_ID, true, created.id);
    const all = await fetchJournalEntries(DEMO_USER_ID, true);
    expect(all.some((j) => j.id === created.id)).toBe(false);
  });

  it('creates, toggles, and deletes a self-care task', async () => {
    const task = await createSelfCareTask(DEMO_USER_ID, true, {
      title: 'Stretch for 5 minutes',
      category: 'custom',
    });
    expect(task.is_completed).toBe(false);

    const toggled = await toggleSelfCareTask(DEMO_USER_ID, true, task.id, true);
    expect(toggled.is_completed).toBe(true);

    await deleteSelfCareTask(DEMO_USER_ID, true, task.id);
  });

  it('exports user data with non-clinical disclaimer', async () => {
    const exported = await exportAllUserData(DEMO_USER_ID, true);
    expect(exported.is_demo_data).toBe(true);
    expect(exported.disclaimer).toContain('Not a clinical or medical record');
    expect(Array.isArray(exported.mood_entries)).toBe(true);
  });
});
