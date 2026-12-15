# Database Documentation

## Tables (PostgreSQL + Row Level Security)
Defined in `supabase/migrations/20261207000001_initial_schema.sql`:
1. `profiles` — User display name and email, auto-created via `handle_new_user()` trigger.
2. `user_preferences` — Language (`en`/`ms`), theme (`light`/`dark`/`system`), AI consent flags, reminder preferences.
3. `mood_entries` — Mood score (1–5), mood label, optional stress (1–10), energy (1–5), sleep (1–5), stressors, reflection.
4. `sentiment_analyses` — Linked sentiment results with model name and fallback flag.
5. `journal_entries` — Private journal title, content, prompt, emotion tags.
6. `self_care_tasks` — Customizable self-care activities and completion timestamps.
7. `breathing_sessions` — Completed relaxation/breathing exercise logs.
8. `resource_directory` — Publicly readable Malaysian mental health support directory.

All user tables enforce `auth.uid() = user_id` (or `id`) via PostgreSQL Row Level Security (RLS).
