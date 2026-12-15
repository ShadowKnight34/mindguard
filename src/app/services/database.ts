import { supabase } from '../utils/supabase';
import { parseStoredProvider } from './sentimentAnalysis';
import {
  DEMO_MOOD_ENTRIES,
  DEMO_JOURNAL_ENTRIES,
  DEMO_SELF_CARE_TASKS,
  DEMO_BREATHING_SESSIONS,
} from '../data/demoData';
import type {
  MoodEntry,
  JournalEntry,
  SelfCareTask,
  BreathingSession,
  UserPreferences,
  UserProfile,
  SentimentAnalysisResult,
  ExerciseType,
} from '../types';

// In-memory demo store (isolated from real user data, resets on full reload)
let demoMoods: MoodEntry[] = [...DEMO_MOOD_ENTRIES];
let demoJournals: JournalEntry[] = [...DEMO_JOURNAL_ENTRIES];
let demoTasks: SelfCareTask[] = [...DEMO_SELF_CARE_TASKS];
let demoSessions: BreathingSession[] = [...DEMO_BREATHING_SESSIONS];
let demoPreferences: UserPreferences = {
  user_id: 'demo-user-00000000-0000-0000-0000-000000000001',
  language: 'en',
  theme: 'light',
  ai_analysis_consent: true,
  ai_companion_consent: true,
  reminder_enabled: false,
  reminder_time: '20:00',
  updated_at: new Date().toISOString(),
};

function requireSupabase() {
  if (!supabase) {
    throw new Error('Supabase client is not configured.');
  }
  return supabase;
}

// ==========================================
// MOOD ENTRIES
// ==========================================

