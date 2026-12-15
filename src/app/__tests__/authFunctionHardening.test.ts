import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';

describe('Local Migration Verification: Auth Function Hardening (Static / Non-Live)', () => {
  const sqlPath = path.resolve(
    __dirname,
    '../../../supabase/migrations/20261215000003_harden_auth_functions.sql',
  );
  const sql = readFileSync(sqlPath, 'utf8');

  it('wraps migration in an explicit transaction', () => {
    expect(sql).toContain('BEGIN;');
    expect(sql).toContain('COMMIT;');
  });

  it('hardens handle_new_user() with SET search_path = \'\', qualified references, and revoked EXECUTE', () => {
    expect(sql).toContain("SET search_path = ''");
    expect(sql).toContain('public.profiles');
    expect(sql).toContain('public.user_preferences');
    expect(sql).toContain('pg_catalog.split_part');
    expect(sql).toContain('REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC');
    expect(sql).toContain('REVOKE ALL ON FUNCTION public.handle_new_user() FROM anon');
    expect(sql).toContain('REVOKE ALL ON FUNCTION public.handle_new_user() FROM authenticated');
    expect(sql).toContain('GRANT EXECUTE ON FUNCTION public.handle_new_user() TO service_role');
  });

  it('hardens delete_own_account() with auth.uid() null check and restricts EXECUTE to authenticated + service_role', () => {
    expect(sql).toContain('IF v_uid IS NULL THEN');
    expect(sql).toContain("RAISE EXCEPTION 'Not authenticated'");
    expect(sql).toContain('DELETE FROM auth.users WHERE id = v_uid');
    expect(sql).toContain('REVOKE ALL ON FUNCTION public.delete_own_account() FROM PUBLIC');
    expect(sql).toContain('REVOKE ALL ON FUNCTION public.delete_own_account() FROM anon');
    expect(sql).toContain('GRANT EXECUTE ON FUNCTION public.delete_own_account() TO authenticated');
    expect(sql).toContain('GRANT EXECUTE ON FUNCTION public.delete_own_account() TO service_role');
  });
});
