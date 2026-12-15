import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import {
  SmilePlus,
  Wind,
  HeartHandshake,
  TrendingUp,
  BookOpen,
  CheckSquare,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  CartesianGrid,
} from 'recharts';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Skeleton } from './ui/skeleton';
import { useAuth } from '../contexts/AuthContext';
import { getDisplayName } from '../utils/supabase';
import { fetchMoodEntries, fetchJournalEntries, fetchSelfCareTasks } from '../services/database';
import { analyzeStressPatterns } from '../services/stressDetection';
import type { MoodEntry, JournalEntry, SelfCareTask } from '../types';

const MOOD_LABELS: Record<number, string> = {
  1: 'Very Low',
  2: 'Low',
  3: 'Neutral',
  4: 'Good',
  5: 'Great',
};

export function Dashboard() {
  const { user, isDemoMode } = useAuth();
  const [moods, setMoods] = useState<MoodEntry[]>([]);
  const [journals, setJournals] = useState<JournalEntry[]>([]);
  const [tasks, setTasks] = useState<SelfCareTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [trendWindow, setTrendWindow] = useState<'7d' | '30d'>('7d');

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    Promise.all([
      fetchMoodEntries(user.id, isDemoMode),
      fetchJournalEntries(user.id, isDemoMode),
      fetchSelfCareTasks(user.id, isDemoMode),
    ])
      .then(([m, j, t]) => {
        setMoods(m);
        setJournals(j);
        setTasks(t);
      })
      .finally(() => setLoading(false));
  }, [user, isDemoMode]);

  const displayName = getDisplayName(user, isDemoMode);
  const summary = analyzeStressPatterns(moods);
  const latestMood = moods[0] ?? null;
  const completedTasks = tasks.filter((t) => t.is_completed).length;

  const chartData = trendWindow === '7d' ? summary.dailyAggregates7d : summary.dailyAggregates30d;

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-72 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Greeting & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Welcome back, {displayName}</h1>
          <p className="text-slate-600 dark:text-slate-400">
            Here is your personal wellbeing overview.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild className="bg-purple-600 hover:bg-purple-700 text-white">
            <Link to="/check-in">
              <SmilePlus className="w-4 h-4 mr-2" />
              Daily Check-In
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/wellness">
              <Wind className="w-4 h-4 mr-2" />
              Breathing
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link to="/resources">
              <HeartHandshake className="w-4 h-4 mr-2" />
              Support
            </Link>
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Latest Mood</CardDescription>
            <CardTitle className="text-2xl">
              {latestMood ? MOOD_LABELS[latestMood.mood_score] ?? latestMood.mood_label : 'No check-ins yet'}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">
            {latestMood ? new Date(latestMood.created_at).toLocaleDateString() : 'Start with a daily check-in'}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Latest Stress Level</CardDescription>
            <CardTitle className="text-2xl">
              {latestMood?.stress_level !== null && latestMood?.stress_level !== undefined
                ? `${latestMood.stress_level} / 10`
                : 'Not recorded'}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">
            7-day avg: {summary.sevenDayAvgStress !== null ? `${summary.sevenDayAvgStress} / 10` : 'N/A'}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Journal Entries</CardDescription>
            <CardTitle className="text-2xl flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-purple-600" />
              {journals.length}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">
            <Link to="/journal" className="text-purple-600 hover:underline">
              Open Smart Journal
            </Link>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Self-Care Progress</CardDescription>
            <CardTitle className="text-2xl flex items-center gap-2">
              <CheckSquare className="w-5 h-5 text-teal-600" />
              {completedTasks} / {tasks.length}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-slate-500">
            <Link to="/self-care" className="text-teal-600 hover:underline">
              Manage Self-Care Plan
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Empty State if no mood entries */}
      {moods.length === 0 ? (
        <Card className="border-dashed border-2 border-purple-200 dark:border-slate-800">
          <CardContent className="p-10 text-center space-y-3">
            <TrendingUp className="w-10 h-10 text-purple-500 mx-auto" />
            <h2 className="text-xl font-semibold">No wellbeing records yet</h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
              MindGuard never fabricates personal wellbeing data. Complete your first daily check-in to start seeing
              your real mood and stress trends.
            </p>
            <Button asChild className="bg-purple-600 hover:bg-purple-700 text-white">
              <Link to="/check-in">Complete First Check-In</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Trend Charts */}
          <div className="grid lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle>Mood &amp; Stress Trends</CardTitle>
                  <CardDescription>Daily averages (multiple same-day check-ins are aggregated)</CardDescription>
                </div>
                <div className="flex gap-1">
                  <Button
                    size="sm"
                    variant={trendWindow === '7d' ? 'default' : 'outline'}
                    onClick={() => setTrendWindow('7d')}
                  >
                    7 Days
                  </Button>
                  <Button
                    size="sm"
                    variant={trendWindow === '30d' ? 'default' : 'outline'}
                    onClick={() => setTrendWindow('30d')}
                  >
                    30 Days
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" opacity={0.2} />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 10]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Line type="monotone" dataKey="avgMood" name="Mood (1-5)" stroke="#9333ea" strokeWidth={2} />
                    <Line type="monotone" dataKey="avgStress" name="Stress (1-10)" stroke="#0d9488" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Top Stressors</CardTitle>
                <CardDescription>Most frequently reported</CardDescription>
              </CardHeader>
              <CardContent className="h-64">
                {summary.topStressors.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-sm text-slate-500">
                    No stressors tagged yet.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={summary.topStressors.slice(0, 5)} layout="vertical">
                      <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                      <YAxis type="category" dataKey="stressor" width={110} tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="count" fill="#9333ea" radius={[0, 6, 6, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Early Stress Pattern Insights */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-purple-600" />
                Wellbeing Insights &amp; Pattern Detection
              </CardTitle>
              <CardDescription>
                Rule-based pattern analysis from your self-reported check-ins (not a clinical diagnosis)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {summary.insights.map((insight) => (
                <div
                  key={insight.id}
                  className={`p-4 rounded-xl border space-y-2 ${
                    insight.type === 'supportive'
                      ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-800'
                      : insight.type === 'pattern'
                      ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800'
                      : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      {insight.title}
                    </h3>
                    <Badge variant="outline" className="capitalize">
                      {insight.type}
                    </Badge>
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-300">{insight.description}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    <strong>Why you see this:</strong> {insight.triggerExplanation}
                  </p>
                  {insight.suggestions.length > 0 && (
                    <ul className="text-xs list-disc list-inside text-slate-600 dark:text-slate-300 space-y-1 pt-1">
                      {insight.suggestions.map((s) => (
                        <li key={s}>{s}</li>
                      ))}
                    </ul>
                  )}
                  {insight.showSupportResources && (
                    <div className="pt-2">
                      <Button asChild size="sm" variant="outline">
                        <Link to="/resources">View Malaysian Support Resources</Link>
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
