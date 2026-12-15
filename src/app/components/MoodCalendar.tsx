import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, CalendarDays } from 'lucide-react';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from './ui/card';
import { Badge } from './ui/badge';
import { useAuth } from '../contexts/AuthContext';
import { fetchMoodEntries } from '../services/database';
import type { MoodEntry } from '../types';

const MOOD_COLORS: Record<number, { bg: string; label: string }> = {
  1: { bg: 'bg-rose-500 text-white', label: 'Very Low' },
  2: { bg: 'bg-orange-400 text-white', label: 'Low' },
  3: { bg: 'bg-slate-400 text-white', label: 'Neutral' },
  4: { bg: 'bg-teal-500 text-white', label: 'Good' },
  5: { bg: 'bg-purple-600 text-white', label: 'Great' },
};

export function MoodCalendar() {
  const { user, isDemoMode } = useAuth();
  const [entries, setEntries] = useState<MoodEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    fetchMoodEntries(user.id, isDemoMode)
      .then(setEntries)
      .finally(() => setLoading(false));
  }, [user, isDemoMode]);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const firstDayOfMonth = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const entriesByDate = new Map<string, MoodEntry[]>();
  for (const entry of entries) {
    const key = entry.created_at.slice(0, 10);
    const list = entriesByDate.get(key) ?? [];
    list.push(entry);
    entriesByDate.set(key, list);
  }

  const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;
  const monthEntries = entries.filter((e) => e.created_at.startsWith(monthPrefix));
  const uniqueDaysThisMonth = new Set(monthEntries.map((e) => e.created_at.slice(0, 10))).size;

  const prevMonth = () => setCurrentDate(new Date(year, month - 1, 1));
  const nextMonth = () => setCurrentDate(new Date(year, month + 1, 1));

  const selectedEntries = selectedDay ? entriesByDate.get(selectedDay) ?? [] : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Mood Calendar</h1>
          <p className="text-slate-600 dark:text-slate-400">
            Track your daily check-in consistency and emotional patterns over time.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={prevMonth} aria-label="Previous month">
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <span className="font-semibold min-w-[140px] text-center">
            {currentDate.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
          </span>
          <Button variant="outline" size="icon" onClick={nextMonth} aria-label="Next month">
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Legend & Monthly Stats */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          {Object.entries(MOOD_COLORS).map(([score, info]) => (
            <span key={score} className="inline-flex items-center gap-1.5">
              <span className={`w-3 h-3 rounded-full ${info.bg}`} aria-hidden="true" />
              <span>{info.label}</span>
            </span>
          ))}
        </div>
        <div className="text-sm text-slate-600 dark:text-slate-300">
          <strong>{uniqueDaysThisMonth}</strong> check-in day(s) this month ({monthEntries.length} total entries)
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardContent className="p-4 sm:p-6">
            {loading ? (
              <div className="h-64 flex items-center justify-center text-slate-500">Loading calendar...</div>
            ) : (
              <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                  <div key={d} className="text-center text-xs font-semibold text-slate-500 py-2">
                    {d}
                  </div>
                ))}
                {Array.from({ length: firstDayOfMonth }).map((_, i) => (
                  <div key={`empty-${i}`} />
                ))}
                {Array.from({ length: daysInMonth }).map((_, idx) => {
                  const dayNum = idx + 1;
                  const dateKey = `${monthPrefix}-${String(dayNum).padStart(2, '0')}`;
                  const dayEntries = entriesByDate.get(dateKey) ?? [];
                  const avgScore =
                    dayEntries.length > 0
                      ? Math.round(dayEntries.reduce((s, e) => s + e.mood_score, 0) / dayEntries.length)
                      : null;
                  const moodInfo = avgScore ? MOOD_COLORS[avgScore] : null;
                  const isSelected = selectedDay === dateKey;

                  return (
                    <button
                      key={dateKey}
                      type="button"
                      onClick={() => setSelectedDay(dateKey)}
                      aria-label={`${dateKey}${moodInfo ? `, ${moodInfo.label}, ${dayEntries.length} check-in(s)` : ', no check-ins'}`}
                      className={`aspect-square rounded-xl p-1 flex flex-col items-center justify-center text-sm transition-all border ${
                        isSelected ? 'ring-2 ring-purple-600 border-purple-600' : 'border-slate-200 dark:border-slate-800'
                      } ${moodInfo ? moodInfo.bg : 'hover:bg-slate-100 dark:hover:bg-slate-800'}`}
                    >
                      <span className="font-semibold">{dayNum}</span>
                      {dayEntries.length > 1 && (
                        <span className="text-[10px] opacity-90">{dayEntries.length}x</span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <CalendarDays className="w-5 h-5 text-purple-600" />
              {selectedDay ? `Entries for ${selectedDay}` : 'Select a date'}
            </CardTitle>
            <CardDescription>
              {selectedDay
                ? `${selectedEntries.length} check-in(s) recorded`
                : 'Click any day on the calendar to view details'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {selectedDay && selectedEntries.length === 0 && (
              <p className="text-sm text-slate-500">No check-ins recorded on this date.</p>
            )}
            {selectedEntries.map((entry) => (
              <div
                key={entry.id}
                className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <Badge>{MOOD_COLORS[entry.mood_score]?.label ?? entry.mood_label}</Badge>
                  <span className="text-xs text-slate-500">
                    {new Date(entry.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                {entry.stress_level !== null && (
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Stress: <strong>{entry.stress_level}/10</strong>
                  </p>
                )}
                {entry.stressors.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {entry.stressors.map((s) => (
                      <Badge key={s} variant="outline" className="text-[10px]">
                        {s}
                      </Badge>
                    ))}
                  </div>
                )}
                {entry.reflection && (
                  <p className="text-sm text-slate-700 dark:text-slate-300 italic">&ldquo;{entry.reflection}&rdquo;</p>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
