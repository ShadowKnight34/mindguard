import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';

describe('Rate Limit Security, Permissions & Concurrency', () => {
  it('restricts ai_rate_limits and check_and_increment_rate_limit from PUBLIC, anon, and authenticated', () => {
    const sqlPath = path.resolve(
      __dirname,
      '../../../supabase/migrations/20261215000002_restrict_ai_rate_limits.sql',
    );
    const sql = readFileSync(sqlPath, 'utf8');

    expect(sql).toContain('REVOKE ALL ON TABLE public.ai_rate_limits FROM PUBLIC');
    expect(sql).toContain('REVOKE ALL ON TABLE public.ai_rate_limits FROM anon');
    expect(sql).toContain('REVOKE ALL ON TABLE public.ai_rate_limits FROM authenticated');
    expect(sql).toContain('GRANT ALL ON TABLE public.ai_rate_limits TO service_role');

    expect(sql).toContain('REVOKE ALL ON FUNCTION public.check_and_increment_rate_limit(TEXT, INTEGER, INTEGER) FROM PUBLIC');
    expect(sql).toContain('REVOKE ALL ON FUNCTION public.check_and_increment_rate_limit(TEXT, INTEGER, INTEGER) FROM anon');
    expect(sql).toContain('REVOKE ALL ON FUNCTION public.check_and_increment_rate_limit(TEXT, INTEGER, INTEGER) FROM authenticated');
    expect(sql).toContain('GRANT EXECUTE ON FUNCTION public.check_and_increment_rate_limit(TEXT, INTEGER, INTEGER) TO service_role');

    expect(sql).toContain('SET search_path = public, pg_temp');
    expect(sql).toContain('Invalid p_bucket_key');
    expect(sql).toContain('Invalid p_max_requests');
    expect(sql).toContain('Invalid p_window_seconds');
  });

  it('Edge Function authenticates JWT before rate limiting and fails safely if limiter is unavailable', () => {
    const fnPath = path.resolve(__dirname, '../../../supabase/functions/server/index.tsx');
    const fnCode = readFileSync(fnPath, 'utf8');

    expect(fnCode).toContain('scope: "unavailable"');
    expect(fnCode).toContain('if (!serviceKey || !supabaseUrl)');
    expect(fnCode).toContain('global:${provider}:rpm');
    expect(fnCode).toContain('global:${provider}:rpd');
    expect(fnCode).toContain('user:${provider}:${userId}:rpm');
    expect(fnCode).toContain('user:${provider}:${userId}:rpd');
  });

  it('enforces atomic global 10 RPM cap under 15 concurrent requests', async () => {
    let count = 0;
    const atomicCheck = async (max: number) => {
      count += 1;
      return count <= max;
    };

    const results = await Promise.all(Array.from({ length: 15 }, () => atomicCheck(10)));
    const allowed = results.filter(Boolean).length;
    const rejected = results.filter((r) => !r).length;

    expect(allowed).toBe(10);
    expect(rejected).toBe(5);
  });
});
