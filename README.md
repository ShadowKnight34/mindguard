# MindGuard — AI-Powered Early Stress Detection & Mental Health Support Platform

MindGuard is a full-stack student wellbeing platform built with **React, TypeScript, Vite, Tailwind CSS, shadcn/ui, Recharts, Supabase (Auth + PostgreSQL + RLS + Edge Functions)**, and **multilingual AI/NLP** (Groq `openai/gpt-oss-20b` + rule-based English & Bahasa Melayu fallback).

- **GitHub Repository (Private):** https://github.com/ShadowKnight34/mindguard
- **Vercel Production URL:** https://mindguard-app-lilac.vercel.app

> **Disclaimer:** MindGuard is a personal wellbeing and early stress awareness tool. It does **not** diagnose mental illnesses, replace professional care, or provide emergency monitoring.

## Key Features
- **Public Landing Page & Demo Mode:** Interactive Demo Mode with fictional sample data, completely isolated from real user accounts.
- **Secure Authentication (Supabase Auth):** Email/password registration, login, email verification, password reset, and protected routes.
- **Enhanced Daily Check-In:** 5 mood choices, optional stress (1–10), energy (1–5), sleep (1–5), 8 stressor categories, private reflection, and opt-in AI sentiment analysis.
- **Early Stress Pattern Detection:** 7-day & 30-day trends, same-day aggregation to prevent false alerts, consecutive high-stress detection, repeated low-mood detection, and supportive outreach workflows.
- **Interactive Mood Calendar & History:** Monthly calendar with accessible labels, multi-check-in support, and entry deletion.
- **Smart Journal:** Private CRUD journal with guided prompts, emotion tags, search, and opt-in sentiment analysis.
- **Wellness Toolkit & Self-Care Plan:** Box Breathing, 4-7-8 Breathing, 5-4-3-2-1 Grounding, Meditation Timer, and customizable self-care tasks.
- **Malaysian Mental Health Support Directory:** Verified Malaysian hotlines (Befrienders KL, Talian Kasih 15999, HEAL 15555, MIASA) accessible without login.
- **Reports & Settings:** CSV/JSON data export, printable PDF summary, Light/Dark mode, and account deletion.

## Quick Start
```bash
pnpm install
cp .env.example .env.local
# Add your VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local
pnpm dev
```

## Verification Commands
```bash
pnpm exec tsc --noEmit
pnpm test
pnpm build
```
