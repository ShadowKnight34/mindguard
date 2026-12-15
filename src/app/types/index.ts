export type MoodLabel = 'very_low' | 'low' | 'neutral' | 'good' | 'great';

export type SentimentLabel = 'positive' | 'neutral' | 'negative' | 'uncertain';

export type LanguageCode = 'en' | 'ms';

export type ThemeMode = 'light' | 'dark' | 'system';

export interface UserProfile {
  id: string;
  email: string;
  display_name: string;
  avatar_url?: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserPreferences {
  user_id: string;
  language: LanguageCode;
  theme: ThemeMode;
  ai_analysis_consent: boolean;
  ai_companion_consent: boolean;
  reminder_enabled: boolean;
  reminder_time: string;
  updated_at: string;
}

export interface EmotionScore {
  label: string;
  score: number;
}

export interface SentimentAnalysisResult {
  id?: string;
  sentiment_label: SentimentLabel;
  confidence: number | null; // null when rule-based fallback or uncalibrated LLM
  emotions: EmotionScore[];
  provider?: string;
  model_used: string;
  is_fallback: boolean;
  language_detected: 'en' | 'ms' | 'mixed' | 'unknown';
  explanation?: string;
  created_at?: string;
}

export interface MoodEntry {
  id: string;
  user_id: string;
  mood_score: number; // 1 to 5
  mood_label: MoodLabel;
  stress_level: number | null; // 1 to 10 (optional)
  energy_level: number | null; // 1 to 5 (optional)
  sleep_quality: number | null; // 1 to 5 (optional)
  stressors: string[];
  reflection: string | null;
  ai_consent_given: boolean;
  sentiment?: SentimentAnalysisResult | null;
  created_at: string;
  updated_at: string;
}

export interface JournalEntry {
  id: string;
  user_id: string;
  title: string;
  content: string;
  prompt_used: string | null;
  emotion_tags: string[];
  ai_consent_given: boolean;
  sentiment?: SentimentAnalysisResult | null;
  created_at: string;
  updated_at: string;
}

export interface SelfCareTask {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  category: string;
  is_completed: boolean;
  completed_at: string | null;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export type ExerciseType =
  | 'box_breathing'
  | '478_breathing'
  | 'grounding_54321'
  | 'guided_relaxation'
  | 'meditation';

export interface BreathingSession {
  id: string;
  user_id: string;
  exercise_type: ExerciseType;
  duration_seconds: number;
  completed: boolean;
  created_at: string;
}

export interface ResourceItem {
  id: string;
  name: string;
  category: 'emergency' | 'government' | 'organization' | 'university' | 'counseling' | 'self_help';
  description: string;
  phone?: string | null;
  website?: string | null;
  hours?: string | null;
  location?: string | null;
  is_emergency: boolean;
  is_verified: boolean;
  verified_at: string | null;
}

export interface StressInsight {
  id: string;
  type: 'info' | 'pattern' | 'supportive';
  title: string;
  description: string;
  triggerExplanation: string;
  suggestions: string[];
  showSupportResources: boolean;
}
