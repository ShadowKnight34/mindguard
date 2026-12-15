import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { Brain, Mail, Lock, AlertCircle, Sparkles, Clock, Loader2 } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Alert, AlertDescription } from './ui/alert';
import {
  signIn,
  resetPasswordForEmail,
  formatAuthError,
  getCooldownRemaining,
  startCooldown,
  EMAIL_COOLDOWN_SECONDS,
} from '../utils/supabase';
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'sonner';

const RESET_COOLDOWN_KEY = 'mindguard_reset_cooldown';

export function Login() {
  const navigate = useNavigate();
  const { enterDemoMode, isConfigured } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [error, setError] = useState<{ message: string; isRateLimit: boolean } | null>(null);
  const [resetSent, setResetSent] = useState(false);
  const [resetCooldown, setResetCooldown] = useState(() => getCooldownRemaining(RESET_COOLDOWN_KEY));

  useEffect(() => {
    if (resetCooldown <= 0) return;
    const timer = setInterval(() => {
      setResetCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resetCooldown]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError(null);
    setLoading(true);
    try {
      await signIn(email, password);
      toast.success('Welcome back to MindGuard');
      navigate('/dashboard');
    } catch (err) {
      const parsed = formatAuthError(err);
      setError({ message: parsed.message, isRateLimit: parsed.isRateLimit });
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (resetLoading || resetCooldown > 0) return;
    if (!email.trim()) {
      setError({
        message: 'Please enter your email address first to receive a password reset link.',
        isRateLimit: false,
      });
      return;
    }
    setError(null);
    setResetLoading(true);
    try {
      await resetPasswordForEmail(email);
      setResetSent(true);
      setResetCooldown(startCooldown(RESET_COOLDOWN_KEY, EMAIL_COOLDOWN_SECONDS));
      toast.success('Password reset email sent. Please check your inbox.');
    } catch (err) {
      const parsed = formatAuthError(err);
      setError({ message: parsed.message, isRateLimit: parsed.isRateLimit });
      if (parsed.isRateLimit) {
        setResetCooldown(startCooldown(RESET_COOLDOWN_KEY, EMAIL_COOLDOWN_SECONDS));
      }
    } finally {
      setResetLoading(false);
    }
  };

  const handleDemo = () => {
    enterDemoMode();
    toast.info('Entered Demo Mode with fictional sample data');
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 via-white to-teal-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 p-4">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <div className="bg-gradient-to-br from-purple-600 to-teal-500 p-2.5 rounded-xl shadow-sm">
              <Brain className="w-7 h-7 text-white" />
            </div>
            <span className="font-bold text-2xl text-slate-900 dark:text-white">MindGuard</span>
          </Link>
        </div>

        <Card className="border-purple-100 dark:border-slate-800 shadow-lg">
          <CardHeader>
            <CardTitle className="text-2xl">Welcome back</CardTitle>
            <CardDescription>Sign in to access your private wellbeing dashboard</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {!isConfigured && (
              <Alert className="bg-slate-100 text-slate-900 border-slate-300 dark:bg-slate-800/80 dark:text-slate-100 dark:border-slate-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <AlertDescription className="text-xs">
                  Supabase is not configured in <code>.env.local</code> yet. You can explore all features using{' '}
                  <strong>Demo Mode</strong> below.
                </AlertDescription>
              </Alert>
            )}

            {error && (
              <Alert
                role="alert"
                className={
                  error.isRateLimit
                    ? 'bg-amber-50 text-amber-950 border-amber-300 dark:bg-amber-950/80 dark:text-amber-100 dark:border-amber-700'
                    : 'bg-rose-50 text-rose-950 border-rose-300 dark:bg-rose-950/80 dark:text-rose-100 dark:border-rose-700'
                }
              >
                {error.isRateLimit ? (
                  <Clock className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-700 dark:text-rose-300" />
                )}
                <AlertDescription className="text-sm font-medium leading-relaxed">
                  {error.message}
                </AlertDescription>
              </Alert>
            )}

            {resetSent && (
              <Alert className="bg-teal-50 text-teal-950 border-teal-300 dark:bg-teal-950/80 dark:text-teal-100 dark:border-teal-700">
                <AlertDescription className="text-sm">
                  If an account exists for <strong>{email}</strong>, a password reset link has been sent.
                </AlertDescription>
              </Alert>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                  <Input
                    id="email"
                    type="email"
                    required
                    disabled={loading}
                    placeholder="you@university.edu.my"
                    className="pl-9"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  <button
                    type="button"
                    disabled={resetLoading || resetCooldown > 0}
                    onClick={handleForgotPassword}
                    className="text-xs text-purple-600 hover:underline dark:text-purple-400 disabled:opacity-50"
                  >
                    {resetLoading
                      ? 'Sending...'
                      : resetCooldown > 0
                      ? `Reset in ${resetCooldown}s`
                      : 'Forgot password?'}
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                  <Input
                    id="password"
                    type="password"
                    required
                    disabled={loading}
                    placeholder="••••••••"
                    className="pl-9"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                </div>
              </div>

              <Button type="submit" className="w-full bg-purple-600 hover:bg-purple-700 text-white" disabled={loading}>
                {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                {loading ? 'Signing in...' : 'Sign In'}
              </Button>
            </form>

            <div className="relative my-4">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-slate-200 dark:border-slate-700" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-white dark:bg-slate-900 px-2 text-slate-500">Or</span>
              </div>
            </div>

            <Button type="button" variant="outline" className="w-full" onClick={handleDemo}>
              <Sparkles className="w-4 h-4 mr-2 text-teal-600" />
              Try Demo Mode (Fictional Data)
            </Button>

            <p className="text-center text-sm text-slate-600 dark:text-slate-400">
              Don&apos;t have an account?{' '}
              <Link to="/signup" className="text-purple-600 font-medium hover:underline dark:text-purple-400">
                Sign up
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
