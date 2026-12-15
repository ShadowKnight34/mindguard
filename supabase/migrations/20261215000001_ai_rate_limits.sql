-- Persistent Atomic Rate Limiting for Shared AI Provider Quotas
-- Migration: 20261215000001_ai_rate_limits.sql

CREATE TABLE IF NOT EXISTS public.ai_rate_limits (
  bucket_key TEXT PRIMARY KEY,
  window_start TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  request_count INTEGER NOT NULL DEFAULT 1
);

ALTER TABLE public.ai_rate_limits ENABLE ROW LEVEL SECURITY;

-- Atomically checks and increments a fixed-window rate limit counter.
-- Returns allowed=true if under p_max_requests, or allowed=false with retry_after_seconds.
CREATE OR REPLACE FUNCTION public.check_and_increment_rate_limit(
  p_bucket_key TEXT,
  p_max_requests INTEGER,
  p_window_seconds INTEGER DEFAULT 60
)
RETURNS TABLE(allowed BOOLEAN, current_count INTEGER, retry_after_seconds INTEGER)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_now TIMESTAMPTZ := NOW();
  v_window_start TIMESTAMPTZ;
  v_count INTEGER;
BEGIN
  INSERT INTO public.ai_rate_limits (bucket_key, window_start, request_count)
  VALUES (p_bucket_key, v_now, 1)
  ON CONFLICT (bucket_key) DO UPDATE
  SET
    window_start = CASE
      WHEN public.ai_rate_limits.window_start + make_interval(secs => p_window_seconds) <= v_now
      THEN v_now
      ELSE public.ai_rate_limits.window_start
    END,
    request_count = CASE
      WHEN public.ai_rate_limits.window_start + make_interval(secs => p_window_seconds) <= v_now
      THEN 1
      ELSE public.ai_rate_limits.request_count + 1
    END
  RETURNING ai_rate_limits.window_start, ai_rate_limits.request_count
  INTO v_window_start, v_count;

  IF v_count > p_max_requests THEN
    RETURN QUERY SELECT
      FALSE,
      v_count,
      GREATEST(1, CEIL(EXTRACT(EPOCH FROM (v_window_start + make_interval(secs => p_window_seconds) - v_now)))::INTEGER);
  ELSE
    RETURN QUERY SELECT TRUE, v_count, 0;
  END IF;
END;
$$;
