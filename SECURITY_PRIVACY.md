# Security, Privacy & Responsible AI

- **Authentication:** Supabase Auth (no plaintext passwords, no localStorage mock auth).
- **Database Isolation:** Row Level Security (RLS) on all user tables (`auth.uid() = user_id`).
- **Server-Side AI:** `HUGGINGFACE_API_KEY` is stored only in Supabase Edge Function secrets, never in `VITE_*` client variables.
- **No Sensitive Logging:** User reflection text is never logged in Edge Function or client logs.
- **Consent & Ownership:** Explicit opt-in for AI analysis; JSON/CSV export and `delete_own_account()` RPC for full data deletion.
- **Pre-Production Reviews Needed:** Before accepting real users, complete institutional ethics/privacy review, PDPA (Malaysia) compliance review, and clinical safety sign-off.
