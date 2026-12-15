import { useEffect, useState } from 'react';
import { Download, Printer, BarChart3 } from 'lucide-react';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { useAuth } from '../contexts/AuthContext';
import { fetchMoodEntries, fetchJournalEntries, fetchSelfCareTasks } from '../services/database';
import { analyzeStressPatterns } from '../services/stressDetection';
import type { MoodEntry, JournalEntry, SelfCareTask } from '../types';

export function Reports() {
  const { user, isDemoMode } = useAuth();
  const [moods, setMoods] = useState<MoodEntry[]>([]);
  const [journals, setJournals] = useState<JournalEntry[]>([]);
  const [tasks, setTasks] = useState<SelfCareTask[]>([]);
  const [loading, setLoading] = useState(true);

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

  const summary = analyzeStressPatterns(moods);
  const completedTasks = tasks.filter((t) => t.is_completed).length;

  const exportCsv = () => {
    const headers = ['Date', 'Mood Score (1-5)', 'Mood Label', 'Stress Level (1-10)', 'Stressors', 'Reflection'];
    const rows = moods.map((m) => [
      m.created_at,
      String(m.mood_score),
      m.mood_label,
      m.stress_level !== null ? String(m.stress_level) : '',
      `"${m.stressors.join('; ')}"`,
      `"${(m.reflection ?? '').replace(/"/g, '""')}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mindguard-wellbeing-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Wellbeing Reports</h1>
          <p className="text-slate-600 dark:text-slate-400">
            Personal wellbeing summary (not a clinical or medical assessment).
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={exportCsv} disabled={moods.length === 0}>
            <Download className="w-4 h-4 mr-2" />
            Export CSV
          </Button>
          <Button onClick={() => window.print()} className="bg-purple-600 hover:bg-purple-700 text-white">
            <Printer className="w-4 h-4 mr-2" />
            Save / Print PDF
          </Button>
        </div>
      </div>

      {loading ? (
        <p className="text-slate-500">Generating report...</p>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-purple-600" />
              Personal Wellbeing Summary
            </CardTitle>
            <CardDescription>
              Generated on {new Date().toLocaleDateString()} • For personal reflection only, not a medical diagnosis.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <div className="text-xs text-slate-500">7-Day Avg Mood</div>
                <div className="text-2xl font-bold mt-1">
                  {summary.sevenDayAvgMood !== null ? `${summary.sevenDayAvgMood} / 5` : 'N/A'}
                </div>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <div className="text-xs text-slate-500">7-Day Avg Stress</div>
                <div className="text-2xl font-bold mt-1">
                  {summary.sevenDayAvgStress !== null ? `${summary.sevenDayAvgStress} / 10` : 'N/A'}
                </div>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <div className="text-xs text-slate-500">Total Check-Ins</div>
                <div className="text-2xl font-bold mt-1">{moods.length}</div>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 text-sm">
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                <h3 className="font-semibold mb-2">Activity Summary</h3>
                <ul className="space-y-1 text-slate-600 dark:text-slate-300">
                  <li>Journal entries written: <strong>{journals.length}</strong></li>
                  <li>Self-care tasks completed: <strong>{completedTasks} / {tasks.length}</strong></li>
                </ul>
              </div>
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                <h3 className="font-semibold mb-2">Top Reported Stressors</h3>
                {summary.topStressors.length === 0 ? (
                  <p className="text-slate-500">No stressors recorded.</p>
                ) : (
                  <ul className="space-y-1 text-slate-600 dark:text-slate-300">
                    {summary.topStressors.slice(0, 4).map((s) => (
                      <li key={s.stressor}>
                        {s.stressor}: <strong>{s.count}</strong>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