export async function fetchMoodEntries(userId: string, isDemoMode: boolean): Promise<MoodEntry[]> {
  if (isDemoMode) {
    return [...demoMoods].sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  const client = requireSupabase();
  const { data, error } = await client
    .from('mood_entries')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;

  const entries = (data ?? []) as MoodEntry[];
  // Attach sentiment analyses if any exist
  const { data: sentiments } = await client
    .from('sentiment_analyses')
    .select('*')
    .eq('user_id', userId)
    .eq('entry_type', 'mood_entry');

  if (sentiments && sentiments.length > 0) {
    const sentimentMap = new Map<string, SentimentAnalysisResult>();
    for (const s of sentiments) {
      sentimentMap.set(s.entry_id, {
        id: s.id,
        sentiment_label: s.sentiment_label,
        confidence: s.confidence,
        emotions: s.emotions ?? [],
        provider: parseStoredProvider(s.model_used),
        model_used: s.model_used,
        is_fallback: s.is_fallback,
        language_detected: s.language_detected,
        created_at: s.created_at,
      });
    }
    return entries.map((e) => ({ ...e, sentiment: sentimentMap.get(e.id) ?? null }));
  }

  return entries;
}

export async function createMoodEntry(
  userId: string,
  isDemoMode: boolean,
  payload: {
    mood_score: number;
    mood_label: MoodEntry['mood_label'];
    stress_level: number | null;
    energy_level: number | null;
    sleep_quality: number | null;
    stressors: string[];
    reflection: string | null;
    ai_consent_given: boolean;
    sentiment?: SentimentAnalysisResult | null;
  }
): Promise<MoodEntry> {
  const now = new Date().toISOString();
  if (isDemoMode) {
    const newEntry: MoodEntry = {
      id: `demo-mood-${Date.now()}`,
      user_id: userId,
      ...payload,
      created_at: now,
      updated_at: now,
    };
    demoMoods = [newEntry, ...demoMoods];
    return newEntry;
  }

  const client = requireSupabase();
  const { sentiment, ...dbPayload } = payload;
  const { data, error } = await client
    .from('mood_entries')
    .insert({ user_id: userId, ...dbPayload })
    .select()
    .single();

  if (error) throw error;
  const created = data as MoodEntry;

  if (sentiment && payload.ai_consent_given) {
    const storedModel =
      sentiment.provider && !sentiment.model_used.includes(':')
        ? `${sentiment.provider}:${sentiment.model_used}`
        : sentiment.model_used;
    await client.from('sentiment_analyses').insert({
      user_id: userId,
      entry_id: created.id,
      entry_type: 'mood_entry',
      sentiment_label: sentiment.sentiment_label,
      confidence: sentiment.confidence,
      emotions: sentiment.emotions,
      model_used: storedModel,
      is_fallback: sentiment.is_fallback,
      language_detected: sentiment.language_detected,
    });
    created.sentiment = sentiment;
  }

  return created;
}

export async function updateMoodEntry(
  userId: string,
  isDemoMode: boolean,
  entryId: string,
  updates: Partial<Pick<MoodEntry, 'mood_score' | 'mood_label' | 'stress_level' | 'energy_level' | 'sleep_quality' | 'stressors' | 'reflection'>>
): Promise<MoodEntry> {
  const now = new Date().toISOString();
  const reflectionChanged = updates.reflection !== undefined;

  if (isDemoMode) {
    demoMoods = demoMoods.map((m) =>
      m.id === entryId
        ? { ...m, ...updates, ...(reflectionChanged ? { sentiment: null } : {}), updated_at: now }
        : m
    );
    const updated = demoMoods.find((m) => m.id === entryId);
    if (!updated) throw new Error('Mood entry not found');
    return updated;
  }

  const client = requireSupabase();
  if (reflectionChanged) {
    // Remove stale sentiment analysis when reflection text is edited
    await client
      .from('sentiment_analyses')
      .delete()
      .eq('entry_id', entryId)
      .eq('entry_type', 'mood_entry')
      .eq('user_id', userId);
  }

  const { data, error } = await client
    .from('mood_entries')
    .update({ ...updates, updated_at: now })
    .eq('id', entryId)
    .eq('user_id', userId)
    .select()
    .single();

  if (error) throw error;
  return { ...(data as MoodEntry), ...(reflectionChanged ? { sentiment: null } : {}) };
}

export async function deleteMoodEntry(userId: string, isDemoMode: boolean, entryId: string): Promise<void> {
  if (isDemoMode) {
    demoMoods = demoMoods.filter((m) => m.id !== entryId);
    return;
  }
  const client = requireSupabase();
  const { error } = await client.from('mood_entries').delete().eq('id', entryId).eq('user_id', userId);
  if (error) throw error;
}

// ==========================================
// JOURNAL ENTRIES
// ==========================================

export async function fetchJournalEntries(userId: string, isDemoMode: boolean): Promise<JournalEntry[]> {
  if (isDemoMode) {
    return [...demoJournals].sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  const client = requireSupabase();
  const { data, error } = await client
    .from('journal_entries')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;

  const entries = (data ?? []) as JournalEntry[];
  if (entries.length === 0) return entries;

  const { data: sentiments, error: sentimentError } = await client
    .from('sentiment_analyses')
    .select('*')
    .eq('user_id', userId)
    .eq('entry_type', 'journal_entry');

  if (!sentimentError && sentiments && sentiments.length > 0) {
    const sentimentMap = new Map<string, SentimentAnalysisResult>();
    for (const s of sentiments) {
      sentimentMap.set(s.entry_id, {
        id: s.id,
        sentiment_label: s.sentiment_label,
        confidence: s.confidence,
        emotions: s.emotions ?? [],
        provider: parseStoredProvider(s.model_used),
        model_used: s.model_used,
        is_fallback: s.is_fallback,
        language_detected: s.language_detected,
        created_at: s.created_at,
      });
    }
    return entries.map((e) => ({
      ...e,
      sentiment: e.ai_consent_given ? sentimentMap.get(e.id) ?? null : null,
    }));
  }

  return entries;
}

export async function createJournalEntry(
  userId: string,
  isDemoMode: boolean,
  payload: {
    title: string;
    content: string;
    prompt_used: string | null;
    emotion_tags: string[];
    ai_consent_given: boolean;
    sentiment?: SentimentAnalysisResult | null;
  }
): Promise<JournalEntry> {
  const now = new Date().toISOString();
  if (isDemoMode) {
    const entry: JournalEntry = {
      id: `demo-journal-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      user_id: userId,
      ...payload,
      created_at: now,
      updated_at: now,
    };
    demoJournals = [entry, ...demoJournals];
    return entry;
  }

  const client = requireSupabase();
  const { sentiment, ...dbPayload } = payload;
  const { data, error } = await client
    .from('journal_entries')
    .insert({ user_id: userId, ...dbPayload })
    .select()
    .single();

  if (error) throw error;
  const created = data as JournalEntry;

  if (sentiment && payload.ai_consent_given) {
    const storedModel =
      sentiment.provider && !sentiment.model_used.includes(':')
        ? `${sentiment.provider}:${sentiment.model_used}`
        : sentiment.model_used;
    const { data: savedSentiment, error: sentimentError } = await client
      .from('sentiment_analyses')
      .insert({
        user_id: userId,
        entry_id: created.id,
        entry_type: 'journal_entry',
        sentiment_label: sentiment.sentiment_label,
        confidence: sentiment.confidence,
        emotions: sentiment.emotions,
        model_used: storedModel,
        is_fallback: sentiment.is_fallback,
        language_detected: sentiment.language_detected,
      })
      .select()
      .single();

    if (sentimentError) {
      throw new Error(`Journal saved, but sentiment persistence failed: ${sentimentError.message}`);
    }
    created.sentiment = savedSentiment
      ? {
          id: savedSentiment.id,
          sentiment_label: savedSentiment.sentiment_label,
          confidence: savedSentiment.confidence,
          emotions: savedSentiment.emotions ?? [],
          provider: parseStoredProvider(savedSentiment.model_used) ?? sentiment.provider,
          model_used: savedSentiment.model_used,
          is_fallback: savedSentiment.is_fallback,
          language_detected: savedSentiment.language_detected,
          created_at: savedSentiment.created_at,
        }
      : sentiment;
  } else {
    created.sentiment = null;
  }

  return created;
}

export async function updateJournalEntry(
  userId: string,
  isDemoMode: boolean,
  entryId: string,
  updates: Partial<Pick<JournalEntry, 'title' | 'content' | 'emotion_tags'>>
): Promise<JournalEntry> {
  const now = new Date().toISOString();
  const contentChanged = updates.content !== undefined;

  if (isDemoMode) {
    demoJournals = demoJournals.map((j) =>
      j.id === entryId
        ? { ...j, ...updates, ...(contentChanged ? { sentiment: null } : {}), updated_at: now }
        : j
    );
    const updated = demoJournals.find((j) => j.id === entryId);
    if (!updated) throw new Error('Journal entry not found');
    return updated;
  }

  const client = requireSupabase();
  if (contentChanged) {
    // Remove stale sentiment analysis when journal content is edited
    await client
      .from('sentiment_analyses')
      .delete()
      .eq('entry_id', entryId)
      .eq('entry_type', 'journal_entry')
      .eq('user_id', userId);
  }

  const { data, error } = await client
    .from('journal_entries')
    .update({ ...updates, updated_at: now })
    .eq('id', entryId)
    .eq('user_id', userId)
    .select()
    .single();

  if (error) throw error;
  return { ...(data as JournalEntry), ...(contentChanged ? { sentiment: null } : {}) };
}

export async function deleteJournalEntry(userId: string, isDemoMode: boolean, entryId: string): Promise<void> {
  if (isDemoMode) {
    demoJournals = demoJournals.filter((j) => j.id !== entryId);
    return;
  }
  const client = requireSupabase();
  await client
    .from('sentiment_analyses')
    .delete()
    .eq('entry_id', entryId)
    .eq('entry_type', 'journal_entry')
    .eq('user_id', userId);
  const { error } = await client.from('journal_entries').delete().eq('id', entryId).eq('user_id', userId);
  if (error) throw error;
}

// ==========================================
// SELF-CARE TASKS
// ==========================================

export async function fetchSelfCareTasks(userId: string, isDemoMode: boolean): Promise<SelfCareTask[]> {
  if (isDemoMode) {
    return [...demoTasks].sort((a, b) => b.created_at.localeCompare(a.created_at));
  }
  const client = requireSupabase();
  const { data, error } = await client
    .from('self_care_tasks')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data ?? []) as SelfCareTask[];
}

export async function createSelfCareTask(
  userId: string,
  isDemoMode: boolean,
  payload: { title: string; description?: string | null; category: string }
): Promise<SelfCareTask> {
  const now = new Date().toISOString();
  if (isDemoMode) {
    const task: SelfCareTask = {
      id: `demo-task-${Date.now()}`,
      user_id: userId,
      title: payload.title,
      description: payload.description ?? null,
      category: payload.category,
      is_completed: false,
      completed_at: null,
      is_default: false,
      created_at: now,
      updated_at: now,
    };
    demoTasks = [task, ...demoTasks];
    return task;
  }

  const client = requireSupabase();
  const { data, error } = await client
    .from('self_care_tasks')
    .insert({
      user_id: userId,
      title: payload.title,
      description: payload.description ?? null,
      category: payload.category,
    })
    .select()
    .single();

  if (error) throw error;
  return data as SelfCareTask;
}

export async function toggleSelfCareTask(
  userId: string,
  isDemoMode: boolean,
  taskId: string,
  isCompleted: boolean
): Promise<SelfCareTask> {
  const now = new Date().toISOString();
  const completedAt = isCompleted ? now : null;
  if (isDemoMode) {
    demoTasks = demoTasks.map((t) =>
      t.id === taskId ? { ...t, is_completed: isCompleted, completed_at: completedAt, updated_at: now } : t
    );
    const updated = demoTasks.find((t) => t.id === taskId);
    if (!updated) throw new Error('Task not found');
    return updated;
  }

  const client = requireSupabase();
  const { data, error } = await client
    .from('self_care_tasks')
    .update({ is_completed: isCompleted, completed_at: completedAt, updated_at: now })
    .eq('id', taskId)
    .eq('user_id', userId)
    .select()
    .single();

  if (error) throw error;
  return data as SelfCareTask;
}

export async function deleteSelfCareTask(userId: string, isDemoMode: boolean, taskId: string): Promise<void> {
  if (isDemoMode) {
    demoTasks = demoTasks.filter((t) => t.id !== taskId);
    return;
  }
  const client = requireSupabase();
  const { error } = await client.from('self_care_tasks').delete().eq('id', taskId).eq('user_id', userId);
  if (error) throw error;
}

// ==========================================
// BREATHING SESSIONS
// ==========================================

export async function fetchBreathingSessions(userId: string, isDemoMode: boolean): Promise<BreathingSession[]> {
  if (isDemoMode) {
    return [...demoSessions];
  }
  const client = requireSupabase();
  const { data, error } = await client
    .from('breathing_sessions')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data ?? []) as BreathingSession[];
}

export async function recordBreathingSession(
  userId: string,
  isDemoMode: boolean,
  exerciseType: ExerciseType,
  durationSeconds: number
): Promise<BreathingSession> {
  const now = new Date().toISOString();
  if (isDemoMode) {
    const session: BreathingSession = {
      id: `demo-breath-${Date.now()}`,
      user_id: userId,
      exercise_type: exerciseType,
      duration_seconds: durationSeconds,
      completed: true,
      created_at: now,
    };
    demoSessions = [session, ...demoSessions];
    return session;
  }

  const client = requireSupabase();
  const { data, error } = await client
    .from('breathing_sessions')
    .insert({
      user_id: userId,
      exercise_type: exerciseType,
      duration_seconds: durationSeconds,
      completed: true,
    })
    .select()
    .single();

  if (error) throw error;
  return data as BreathingSession;
}

// ==========================================
// PROFILE & PREFERENCES & ACCOUNT MANAGEMENT
// ==========================================

export async function fetchUserPreferences(userId: string, isDemoMode: boolean): Promise<UserPreferences> {
  if (isDemoMode) return { ...demoPreferences };
  const client = requireSupabase();
  const { data, error } = await client
    .from('user_preferences')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  if (data) return data as UserPreferences;

  return {
    user_id: userId,
    language: 'en',
    theme: 'light',
    ai_analysis_consent: false,
    ai_companion_consent: false,
    reminder_enabled: false,
    reminder_time: '20:00',
    updated_at: new Date().toISOString(),
  };
}

export async function updateUserPreferences(
  userId: string,
  isDemoMode: boolean,
  updates: Partial<Omit<UserPreferences, 'user_id' | 'updated_at'>>
): Promise<UserPreferences> {
  const now = new Date().toISOString();
  if (isDemoMode) {
    demoPreferences = { ...demoPreferences, ...updates, updated_at: now };
    return demoPreferences;
  }

  const client = requireSupabase();
  const { data, error } = await client
    .from('user_preferences')
    .upsert({ user_id: userId, ...updates, updated_at: now })
    .select()
    .single();

  if (error) throw error;
  return data as UserPreferences;
}

export async function updateUserProfile(
  userId: string,
  isDemoMode: boolean,
  displayName: string
): Promise<UserProfile | null> {
  if (isDemoMode) return null;
  const client = requireSupabase();
  const { data, error } = await client
    .from('profiles')
    .update({ display_name: displayName.trim(), updated_at: new Date().toISOString() })
    .eq('id', userId)
    .select()
    .single();

  if (error) throw error;
  await client.auth.updateUser({ data: { name: displayName.trim() } });
  return data as UserProfile;
}

export async function exportAllUserData(userId: string, isDemoMode: boolean) {
  const [moods, journals, tasks, sessions, preferences] = await Promise.all([
    fetchMoodEntries(userId, isDemoMode),
    fetchJournalEntries(userId, isDemoMode),
    fetchSelfCareTasks(userId, isDemoMode),
    fetchBreathingSessions(userId, isDemoMode),
    fetchUserPreferences(userId, isDemoMode),
  ]);

  return {
    exported_at: new Date().toISOString(),
    disclaimer: 'Personal wellbeing records exported from MindGuard. Not a clinical or medical record.',
    is_demo_data: isDemoMode,
    preferences,
    mood_entries: moods,
    journal_entries: journals,
    self_care_tasks: tasks,
    breathing_sessions: sessions,
  };
}

export async function deleteAccount(isDemoMode: boolean): Promise<void> {
  if (isDemoMode) {
    demoMoods = [...DEMO_MOOD_ENTRIES];
    demoJournals = [...DEMO_JOURNAL_ENTRIES];
    demoTasks = [...DEMO_SELF_CARE_TASKS];
    demoSessions = [...DEMO_BREATHING_SESSIONS];
    return;
  }
  const client = requireSupabase();
  const { error } = await client.rpc('delete_own_account');
  if (error) throw error;
}
