import { Link } from 'react-router';
import { ShieldCheck, ArrowLeft } from 'lucide-react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';

export function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-4 sm:p-8">
      <div className="max-w-3xl mx-auto space-y-6">
        <Button asChild variant="ghost" size="sm">
          <Link to="/">
            <ArrowLeft className="w-4 h-4 mr-1.5" />
            Back to MindGuard
          </Link>
        </Button>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-2xl">
              <ShieldCheck className="w-6 h-6 text-teal-600" />
              Privacy Policy &amp; Terms of Use (Draft)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
            <p>
              <strong>1. Purpose &amp; Non-Clinical Disclaimer:</strong> MindGuard is a personal wellbeing and early
              stress awareness tool. It does not diagnose mental health conditions, replace professional therapy, or
              provide emergency crisis intervention.
            </p>
            <p>
              <strong>2. Data Isolation &amp; Security:</strong> User records are stored in PostgreSQL with Row-Level
              Security (RLS) policies so authenticated users can only access their own records. Passwords are never
              stored in plaintext.
            </p>
            <p>
              <strong>3. Explicit AI Consent:</strong> Written reflections and companion messages are never sent to
              external AI providers (such as Groq) without your explicit opt-in consent. You can use MindGuard with AI
              analysis turned off, or rely on local rule-based fallback.
            </p>
            <p>
              <strong>4. Data Ownership:</strong> You may export your personal wellbeing data (JSON/CSV) or delete your
              account at any time from Settings.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
