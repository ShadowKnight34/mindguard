import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { Sparkles, CheckCircle2, Shield, HeartHandshake, AlertTriangle } from 'lucide-react';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Switch } from './ui/switch';
import { Badge } from './ui/badge';
import { Slider } from './ui/slider';
import { useAuth } from '../contexts/AuthContext';
import { createMoodEntry } from '../services/database';
import { analyzeSentiment, formatSentimentSourceLabel } from '../services/sentimentAnalysis';
import { hasConcerningReflection } from '../services/stressDetection';
import type { MoodLabel, SentimentAnalysisResult } from '../types';
import { toast } from 'sonner';

const MOOD_OPTIONS: { score: number; label: MoodLabel; title: string; emoji: string; color: string }[] = [
  { score: 1, label: 'very_low', title: 'Very Low', emoji: '😞', color: 'border-rose-300 bg-rose-50 dark:bg-rose-950/40' },
  { score: 2, label: 'low', title: 'Low', emoji: '😔', color: 'border-orange-300 bg-orange-50 dark:bg-orange-950/40' },
  { score: 3, label: 'neutral', title: 'Neutral', emoji: '😐', color: 'border-slate-300 bg-slate-50 dark:bg-slate-800/60' },
  { score: 4, label: 'good', title: 'Good', emoji: '🙂', color: 'border-teal-300 bg-teal-50 dark:bg-teal-950/40' },
  { score: 5, label: 'great', title: 'Great', emoji: '😄', color: 'border-purple-300 bg-purple-50 dark:bg-purple-950/40' },
];

const STRESSOR_CATEGORIES = [
  'Academic pressure',
  'Work',
  'Relationships',
  'Financial concerns',
  'Family',
  'Health',
  'Social pressure',
  'Personal matters',
];

