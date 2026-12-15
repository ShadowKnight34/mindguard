# MindGuard — Project Progress Tracker

**Started:** 2026-12-07  
**Mission:** Complete MindGuard into a fully functional, polished, secure, and portfolio-ready AI-Powered Early Stress Detection and Mental Health Support Platform.

---

## Phase 1 — Audit and Repair
- [ ] Install project dependencies using existing lockfile
- [ ] Inspect all source files, configurations, dependencies, routing, components, and backend functions
- [ ] Resolve dependency and compatibility issues
- [ ] Fix TypeScript errors (`tsc --noEmit`)
- [ ] Fix broken routes and components
- [ ] Identify and safely remove unused dependencies where appropriate
- [ ] Verify development server runs
- [ ] Verify production build (`pnpm build`)
- [ ] Establish clean, maintainable architecture

## Phase 2 — Real Backend and Database (Supabase)
- [ ] Replace mock authentication and browser-based mood storage with Supabase Auth & PostgreSQL
- [ ] Secure user registration, login, logout, email verification, password reset
- [ ] Persistent authenticated sessions & protected routes
- [ ] User profiles & user-specific data storage
- [ ] Loading, error, and empty states
- [ ] Database migrations & Row Level Security (RLS) policies
- [ ] Tables: `profiles`, `mood_entries`, `sentiment_analyses`, `journal_entries`, `self_care_tasks`, `breathing_sessions`, `user_preferences`, `resource_directory`
- [ ] Account deletion and personal data export
- [ ] Remove automatic sample-data generation for registered users
- [ ] Separate, clearly labelled Demo Mode with fictional data only
- [ ] Provide `.env.example` and detailed Supabase configuration instructions

## Phase 3 — AI and Natural Language Processing
- [ ] Modular AI analysis service (HuggingFace / open-source multilingual model + clearly labelled rule-based fallback)
- [ ] Positive, neutral, negative sentiment classification
- [ ] English and Bahasa Melayu support (validated) & mixed-language handling
- [ ] Emotion classification & genuine model confidence
- [ ] Negation handling, input validation, ambiguous/uncertain result handling
- [ ] API failure and timeout handling
- [ ] Server-side handling of API credentials (Supabase Edge Function)
- [ ] Explicit consent before sending private reflections to external AI providers
- [ ] Labelled evaluation dataset (English, Malay, mixed) with measured precision, recall, F1-score, confusion matrix

## Phase 4 — Early Stress Pattern Detection
- [ ] 7-day and 30-day mood trends
- [ ] Repeated negative mood detection & consecutive days of elevated self-reported stress
- [ ] Rising stress pattern detection & stressor frequency analysis
- [ ] Personalized wellbeing suggestions with clear explanations of triggers
- [ ] Avoid false alerts (multiple check-ins same day, missing data, insufficient history)
- [ ] Separate supportive workflow for concerning reflections
- [ ] Always make verified professional support resources accessible

## Phase 5 — Enhanced Daily Check-In
- [ ] 5+ mood choices, optional self-reported stress scale, energy level, sleep quality
- [ ] Stressor categories (Academic, Work, Relationships, Financial, Family, Health, Social, Personal)
- [ ] Private written reflection, optional AI sentiment analysis, consent & privacy controls
- [ ] Check-in confirmation & personalized suggestions after submission
- [ ] Edit or delete previous entries

## Phase 6 — Mood Calendar
- [ ] Interactive monthly mood calendar with color-coded indicators + accessible labels
- [ ] Month and year navigation
- [ ] Select dates to view check-in details & multiple check-in handling
- [ ] Mood statistics & check-in frequency
- [ ] Responsive mobile design using actual user database records

## Phase 7 — Advanced Wellbeing Dashboard
- [ ] Personalized greeting, latest mood, latest self-reported stress level
- [ ] 7-day and 30-day trends, mood distribution chart, stressor analysis chart, weekly average stress
- [ ] Recent journal activity & self-care task progress
- [ ] AI-generated or rule-based wellbeing insights (accurately labelled)
- [ ] Quick access to breathing exercises and support resources
- [ ] Meaningful loading and empty states (no fabricated data)

