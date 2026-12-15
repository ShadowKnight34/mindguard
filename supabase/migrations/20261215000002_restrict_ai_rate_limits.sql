-- Security Hardening for AI Rate-Limit Table & RPC
-- Migration: 20261215000002_restrict_ai_rate_limits.sql

-- 1. Restrict table access from PUBLIC, anon, and authenticated roles
REVOKE ALL ON TABLE public.ai_rate_limits FROM PUBLIC;
REVOKE ALL ON TABLE public.ai_rate_limits FROM anon;
REVOKE ALL ON TABLE public.ai_rate_limits FROM authenticated;
GRANT ALL ON TABLE public.ai_rate_limits TO service_role;

-- 2. Recreate RPC with secure search_path and strict input validation
CREATE OR REPLACE FUNCTION public.check_and_increment_rate_limit(
  p_bucket_key TEXT,
  p_max_requests INTEGER,
  p_window_seconds INTEGER DEFAULT 60
)
RETURNS TABLE(allowed BOOLEAN, current_count INTEGER, retry_after_seconds INTEGER)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_now TIMESTAMPTZ := NOW();
  v_window_start TIMESTAMPTZ;
  v_count INTEGER;
BEGIN
  IF p_bucket_key IS NULL OR length(trim(p_bucket_key)) = 0 OR length(p_bucket_key) > 200 THEN
    RAISE EXCEPTION 'Invalid p_bucket_key';
  END IF;
  IF p_max_requests IS NULL OR p_max_requests < 1 OR p_max_requests > 1000 THEN
    RAISE EXCEPTION 'Invalid p_max_requests';
  END IF;
  IF p_window_seconds IS NULL OR p_window_seconds < 1 OR p_window_seconds > 86400 THEN
    RAISE EXCEPTION 'Invalid p_window_seconds';
  END IF;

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

-- 3. Restrict RPC execution strictly to service_role
REVOKE ALL ON FUNCTION public.check_and_increment_rate_limit(TEXT, INTEGER, INTEGER) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.check_and_increment_rate_limit(TEXT, INTEGER, INTEGER) FROM anon;
REVOKE ALL ON FUNCTION public.check_and_increment_rate_limit(TEXT, INTEGER, INTEGER) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.check_and_increment_rate_limit(TEXT, INTEGER, INTEGER) TO service_role;