export function CheckIn() {
  const { user, session, isDemoMode } = useAuth();
  const [selectedMood, setSelectedMood] = useState<typeof MOOD_OPTIONS[number] | null>(null);
  const [trackStress, setTrackStress] = useState(true);
  const [stressLevel, setStressLevel] = useState(5);
  const [energyLevel, setEnergyLevel] = useState(3);
  const [sleepQuality, setSleepQuality] = useState(3);
  const [stressors, setStressors] = useState<string[]>([]);
  const [reflection, setReflection] = useState('');
  const [aiConsent, setAiConsent] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedResult, setSubmittedResult] = useState<{
    sentiment: SentimentAnalysisResult | null;
    concerning: boolean;
    stress: number | null;
  } | null>(null);

  const toggleStressor = (cat: string) => {
    setStressors((prev) => (prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !selectedMood) {
      toast.error('Please select how you are feeling today.');
      return;
    }
    setSubmitting(true);
    try {
      let sentiment: SentimentAnalysisResult | null = null;
      if (reflection.trim().length >= 3 && aiConsent) {
        sentiment = await analyzeSentiment(reflection, {
          consentGiven: aiConsent,
          accessToken: session?.access_token ?? null,
        });
      }

      await createMoodEntry(user.id, isDemoMode, {
        mood_score: selectedMood.score,
        mood_label: selectedMood.label,
        stress_level: trackStress ? stressLevel : null,
        energy_level: energyLevel,
        sleep_quality: sleepQuality,
        stressors,
        reflection: reflection.trim() || null,
        ai_consent_given: aiConsent,
        sentiment,
      });

      const concerning = hasConcerningReflection(reflection);
      setSubmittedResult({
        sentiment,
        concerning,
        stress: trackStress ? stressLevel : null,
      });
      toast.success('Daily check-in saved!');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save check-in');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedResult) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <Card className="border-teal-200 dark:border-teal-800">
          <CardContent className="p-8 text-center space-y-4">
            <CheckCircle2 className="w-12 h-12 text-teal-600 mx-auto" />
            <h2 className="text-2xl font-bold">Check-in Recorded</h2>
            <p className="text-slate-600 dark:text-slate-300">
              Thank you for taking a moment to check in with yourself today.
            </p>

            {submittedResult.sentiment && (
              <div className="p-4 rounded-xl bg-purple-50 dark:bg-purple-950/40 text-left space-y-1">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-purple-600" />
                    Reflection Sentiment ({submittedResult.sentiment.language_detected.toUpperCase()})
                  </span>
                  <Badge variant="secondary" className="capitalize">
                    {submittedResult.sentiment.sentiment_label}
                  </Badge>
                </div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Source: {formatSentimentSourceLabel(submittedResult.sentiment)} • Model:{' '}
                  {submittedResult.sentiment.model_used}
                  {submittedResult.sentiment.confidence !== null
                    ? ` • Confidence: ${(submittedResult.sentiment.confidence * 100).toFixed(0)}%`
                    : ''}
                </p>
              </div>
            )}

            {(submittedResult.concerning || (submittedResult.stress !== null && submittedResult.stress >= 7)) && (
              <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-left space-y-2">
                <div className="flex items-center gap-2 font-semibold text-rose-700 dark:text-rose-300">
                  <AlertTriangle className="w-4 h-4" />
                  Supportive Reminder
                </div>
                <p className="text-sm text-slate-700 dark:text-slate-300">
                  It sounds like today has been heavy. Consider trying a 2-minute breathing exercise or reaching out to
                  a trusted person or counselor.
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <Button asChild size="sm" variant="outline">
                    <Link to="/wellness">Open Wellness Toolkit</Link>
                  </Button>
                  <Button asChild size="sm" className="bg-teal-600 hover:bg-teal-700 text-white">
                    <Link to="/resources">
                      <HeartHandshake className="w-4 h-4 mr-1.5" />
                      View Support Resources
                    </Link>
                  </Button>
                </div>
              </div>
            )}

            <div className="flex justify-center gap-3 pt-4">
              <Button variant="outline" onClick={() => {
                setSubmittedResult(null);
                setSelectedMood(null);
                setReflection('');
                setStressors([]);
              }}>
                New Check-In
              </Button>
              <Button asChild className="bg-purple-600 hover:bg-purple-700 text-white">
                <Link to="/dashboard">Back to Dashboard</Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold">Daily Mood Check-In</h1>
        <p className="text-slate-600 dark:text-slate-400">
          Log how you feel today. Your self-reported ratings are your primary wellbeing indicator.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Mood Selection */}
        <Card>
          <CardHeader>
            <CardTitle>1. How are you feeling right now?</CardTitle>
            <CardDescription>Select the option that best matches your current mood</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              {MOOD_OPTIONS.map((m) => {
                const active = selectedMood?.score === m.score;
                return (
                  <button
                    key={m.score}
                    type="button"
                    onClick={() => setSelectedMood(m)}
                    className={`p-4 rounded-xl border-2 text-center transition-all ${
                      active
                        ? `${m.color} ring-2 ring-purple-500 scale-[1.02]`
                        : 'border-slate-200 dark:border-slate-800 hover:border-purple-300'
                    }`}
                  >
                    <div className="text-3xl mb-1">{m.emoji}</div>
                    <div className="text-sm font-medium">{m.title}</div>
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Stress, Energy, Sleep */}
        <Card>
          <CardHeader>
            <CardTitle>2. Stress, Energy &amp; Sleep</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label htmlFor="track-stress">Include self-reported stress level (1–10)</Label>
                <Switch id="track-stress" checked={trackStress} onCheckedChange={setTrackStress} />
              </div>
              {trackStress && (
                <div className="space-y-2 pt-1">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Calm (1)</span>
                    <span className="font-semibold text-purple-600">{stressLevel} / 10</span>
                    <span className="text-slate-500">Overwhelmed (10)</span>
                  </div>
                  <Slider
                    min={1}
                    max={10}
                    step={1}
                    value={[stressLevel]}
                    onValueChange={([v]) => setStressLevel(v)}
                  />
                </div>
              )}
            </div>

            <div className="grid sm:grid-cols-2 gap-6">
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <Label>Energy Level</Label>
                  <span className="font-medium">{energyLevel} / 5</span>
                </div>
                <Slider
                  min={1}
                  max={5}
                  step={1}
                  value={[energyLevel]}
                  onValueChange={([v]) => setEnergyLevel(v)}
                />
              </div>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <Label>Sleep Quality</Label>
                  <span className="font-medium">{sleepQuality} / 5</span>
                </div>
                <Slider
                  min={1}
                  max={5}
                  step={1}
                  value={[sleepQuality]}
                  onValueChange={([v]) => setSleepQuality(v)}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Stressor Categories */}
        <Card>
          <CardHeader>
            <CardTitle>3. What&apos;s influencing your mood? (Optional)</CardTitle>
            <CardDescription>Select any stressors affecting you today</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {STRESSOR_CATEGORIES.map((cat) => {
                const active = stressors.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleStressor(cat)}
                    className={`px-3.5 py-1.5 rounded-full text-sm font-medium border transition-colors ${
                      active
                        ? 'bg-purple-600 text-white border-purple-600'
                        : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 hover:border-purple-400'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Private Written Reflection + AI Consent */}
        <Card>
          <CardHeader>
            <CardTitle>4. Private Reflection (Optional)</CardTitle>
            <CardDescription>
              Write in English, Bahasa Melayu, or both. Your reflection is private to your account.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Textarea
              rows={4}
              placeholder="How was your day? What is on your mind?"
              value={reflection}
              onChange={(e) => setReflection(e.target.value)}
            />

            <div className="flex items-start justify-between gap-4 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
              <div className="space-y-1">
                <Label htmlFor="ai-consent" className="flex items-center gap-1.5 font-medium">
                  <Shield className="w-4 h-4 text-teal-600" />
                  Optional AI Sentiment Analysis
                </Label>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  When enabled, your reflection is sent to Groq (external AI provider) to detect emotional tone. You
                  can keep this off and still save your check-in privately.
                </p>
              </div>
              <Switch id="ai-consent" checked={aiConsent} onCheckedChange={setAiConsent} />
            </div>
          </CardContent>
        </Card>

        <Button
          type="submit"
          size="lg"
          disabled={submitting || !selectedMood}
          className="w-full bg-purple-600 hover:bg-purple-700 text-white"
        >
          {submitting ? 'Saving Check-In...' : 'Save Daily Check-In'}
        </Button>
      </form>
    </div>
  );
}
