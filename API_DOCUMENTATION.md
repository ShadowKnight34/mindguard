# API Documentation

## Supabase Edge Function (`make-server-ce76f329`)
- **Entrypoint:** `supabase/functions/server/index.tsx` (`supabase/config.toml` -> `project_id = "pyfnqooldmqgwrklekjx"`).
- **Server-Side Secrets:** `AI_PROVIDER` (default `groq`), `GROQ_API_KEY`, `GROQ_MODEL` (default `openai/gpt-oss-20b`), optional legacy `HUGGINGFACE_API_KEY`.
- **Base URL:** `https://pyfnqooldmqgwrklekjx.supabase.co/functions/v1/make-server-ce76f329`

### `GET /health`
Returns configuration status only (never invokes external models or exposes credentials):
```json
{
  "status": "ok",
  "ai_provider": "groq",
  "ai_provider_configured": true,
  "sentiment_model": "openai/gpt-oss-20b",
  "companion_model": "openai/gpt-oss-20b",
  "inference_verified": false
}
```

### `POST /analyze-sentiment`
- **Headers:** `Authorization: Bearer <supabase_access_token>`, `Content-Type: application/json`
- **Body:** `{ "text": "string (3-2000 chars)", "consent": true }`
- **Response (200):** `{ "sentiment_label": "positive|neutral|negative", "confidence": null, "emotions": [], "provider": "groq", "model_used": "openai/gpt-oss-20b", "is_fallback": false }`
- **Rate Limit:** 20 requests/minute per IP. Returns `fallback_required: true` on upstream failure.

### `POST /wellness-companion`
- **Headers:** `Authorization: Bearer <supabase_access_token>`, `Content-Type: application/json`
- **Body:** `{ "message": "string (1-1000 chars)", "language": "en|ms", "consent": true }`
- **Response (200):** `{ "reply": "...", "provider": "groq", "model_used": "openai/gpt-oss-20b", "is_fallback": false }`
- **Rate Limit:** 20 requests/minute per IP. Returns `fallback_required: true` on upstream failure.
