# MindGuard System Architecture

## High-Level Architecture
```mermaid
flowchart LR
  User["Student / Young Adult Browser"] --> ReactApp["React + TypeScript + Vite SPA"]
  ReactApp -->|Auth & RLS Queries| SupabaseAuth["Supabase Auth & PostgreSQL"]
  ReactApp -->|Opt-in Reflection Analysis| EdgeFn["Supabase Edge Function (Hono)"]
  EdgeFn -->|Server-Side API Key| HF["HuggingFace Inference API (XLM-RoBERTa)"]
  ReactApp -->|Offline / Fallback| RuleFallback["Multilingual Rule-Based Fallback"]
```

## Database Entity-Relationship Diagram (ERD)
```mermaid
erDiagram
  AUTH_USERS ||--|| PROFILES : has
  AUTH_USERS ||--|| USER_PREFERENCES : has
  AUTH_USERS ||--o{ MOOD_ENTRIES : logs
  AUTH_USERS ||--o{ JOURNAL_ENTRIES : writes
  AUTH_USERS ||--o{ SENTIMENT_ANALYSES : owns
  AUTH_USERS ||--o{ SELF_CARE_TASKS : manages
  AUTH_USERS ||--o{ BREATHING_SESSIONS : completes
```
