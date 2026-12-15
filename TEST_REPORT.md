# MindGuard Test Report

## 1. Manual Live AI Verification Results (14 December 2026)
- **Manual Bilingual Sentiment Classification Testing:** **6/6 passed** across 3 English and 3 Bahasa Melayu demonstration samples covering `positive`, `neutral`, and `negative` sentiments. *(Correction: live Groq provenance for those six sentiment classifications was not independently confirmed at that point; source attribution has now been updated to label historical records without explicit stored provenance as `External AI (Unverified Source)`.)*
- **Live Groq Wellness Companion (`openai/gpt-oss-20b` via `/wellness-companion`):** **Passed** in both English and Bahasa Melayu with proper Markdown rendering and complete responses.

## 2. Automated Verification Results
- **TypeScript (`pnpm exec tsc --noEmit`):** **Passed** (0 errors).
- **Vitest (`pnpm test`):** **49/49 passed** (0 failed) across 9 test files (local unit/integration/static tests; live Supabase DB tests are run separately after applying `20261215000003`):
  - `src/app/__tests__/authFunctionHardening.test.ts`: **3/3 passed** (local static verification of `20261215000003_harden_auth_functions.sql`)
  - `src/app/__tests__/rateLimitSecurity.test.ts`: **3/3 passed**
  - `src/app/__tests__/authHandling.test.ts`: **4/4 passed**
  - `src/app/__tests__/groqIntegration.test.ts`: **8/8 passed** (provider config, global/per-user rate-limit config, structured JSON parsing, HTTP 401/402/403/404/429/502/503 handling, consent enforcement, historical source provenance)
  - `src/app/__tests__/companionPresentation.test.ts`: **3/3 passed**
  - `src/app/__tests__/sentimentAndStress.test.ts`: **7/7 passed** (rule-based fallback 24/24 = 100% on `SENTIMENT_EVAL_DATASET`)
  - `src/app/__tests__/comprehensive.test.ts`: **12/12 passed**
  - `src/app/__tests__/securityIsolation.test.ts`: **4/4 passed**
  - `src/app/__tests__/regressionFixes.test.ts`: **5/5 passed**
- **Playwright E2E (`pnpm exec playwright test`):** **4/4 passed** (0 failed).
- **Vite Production Build (`pnpm build`):** **Passed** (0 chunk-size warnings).
- **Total Automated Tests:** **53/53 passed** (49 Vitest + 4 Playwright E2E).
- **Production Deployment:** Deployed to Vercel (`https://mindguard-app-lilac.vercel.app`, protected by Vercel Authentication) and pushed to private GitHub (`https://github.com/ShadowKnight34/mindguard`).