## Phase 8 — Smart Journal
- [ ] Private digital journal (CRUD)
- [ ] Search, filter, emotion tags, date filters
- [ ] Guided reflection prompts
- [ ] Optional AI sentiment analysis with explicit consent
- [ ] Private user-specific storage & journal history

## Phase 9 — Interactive Relaxation Tools (Wellness Toolkit)
- [ ] Guided breathing animation & gentle paced breathing timer
- [ ] Grounding exercise (5-4-3-2-1), guided relaxation, meditation timer
- [ ] Start, pause, resume, reset, and stop controls
- [ ] Optional session completion tracking
- [ ] Reduced-motion support & accessible instructions

## Phase 10 — Personalized Self-Care Plan
- [ ] Customizable self-care system (create, edit, complete, delete activities)
- [ ] Pre-seeded optional activities
- [ ] Progress tracking without guilt-inducing notifications or pressure

## Phase 11 — AI Wellness Companion
- [ ] Modern chat interface with conversation history & user-controlled deletion
- [ ] English and Bahasa Melayu support where available
- [ ] Clear AI disclosure, server-side API integration, explicit consent
- [ ] Safe responses to distress & escalation toward human support
- [ ] Clearly labelled guided self-help assistant fallback when AI service is unavailable

## Phase 12 — Malaysian Mental Health Support Directory
- [ ] Verified Malaysian resources (organizations, counseling, government, university including UNITEN, emergency, self-help)
- [ ] Search, category filtering, website links, click-to-call
- [ ] Verification date recorded; accessible without login

## Phase 13 — Reports and Analytics
- [ ] Weekly and monthly wellbeing reports
- [ ] Mood distribution, stress trends, frequent stressors, check-in frequency, journal & self-care stats
- [ ] Non-clinical personalized summaries
- [ ] Export data as CSV and wellbeing summary as PDF

## Phase 14 — Profile and Settings
- [ ] Profile management, display name, English/Bahasa Melayu language option
- [ ] Light and dark mode
- [ ] Opt-in notification preferences (no sensitive info on lock screen)
- [ ] Privacy controls & AI processing consent settings
- [ ] Data export & account deletion with confirmation

## Phase 15 — Professional UI/UX Improvements
- [ ] Calming purple, lavender, and teal palette, modern typography, accessible contrast
- [ ] Polished public landing page (Hero, Problem/Solution, Features, How it works, Target users, Privacy/Safety, Login/Sign-up/Try Demo)
- [ ] Consistent authenticated navigation (Dashboard, Daily Check-In, Mood Calendar, Mood History, Smart Journal, AI Companion, Wellness Toolkit, Self-Care Plan, Reports, Support Resources, Settings)
- [ ] Dark mode & mobile navigation

## Phase 16 — Security, Privacy and Responsible AI
- [ ] Auth & authorization, RLS, input validation/sanitization, server-side AI API
- [ ] Rate limiting, secure env vars, consent management, data deletion
- [ ] No sensitive reflection text in logs, no hardcoded secrets, security headers
- [ ] Privacy Policy & Terms of Use drafts

## Phase 17 — Testing and Quality Assurance
- [ ] Vitest unit/integration tests & Playwright E2E tests
- [ ] `pnpm exec tsc --noEmit`, `pnpm lint`, `pnpm test`, `pnpm build`

## Phase 18 — Deployment Preparation
- [ ] Vercel config (`vercel.json`), Supabase migrations & Edge Functions instructions
- [ ] Health check mechanism & deployment checklist

## Phase 19 — Documentation
- [ ] `README.md`
- [ ] `PROJECT_PROGRESS.md`
- [ ] `ARCHITECTURE.md`
- [ ] `AI_MODEL_DOCUMENTATION.md`
- [ ] `API_DOCUMENTATION.md`
- [ ] `DATABASE_DOCUMENTATION.md`
- [ ] `TEST_REPORT.md`
- [ ] `SECURITY_PRIVACY.md`
- [ ] `DEPLOYMENT_GUIDE.md`
- [ ] `DEMO_GUIDE.md`
- [ ] `PROJECT_REPORT.md`
