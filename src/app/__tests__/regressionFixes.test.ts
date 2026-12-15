import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import {
  createJournalEntry,
  updateJournalEntry,
  fetchJournalEntries,
  deleteJournalEntry,
  createMoodEntry,
  updateMoodEntry,
  deleteMoodEntry,
} from '../services/database';
import { analyzeSentimentRuleBased } from '../services/sentimentAnalysis';
import { generateGuidedResponse } from '../components/AICompanion';

const DEMO_USER_ID = 'demo-user-00000000-0000-0000-0000-000000000001';

describe('Bug 1 Regression: Smart Journal Sentiment Persistence', () => {
  it('persists distinct sentiments for multiple journal entries without overwriting prior entries', async () => {
    const s1 = analyzeSentimentRuleBased('I feel calm and grateful today');
    const s2 = analyzeSentimentRuleBased('Saya sangat penat dan tertekan');

    const j1 = await createJournalEntry(DEMO_USER_ID, true, {
      title: 'Calm Reflection',
      content: 'I feel calm and grateful today',
      prompt_used: null,
      emotion_tags: ['calm'],
      ai_consent_given: true,
      sentiment: s1,
    });

    const j2 = await createJournalEntry(DEMO_USER_ID, true, {
      title: 'Stressed Reflection',
      content: 'Saya sangat penat dan tertekan',
      prompt_used: null,
      emotion_tags: ['tired'],
      ai_consent_given: true,
      sentiment: s2,
    });

    const j3 = await createJournalEntry(DEMO_USER_ID, true, {
      title: 'Private No-AI Reflection',
      content: 'Keeping this private without AI',
      prompt_used: null,
      emotion_tags: [],
      ai_consent_given: false,
      sentiment: null,
    });

    const all = await fetchJournalEntries(DEMO_USER_ID, true);
    const fetched1 = all.find((e) => e.id === j1.id);
    const fetched2 = all.find((e) => e.id === j2.id);
    const fetched3 = all.find((e) => e.id === j3.id);

    expect(fetched1?.sentiment?.sentiment_label).toBe('positive');
    expect(fetched2?.sentiment?.sentiment_label).toBe('negative');
    expect(fetched3?.sentiment).toBeNull();

    // Cleanup
    await deleteJournalEntry(DEMO_USER_ID, true, j1.id);
    await deleteJournalEntry(DEMO_USER_ID, true, j2.id);
    await deleteJournalEntry(DEMO_USER_ID, true, j3.id);
  });

  it('clears stale sentiment when a journal entry content or mood reflection is edited', async () => {
    const s = analyzeSentimentRuleBased('I feel calm and grateful today');
    const j = await createJournalEntry(DEMO_USER_ID, true, {
      title: 'Before Edit',
      content: 'I feel calm and grateful today',
      prompt_used: null,
      emotion_tags: [],
      ai_consent_given: true,
      sentiment: s,
    });
    expect(j.sentiment?.sentiment_label).toBe('positive');

    const editedJournal = await updateJournalEntry(DEMO_USER_ID, true, j.id, {
      content: 'Actually I feel overwhelmed now',
    });
    expect(editedJournal.sentiment).toBeNull();
    await deleteJournalEntry(DEMO_USER_ID, true, j.id);

    const m = await createMoodEntry(DEMO_USER_ID, true, {
      mood_score: 4,
      mood_label: 'good',
      stress_level: 3,
      energy_level: 4,
      sleep_quality: 4,
      stressors: [],
      reflection: 'I feel calm today',
      ai_consent_given: true,
      sentiment: s,
    });
    expect(m.sentiment?.sentiment_label).toBe('positive');

    const editedMood = await updateMoodEntry(DEMO_USER_ID, true, m.id, {
      reflection: 'Feeling stressed now',
    });
    expect(editedMood.sentiment).toBeNull();
    await deleteMoodEntry(DEMO_USER_ID, true, m.id);
  });

  it('fetchJournalEntries queries sentiment_analyses for journal_entry and respects per-entry consent', () => {
    const dbPath = path.resolve(__dirname, '../services/database.ts');
    const dbCode = readFileSync(dbPath, 'utf8');
    expect(dbCode).toContain(".eq('entry_type', 'journal_entry')");
    expect(dbCode).toContain('e.ai_consent_given ? sentimentMap.get(e.id) ?? null : null');
  });
});

describe('Bug 2 Regression: AI Companion Source Attribution & Fallback', () => {
  it('provides safe guided fallback responses and escalates distress phrases', () => {
    const normal = generateGuidedResponse('I am stressed with deadlines', 'en');
    expect(normal.escalate).toBe(false);
    expect(normal.text.length).toBeGreaterThan(10);

    const distress = generateGuidedResponse('I want to hurt myself', 'en');
    expect(distress.escalate).toBe(true);
    expect(distress.text).toContain('03-7627 2929');
  });

  it('Edge Function defaults to Groq API endpoint and openai/gpt-oss-20b', () => {
    const fnPath = path.resolve(__dirname, '../../../supabase/functions/server/index.tsx');
    const helperPath = path.resolve(__dirname, '../../../supabase/functions/server/ai_helpers.ts');
    const fnCode = readFileSync(fnPath, 'utf8');
    const helperCode = readFileSync(helperPath, 'utf8');
    expect(fnCode).toContain('https://api.groq.com/openai/v1/chat/completions');
    expect(helperCode).toContain('openai/gpt-oss-20b');
    expect(fnCode).not.toContain('"Qwen/Qwen2.5-7B-Instruct"');
  });
});
