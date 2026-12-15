import { Link, useNavigate } from 'react-router';
import {
  Brain,
  ShieldCheck,
  Sparkles,
  CalendarDays,
  HeartHandshake,
  TrendingUp,
  Lock,
  ArrowRight,
  CheckCircle2,
  PhoneCall,
} from 'lucide-react';
import { Button } from './ui/button';
import { Card, CardContent } from './ui/card';
import { useAuth } from '../contexts/AuthContext';

export function Landing() {
  const { user, enterDemoMode } = useAuth();
  const navigate = useNavigate();

  const handleDemo = () => {
    enterDemoMode();
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-purple-50 via-white to-teal-50/40 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 text-slate-900 dark:text-slate-100">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 border-b border-purple-100/80 dark:border-slate-800 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="bg-gradient-to-br from-purple-600 to-teal-500 p-2 rounded-xl shadow-sm">
              <Brain className="w-6 h-6 text-white" />
            </div>
            <div>
              <span className="font-bold text-xl tracking-tight">MindGuard</span>
              <span className="hidden sm:inline-block ml-2 text-xs font-medium px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300">
                Wellbeing Platform
              </span>
            </div>
          </Link>

          <nav className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/resources"
              className="text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-purple-600 px-3 py-2 rounded-lg"
            >
              Support Resources
            </Link>
            {user ? (
              <Button onClick={() => navigate('/dashboard')} className="bg-purple-600 hover:bg-purple-700 text-white">
                Go to Dashboard
              </Button>
            ) : (
              <>
                <Button variant="ghost" onClick={() => navigate('/login')}>
                  Log In
                </Button>
                <Button onClick={() => navigate('/signup')} className="bg-purple-600 hover:bg-purple-700 text-white">
                  Sign Up
                </Button>
              </>
            )}
          </nav>
        </div>
      </header>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-20 text-center">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-purple-100/80 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 text-sm font-medium mb-6">
          <Sparkles className="w-4 h-4" />
          Early Stress Detection &amp; Mental Wellbeing Support for Students
        </div>

        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight max-w-4xl mx-auto leading-tight">
          Understand your stress patterns{' '}
          <span className="bg-gradient-to-r from-purple-600 to-teal-500 bg-clip-text text-transparent">
            before burnout hits.
          </span>
        </h1>

        <p className="mt-6 text-lg sm:text-xl text-slate-600 dark:text-slate-300 max-w-2xl mx-auto">
          MindGuard helps students and young adults track daily mood, recognize recurring stress triggers,
          practice guided relaxation, and connect with verified Malaysian mental health support.
        </p>

        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <Button
            size="lg"
            onClick={() => navigate(user ? '/dashboard' : '/signup')}
            className="bg-purple-600 hover:bg-purple-700 text-white px-8 h-12 text-base rounded-xl shadow-md"
          >
            Get Started Free <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
          <Button
            size="lg"
            variant="outline"
            onClick={handleDemo}
            className="border-purple-200 dark:border-slate-700 h-12 px-8 text-base rounded-xl"
          >
            Try Interactive Demo
          </Button>
          <Button
            size="lg"
            variant="ghost"
            onClick={() => navigate('/resources')}
            className="text-teal-700 dark:text-teal-300 h-12 px-6 text-base"
          >
            <PhoneCall className="w-4 h-4 mr-2" />
            Need Help Now?
          </Button>
        </div>

        <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
          Demo Mode uses fictional sample data only. MindGuard is a personal wellbeing tool, not a clinical diagnostic service.
        </p>
      </section>

      {/* Problem & Solution */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid md:grid-cols-2 gap-6">
          <Card className="border-purple-100 dark:border-slate-800 bg-white/80 dark:bg-slate-900/60">
            <CardContent className="p-6 sm:p-8">
              <h2 className="text-xl font-bold mb-3 text-purple-700 dark:text-purple-300">The Challenge</h2>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                University students and young adults often juggle academic deadlines, financial worries, and social
                pressures without realizing how gradually stress accumulates—until exhaustion or burnout sets in.
              </p>
            </CardContent>
          </Card>
          <Card className="border-teal-100 dark:border-slate-800 bg-white/80 dark:bg-slate-900/60">
            <CardContent className="p-6 sm:p-8">
              <h2 className="text-xl font-bold mb-3 text-teal-700 dark:text-teal-300">The MindGuard Approach</h2>
              <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                By combining quick daily check-ins, transparent 7-day &amp; 30-day trend analysis, optional
                multilingual AI reflection insights (English &amp; Bahasa Melayu), and verified local support, MindGuard
                empowers early self-awareness.
              </p>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* Core Features */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <h2 className="text-3xl font-bold text-center mb-12">Everything you need for daily wellbeing</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[
            {
              icon: TrendingUp,
              title: 'Early Stress Pattern Detection',
              desc: 'Detects consecutive high-stress days, repeated low moods, and top stressors with clear explanations.',
            },
            {
              icon: CalendarDays,
              title: 'Interactive Mood Calendar',
              desc: 'Visualize your emotional patterns month-by-month with accessible labels and daily summaries.',
            },
            {
              icon: Sparkles,
              title: 'Multilingual AI Insights (Opt-In)',
              desc: 'Supports English and Bahasa Melayu reflections with explicit consent and a transparent rule-based fallback.',
            },
            {
              icon: HeartHandshake,
              title: 'Wellness Toolkit & Self-Care',
              desc: 'Guided Box & 4-7-8 breathing, 5-4-3-2-1 grounding, meditation timer, and guilt-free self-care plans.',
            },
            {
              icon: ShieldCheck,
              title: 'Verified Malaysian Resources',
              desc: 'Direct click-to-call access to Befrienders KL, Talian Kasih, Mentari, and university counseling.',
            },
            {
              icon: Lock,
              title: 'Privacy-First Architecture',
              desc: 'Row-Level Security database isolation, full data export (CSV/JSON/PDF), and one-click account deletion.',
            },
          ].map((feat) => (
            <Card key={feat.title} className="border-slate-200/80 dark:border-slate-800 hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="w-10 h-10 rounded-xl bg-purple-100 dark:bg-purple-900/40 text-purple-600 dark:text-purple-300 flex items-center justify-center mb-4">
                  <feat.icon className="w-5 h-5" />
                </div>
                <h3 className="font-semibold text-lg mb-2">{feat.title}</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400">{feat.desc}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* Privacy & Safety Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white/60 dark:bg-slate-900/60 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-teal-600" />
            <span>MindGuard — Student Wellbeing &amp; Early Stress Detection</span>
          </div>
          <div className="flex items-center gap-6">
            <Link to="/privacy" className="hover:text-purple-600">Privacy &amp; Terms</Link>
            <Link to="/resources" className="hover:text-purple-600">Support Resources</Link>
            <Link to="/login" className="hover:text-purple-600">Log In</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
