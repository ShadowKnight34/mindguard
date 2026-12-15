import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { Brain, Mail, Lock, User, AlertCircle, CheckCircle2, Clock, Loader2, RefreshCw } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Alert, AlertDescription } from './ui/alert';
import {
  signUp,
  resendVerificationEmail,
  formatAuthError,
  getCooldownRemaining,
  startCooldown,
  EMAIL_COOLDOWN_SECONDS,
} from '../utils/supabase';
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'sonner';

const SIGNUP_COOLDOWN_KEY = 'mindguard_signup_cooldown';

export function SignUp() {
  const navigate = useNavigate();
  const { enterDemoMode, isConfigured } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<{ message: string; isRateLimit: boolean } | null>(null);
  const [verificationSent, setVerificationSent] = useState(false);
  const [cooldown, setCooldown] = useState(() => getCooldownRemaining(SIGNUP_COOLDOWN_KEY));

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (loading || cooldown > 0) return;

    setError(null);
    if (password.length < 8) {
      setError({ message: 'Password must be at least 8 characters long.', isRateLimit: false });
      return;
    }

    setLoading(true);
    try {
      const data = await signUp(email, password, name);
      if (data.session) {
        toast.success('Account created! Welcome to MindGuard.');
        navigate('/dashboard');
      } else {
        setVerificationSent(true);
        setCooldown(startCooldown(SIGNUP_COOLDOWN_KEY, EMAIL_COOLDOWN_SECONDS));
        toast.success('Verification email sent!');
      }
    } catch (err) {
      const parsed = formatAuthError(err);
      setError({ message: parsed.message, isRateLimit: parsed.isRateLimit });
      if (parsed.isRateLimit) {
        setCooldown(startCooldown(SIGNUP_COOLDOWN_KEY, EMAIL_COOLDOWN_SECONDS));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (resending || cooldown > 0 || !email.trim()) return;
    setError(null);
    setResending(true);
    try {
      await resendVerificationEmail(email);
      setCooldown(startCooldown(SIGNUP_COOLDOWN_KEY, EMAIL_COOLDOWN_SECONDS));
      toast.success('Verification email resent! Please check your inbox and spam folder.');
    } catch (err) {
      const parsed = formatAuthError(err);
      setError({ message: parsed.message, isRateLimit: parsed.isRateLimit });
      if (parsed.isRateLimit) {
        setCooldown(startCooldown(SIGNUP_COOLDOWN_KEY, EMAIL_COOLDOWN_SECONDS));
      }
    } finally {
      setResending(false);
    }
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
            <CardTitle className="text-2xl">Create your account</CardTitle>
            <CardDescription>Start tracking your emotional wellbeing privately</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {!isConfigured && (
              <Alert className="bg-slate-100 text-slate-900 border-slate-300 dark:bg-slate-800/80 dark:text-slate-100 dark:border-slate-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <AlertDescription className="text-xs">
                  Supabase is not configured yet. You can{' '}
                  <button
                    type="button"
                    onClick={() => {
                      enterDemoMode();
                      navigate('/dashboard');
                    }}
                    className="underline font-semibold"
                  >
                    try Demo Mode
                  </button>{' '}
                  without an account.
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
                  {cooldown > 0 && (
                    <span className="block mt-1 text-xs opacity-90">
                      Please wait {cooldown}s before requesting another verification email.
                    </span>
                  )}
                </AlertDescription>
              </Alert>
            )}

            {verificationSent ? (
              <div className="p-5 rounded-xl bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 space-y-3 text-center">
                <CheckCircle2 className="w-9 h-9 text-teal-600 dark:text-teal-400 mx-auto" />
                <h3 className="font-semibold text-slate-900 dark:text-slate-100">Check your email</h3>
                <p className="text-sm text-slate-700 dark:text-slate-300">
                  We sent a verification link to <strong>{email}</strong>. Please verify your email before signing in.
                </p>
                <div className="flex flex-col sm:flex-row gap-2 justify-center pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={resending || cooldown > 0}
                    onClick={handleResend}
                  >
                    {resending ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <RefreshCw className="w-4 h-4 mr-2" />
                    )}
                    {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend Verification Email'}
                  </Button>
                  <Button onClick={() => navigate('/login')} className="bg-purple-600 hover:bg-purple-700 text-white">
                    Go to Login
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Display Name</Label>
                  <div className="relative">
                    <User className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                    <Input
                      id="name"
                      required
                      disabled={loading}
                      placeholder="Your name"
                      className="pl-9"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                </div>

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
                  <Label htmlFor="password">Password (min. 8 characters)</Label>
                  <div className="relative">
                    <Lock className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                    <Input
                      id="password"
                      type="password"
                      required
                      disabled={loading}
                      minLength={8}
                      placeholder="••••••••"
                      className="pl-9"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full bg-purple-600 hover:bg-purple-700 text-white"
                  disabled={loading || cooldown > 0}
                >
                  {loading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  {loading
                    ? 'Creating account...'
                    : cooldown > 0
                    ? `Please wait (${cooldown}s)`
                    : 'Create Account'}
                </Button>
              </form>
            )}

            <p className="text-center text-sm text-slate-600 dark:text-slate-400">
              Already have an account?{' '}
              <Link to="/login" className="text-purple-600 font-medium hover:underline dark:text-purple-400">
                Sign in
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
