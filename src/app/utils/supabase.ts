import { createClient, type SupabaseClient, type Session, type User } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const EMAIL_COOLDOWN_SECONDS = 60;

export class AuthServiceError extends Error {
  public readonly isRateLimit: boolean;
  public readonly code?: string;
  public readonly status?: number;

  constructor(message: string, options?: { isRateLimit?: boolean; code?: string; status?: number }) {
    super(message);
    this.name = 'AuthServiceError';
    this.isRateLimit = Boolean(options?.isRateLimit);
    this.code = options?.code;
    this.status = options?.status;
  }
}

export function formatAuthError(err: unknown): AuthServiceError {
  if (err instanceof AuthServiceError) return err;

  const raw = err as { message?: string; code?: string; status?: number } | null;
  const message = raw?.message || (err instanceof Error ? err.message : 'Authentication request failed.');
  const code = raw?.code;
  const status = raw?.status;
  const lower = message.toLowerCase();

  const isRateLimit =
    status === 429 ||
    code === 'over_email_send_rate_limit' ||
    code === 'over_request_rate_limit' ||
    lower.includes('email rate limit exceeded') ||
    lower.includes('over_email_send_rate_limit') ||
    lower.includes('rate limit') ||
    lower.includes('too many requests');

  if (isRateLimit) {
    return new AuthServiceError(
      'The verification email limit has been temporarily reached. Supabase limits how many emails can be sent in a short period. Please wait a few minutes before trying again, or sign in if you already have an account.',
      { isRateLimit: true, code: code ?? 'over_email_send_rate_limit', status: status ?? 429 }
    );
  }

  if (lower.includes('email not confirmed')) {
    return new AuthServiceError(
      'Please verify your email address before signing in. Check your inbox (and spam folder) for the confirmation link.',
      { isRateLimit: false, code, status }
    );
  }

  if (lower.includes('invalid login credentials')) {
    return new AuthServiceError('Invalid email or password. Please check your credentials and try again.', {
      isRateLimit: false,
      code,
      status,
    });
  }

  if (lower.includes('user already registered')) {
    return new AuthServiceError('An account with this email already exists. Please sign in instead.', {
      isRateLimit: false,
      code,
      status,
    });
  }

  return new AuthServiceError(message, { isRateLimit: false, code, status });
}

export function isSupabaseConfigured(): boolean {
  return Boolean(
    supabaseUrl &&
      supabaseAnonKey &&
      supabaseUrl.startsWith('http') &&
      !supabaseUrl.includes('your-project-id') &&
      !supabaseAnonKey.includes('your-supabase-anon-key')
  );
}

export const supabase: SupabaseClient | null = isSupabaseConfigured()
  ? createClient(supabaseUrl!, supabaseAnonKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export async function getSession(): Promise<Session | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getSession();
  if (error) throw formatAuthError(error);
  return data.session;
}

export async function signIn(email: string, password: string) {
  if (!supabase) {
    throw new AuthServiceError(
      'Supabase is not configured. Please add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local, or use Demo Mode.'
    );
  }
  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });
  if (error) throw formatAuthError(error);
  return data;
}

export async function signUp(email: string, password: string, name: string) {
  if (!supabase) {
    throw new AuthServiceError(
      'Supabase is not configured. Please add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local, or use Demo Mode.'
    );
  }
  const { data, error } = await supabase.auth.signUp({
    email: email.trim().toLowerCase(),
    password,
    options: {
      data: { name: name.trim() },
      emailRedirectTo: `${window.location.origin}/login`,
    },
  });
  if (error) throw formatAuthError(error);
  return data;
}

export async function resendVerificationEmail(email: string) {
  if (!supabase) {
    throw new AuthServiceError('Supabase is not configured.');
  }
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: email.trim().toLowerCase(),
    options: {
      emailRedirectTo: `${window.location.origin}/login`,
    },
  });
  if (error) throw formatAuthError(error);
}

export async function signOut() {
  if (!supabase) return;
  const { error } = await supabase.auth.signOut();
  if (error) throw formatAuthError(error);
}

export async function resetPasswordForEmail(email: string) {
  if (!supabase) {
    throw new AuthServiceError('Supabase is not configured. Password reset requires a live Supabase project.');
  }
  const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
    redirectTo: `${window.location.origin}/reset-password`,
  });
  if (error) throw formatAuthError(error);
}

export async function updatePassword(newPassword: string) {
  if (!supabase) {
    throw new AuthServiceError('Supabase is not configured.');
  }
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw formatAuthError(error);
}

export function getDisplayName(user: User | null, isDemoMode = false): string {
  if (isDemoMode) return 'Demo Student';
  if (!user) return 'Guest';
  const metaName = user.user_metadata?.name;
  if (typeof metaName === 'string' && metaName.trim()) return metaName.trim();
  return user.email?.split('@')[0] || 'Student';
}

export function getCooldownRemaining(key: string): number {
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return 0;
    const expiresAt = Number(raw);
    if (!Number.isFinite(expiresAt)) return 0;
    return Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
  } catch {
    return 0;
  }
}

export function startCooldown(key: string, seconds = EMAIL_COOLDOWN_SECONDS): number {
  try {
    const expiresAt = Date.now() + seconds * 1000;
    sessionStorage.setItem(key, String(expiresAt));
  } catch {
    // Ignore storage errors in restricted environments
  }
  return seconds;
}
