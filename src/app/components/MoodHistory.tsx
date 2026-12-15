import { useEffect, useState } from 'react';
import { Trash2, Search, Pencil, Check, X } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { useAuth } from '../contexts/AuthContext';
import { fetchMoodEntries, deleteMoodEntry, updateMoodEntry } from '../services/database';
import { formatSentimentSourceLabel } from '../services/sentimentAnalysis';
import type { MoodEntry } from '../types';
import { toast } from 'sonner';

const MOOD_LABELS: Record<number, string> = {
  1: 'Very Low',
  2: 'Low',
  3: 'Neutral',
  4: 'Good',
  5: 'Great',
};

export function MoodHistory() {
  const { user, isDemoMode } = useAuth();
  const [entries, setEntries] = useState<MoodEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editReflection, setEditReflection] = useState('');

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    fetchMoodEntries(user.id, isDemoMode)
      .then(setEntries)
      .finally(() => setLoading(false));
  }, [user, isDemoMode]);

  const handleDelete = async (id: string) => {
    if (!user) return;
    try {
      await deleteMoodEntry(user.id, isDemoMode, id);
      setEntries((prev) => prev.filter((e) => e.id !== id));
      toast.success('Check-in deleted');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete entry');
    }
  };

  const handleSaveEdit = async (id: string) => {
    if (!user) return;
    try {
      const updated = await updateMoodEntry(user.id, isDemoMode, id, {
        reflection: editReflection.trim() || null,
      });
      setEntries((prev) => prev.map((e) => (e.id === id ? { ...e, ...updated } : e)));
      setEditingId(null);
      toast.success('Check-in updated');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update entry');
    }
  };

  const filtered = entries.filter((e) => {
    const q = search.toLowerCase();
    if (!q) return true;
    return (
      (e.reflection ?? '').toLowerCase().includes(q) ||
      e.stressors.some((s) => s.toLowerCase().includes(q)) ||
      (MOOD_LABELS[e.mood_score] ?? '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold">Mood History</h1>
          <p className="text-slate-600 dark:text-slate-400">
            Review or remove your past daily check-ins.
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
          <Input
            placeholder="Search reflections or stressors..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <p className="text-slate-500">Loading mood history...</p>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-slate-500">
            No matching check-in entries found.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {filtered.map((entry) => (
            <Card key={entry.id}>
              <CardHeader className="pb-2 flex flex-row items-center justify-between">
                <div className="flex items-center gap-2 flex-wrap">
                  <CardTitle className="text-base">
                    {MOOD_LABELS[entry.mood_score] ?? entry.mood_label}
                  </CardTitle>
                  {entry.stress_level !== null && (
                    <Badge variant="outline">Stress: {entry.stress_level}/10</Badge>
                  )}
                  {entry.sentiment && (
                    <Badge variant="secondary" className="capitalize">
                      {formatSentimentSourceLabel(entry.sentiment)}: {entry.sentiment.sentiment_label}
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500">
                    {new Date(entry.created_at).toLocaleString()}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Edit check-in"
                    onClick={() => {
                      setEditingId(entry.id);
                      setEditReflection(entry.reflection ?? '');
                    }}
                  >
                    <Pencil className="w-4 h-4 text-slate-500" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Delete check-in"
                    onClick={() => handleDelete(entry.id)}
                  >
                    <Trash2 className="w-4 h-4 text-rose-500" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                {entry.stressors.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {entry.stressors.map((s) => (
                      <Badge key={s} variant="outline" className="text-xs">
                        {s}
                      </Badge>
                    ))}
                  </div>
                )}
                {editingId === entry.id ? (
                  <div className="space-y-2 pt-1">
                    <Textarea
                      rows={2}
                      value={editReflection}
                      onChange={(e) => setEditReflection(e.target.value)}
                      placeholder="Update your reflection..."
                    />
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => handleSaveEdit(entry.id)}>
                        <Check className="w-3.5 h-3.5 mr-1" /> Save
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setEditingId(null)}>
                        <X className="w-3.5 h-3.5 mr-1" /> Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  entry.reflection && (
                    <p className="text-sm text-slate-700 dark:text-slate-300">{entry.reflection}</p>
                  )
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
