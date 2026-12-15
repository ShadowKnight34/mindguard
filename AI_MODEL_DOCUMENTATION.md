# AI Model & NLP Documentation

## 1. Migration Rationale (Hugging Face -> Groq Free Tier)
Hugging Face Inference Providers returned `HTTP 402 Payment Required` on authenticated requests. To keep MindGuard free-tier compatible without paid credits, live AI inference was migrated to the **Groq API** (`https://api.groq.com/openai/v1/chat/completions`) using `openai/gpt-oss-20b` by default (`AI_PROVIDER=groq`). Hugging Face remains available only if explicitly configured (`AI_PROVIDER=huggingface`), never as an automatic paid fallback.

## 2. Model Architecture & Endpoints
- **Default Provider (`AI_PROVIDER=groq`):**
  - **Sentiment Classification:** `openai/gpt-oss-20b` (structured JSON `{"sentiment_label":"positive|neutral|negative"}`, `temperature: 0`, `max_tokens: 60`, `confidence: null` so uncalibrated LLM outputs are never represented as statistical probabilities).
  - **Wellness Companion:** `openai/gpt-oss-20b` (non-clinical English & Bahasa Melayu support, `max_tokens: 220`, external tools/browsing/code execution disabled).
- **Rule-Based Fallback (Client-Side):** `rule-based-multilingual-fallback` in `src/app/services/sentimentAnalysis.ts` supporting English, Bahasa Melayu, mixed-language tokenization, negation, and ambiguous input (`uncertain`).

## 3. Measured Evaluation Results
- **Rule-Based Fallback (24-Sample Synthetic Dataset, `pnpm test`):**
  - Accuracy: **100% (24/24)** (`positive`: P=1.000/R=1.000/F1=1.000; `neutral`: P=1.000/R=1.000/F1=1.000; `negative`: P=1.000/R=1.000/F1=1.000).
- **Live Groq Model Evaluation:** Not yet executed against a live deployed `GROQ_API_KEY` in this session; fallback metrics must **not** be reused as live Groq model metrics.

## 4. Free-Tier Quotas, Privacy & Limitations
- Edge Function enforces 20 RPM rate limiting per IP, 14s total deadline, and bounded retries (never retrying HTTP 401/402/403/404).
- Submitted reflections are wrapped as delimited data (`<<<REFLECTION_START>>> ... <<<REFLECTION_END>>>`) and never logged.
- External processing occurs only with explicit user consent. Do not enable processing of real sensitive wellbeing data until applicable provider terms, retention controls, and PDPA obligations are reviewed.
