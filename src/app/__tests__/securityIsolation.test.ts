import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { DEMO_USER } from '../contexts/AuthContext';
import { analyzeSentiment } from '../services/sentimentAnalysis';

function collectSourceFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    if (statSync(full).isDirectory()) {
      results.push(...collectSourceFiles(full));
    } else if (/\.(ts|tsx)$/.test(entry) && !full.includes('__tests__')) {
      results.push(full);
    }
  }
  return results;
}

describe('Security, RLS & Privacy Isolation Verification', () => {
  it('enforces Row Level Security on all user-owned PostgreSQL tables in migration', () => {
    const sqlPath = path.resolve(__dirname, '../../../supabase/migrations/20261207000001_initial_schema.sql');
    const sql = readFileSync(sqlPath, 'utf8');

    const userTables = [
      'profiles',
      'user_preferences',
      'mood_entries',
      'sentiment_analyses',
      'journal_entries',
      'self_care_tasks',
      'breathing_sessions',
    ];

    for (const table of userTables) {
      expect(sql).toContain(`ALTER TABLE public.${table} ENABLE ROW LEVEL SECURITY`);
    }
    expect(sql).toContain('auth.uid() = user_id');
    expect(sql).toContain('auth.uid() = id');
  });

  it('never exposes service-role keys, Groq keys, or HuggingFace tokens in frontend source files', () => {
    const srcRoot = path.resolve(__dirname, '../..');
    const files = collectSourceFiles(srcRoot);
    for (const file of files) {
      const content = readFileSync(file, 'utf8');
      expect(content).not.toContain('SUPABASE_SERVICE_ROLE_KEY');
      expect(content).not.toContain('GROQ_API_KEY');
      expect(content).not.toContain('VITE_GROQ');
      expect(content).not.toContain('VITE_HUGGINGFACE');
      expect(content).not.toMatch(/gsk_[A-Za-z0-9]{20,}/);
      expect(content).not.toMatch(/hf_[A-Za-z0-9]{20,}/);
    }
  });

  it('never calls external AI when user consent is false', async () => {
    const res = await analyzeSentiment('Saya sangat tertekan hari ini', {
      consentGiven: false,
      accessToken: 'fake-token',
    });
    expect(res.is_fallback).toBe(true);
    expect(res.model_used).toBe('rule-based-multilingual-fallback');
  });

  it('keeps Demo Mode user ID isolated', () => {
    expect(DEMO_USER.id).toBe('demo-user-00000000-0000-0000-0000-000000000001');
    expect(DEMO_USER.app_metadata.provider).toBe('demo');
  });
});
