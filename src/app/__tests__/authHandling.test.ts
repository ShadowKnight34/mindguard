import { describe, it, expect, beforeEach } from 'vitest';
import {
  formatAuthError,
  AuthServiceError,
  getCooldownRemaining,
  startCooldown,
  signOut,
} from '../utils/supabase';

describe('Authentication Error Handling & Cooldowns', () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    Object.defineProperty(globalThis, 'sessionStorage', {
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
        removeItem: (k: string) => store.delete(k),
      },
      configurable: true,
    });
  });

  it('handles HTTP 429 and over_email_send_rate_limit gracefully', () => {
    const byStatus = formatAuthError({ status: 429, message: 'Too many requests' });
    expect(byStatus).toBeInstanceOf(AuthServiceError);
    expect(byStatus.isRateLimit).toBe(true);
    expect(byStatus.message).toContain('verification email limit');

    const byCode = formatAuthError({ code: 'over_email_send_rate_limit', message: 'email rate limit exceeded' });
    expect(byCode.isRateLimit).toBe(true);
    expect(byCode.code).toBe('over_email_send_rate_limit');

    const byMsg = formatAuthError(new Error('email rate limit exceeded'));
    expect(byMsg.isRateLimit).toBe(true);
  });

  it('maps unverified email, invalid credentials, and duplicate user errors to clear messages', () => {
    expect(formatAuthError({ message: 'Email not confirmed' }).message).toContain('verify your email');
    expect(formatAuthError({ message: 'Invalid login credentials' }).message).toContain('Invalid email or password');
    expect(formatAuthError({ message: 'User already registered' }).message).toContain('already exists');
  });

  it('tracks verification resend cooldowns accurately', () => {
    expect(getCooldownRemaining('test_cooldown')).toBe(0);
    const set = startCooldown('test_cooldown', 60);
    expect(set).toBe(60);
    const remaining = getCooldownRemaining('test_cooldown');
    expect(remaining).toBeGreaterThan(0);
    expect(remaining).toBeLessThanOrEqual(60);
  });

  it('signOut resolves cleanly without throwing when Supabase client is unconfigured', async () => {
    await expect(signOut()).resolves.toBeUndefined();
  });
});
