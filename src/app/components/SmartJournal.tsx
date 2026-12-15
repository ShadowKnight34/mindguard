import { useEffect, useState, type FormEvent } from 'react';
import { BookOpen, Plus, Search, Trash2, Shield, Sparkles, Pencil, Check, X } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Textarea } from './ui/textarea';
import { Label } from './ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Switch } from './ui/switch';
import { useAuth } from '../contexts/AuthContext';
import { fetchJournalEntries, createJournalEntry, updateJournalEntry, deleteJournalEntry } from '../services/database';
import { analyzeSentiment, formatSentimentSourceLabel } from '../services/sentimentAnalysis';
import type { JournalEntry } from '../types';
import { toast } from 'sonner';

const REFLECTION_PROMPTS = [
  'What went well today?',
  'What challenges did you experience?',
  'What are you grateful for?',
  'What would help you feel more supported?',
];

const EMOTION_TAGS = ['calm', 'grateful', 'proud', 'hopeful', 'anxious', 'tired', 'overwhelmed', 'frustrated'];

export function SmartJournal() {
  const { user, session, isDemoMode } = useAuth();
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [promptUsed, setPromptUsed] = useState<string | null>(null);
  const [tags, setTags] = useState<string[]>([]);
  const [aiConsent, setAiConsent] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    fetchJournalEntries(user.id, isDemoMode)
      .then(setEntries)
      .finally(() => setLoading(false));
  }, [user, isDemoMode]);

  const toggleTag = (tag: string) => {
    setTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !title.trim() || !content.trim()) {
      toast.error('Please provide both a title and journal content.');
      return;
    }
    setSaving(true);
    try {
      let sentiment = null;
      if (aiConsent && content.trim().length >= 3) {
        sentiment = await analyzeSentiment(content, {
          consentGiven: true,
          accessToken: session?.access_token ?? null,
        });
      }
      const created = await createJournalEntry(user.id, isDemoMode, {
        title: title.trim(),
        content: content.trim(),
        prompt_used: promptUsed,
        emotion_tags: tags,
        ai_consent_given: aiConsent,
        sentiment,
      });
      setEntries((prev) => [created, ...prev]);
      setTitle('');
      setContent('');
      setPromptUsed(null);
      setTags([]);
      toast.success('Journal entry saved privately');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save journal');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!user) return;
    try {
      await deleteJournalEntry(user.id, isDemoMode, id);
      setEntries((prev) => prev.filter((e) => e.id !== id));
      toast.success('Journal entry deleted');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete entry');
    }
  };

  const handleSaveEdit = async (id: string) => {
    if (!user || !editTitle.trim() || !editContent.trim()) return;
    try {
      const updated = await updateJournalEntry(user.id, isDemoMode, id, {
        title: editTitle.trim(),
        content: editContent.trim(),
      });
      setEntries((prev) => prev.map((e) => (e.id === id ? { ...e, ...updated, sentiment: null } : e)));
      setEditingId(null);
      toast.success('Journal entry updated');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update entry');
    }
  };

  const filtered = entries.filter((e) => {
    const matchesSearch =
      !search.trim() ||
      e.title.toLowerCase().includes(search.toLowerCase()) ||
      e.content.toLowerCase().includes(search.toLowerCase());
    const matchesTag = !selectedTag || e.emotion_tags.includes(selectedTag);
    return matchesSearch && matchesTag;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold">Smart Journal</h1>
        <p className="text-slate-600 dark:text-slate-400">
          Your private space for reflection. AI analysis is strictly opt-in.
        </p>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* New Entry Form */}
        <Card className="lg:col-span-1 h-fit">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Plus className="w-5 h-5 text-purple-600" />
              New Reflection
            </CardTitle>
            <CardDescription>Choose a prompt or write freely</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="flex flex-wrap gap-1.5">
                {REFLECTION_PROMPTS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      setPromptUsed(p);
                      if (!title) setTitle(p);
                    }}
                    className={`text-xs px-2.5 py-1 rounded-lg border text-left transition-colors ${
                      promptUsed === p
                        ? 'bg-purple-100 border-purple-400 text-purple-800 dark:bg-purple-900/40 dark:text-purple-200'
                        : 'border-slate-200 dark:border-slate-800 hover:border-purple-300'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="journal-title">Title</Label>
                <Input
                  id="journal-title"
                  placeholder="Entry title..."
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="journal-content">Reflection</Label>
                <Textarea
                  id="journal-content"
                  rows={5}
                  placeholder="Write your thoughts..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <Label>Emotion Tags</Label>
                <div className="flex flex-wrap gap-1.5">
                  {EMOTION_TAGS.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => toggleTag(tag)}
                      className={`px-2.5 py-1 rounded-full text-xs border capitalize ${
                        tags.includes(tag)
                          ? 'bg-teal-600 text-white border-teal-600'
                          : 'border-slate-200 dark:border-slate-700'
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                <Label htmlFor="journal-ai" className="text-xs flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5 text-teal-600" />
                  Optional AI Sentiment
                </Label>
                <Switch id="journal-ai" checked={aiConsent} onCheckedChange={setAiConsent} />
              </div>

              <Button type="submit" className="w-full bg-purple-600 hover:bg-purple-700 text-white" disabled={saving}>
                {saving ? 'Saving...' : 'Save Journal Entry'}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Journal History */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
              <Input
                placeholder="Search journal entries..."
                className="pl-9"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            {selectedTag && (
              <Button variant="outline" size="sm" onClick={() => setSelectedTag(null)}>
                Clear tag: {selectedTag}
              </Button>
            )}
          </div>

          {loading ? (
            <p className="text-slate-500">Loading journal...</p>
          ) : filtered.length === 0 ? (
            <Card>
              <CardContent className="p-10 text-center space-y-2">
                <BookOpen className="w-8 h-8 text-slate-400 mx-auto" />
                <p className="text-slate-500">No journal entries found.</p>
              </CardContent>
            </Card>
          ) : (
            filtered.map((entry) => (
              <Card key={entry.id}>
                <CardHeader className="pb-2 flex flex-row items-start justify-between gap-2">
                  <div>
                    <CardTitle className="text-lg">{entry.title}</CardTitle>
                    <CardDescription>{new Date(entry.created_at).toLocaleString()}</CardDescription>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Edit journal entry"
                      onClick={() => {
                        setEditingId(entry.id);
                        setEditTitle(entry.title);
                        setEditContent(entry.content);
                      }}
                    >
                      <Pencil className="w-4 h-4 text-slate-500" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Delete journal entry"
                      onClick={() => handleDelete(entry.id)}
                    >
                      <Trash2 className="w-4 h-4 text-rose-500" />
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {editingId === entry.id ? (
                    <div className="space-y-2">
                      <Input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
                      <Textarea rows={4} value={editContent} onChange={(e) => setEditContent(e.target.value)} />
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
                    <p className="text-sm text-slate-700 dark:text-slate-300 whitespace-pre-wrap">{entry.content}</p>
                  )}
                  <div className="flex flex-wrap gap-1.5">
                    {entry.emotion_tags.map((tag) => (
                      <Badge
                        key={tag}
                        variant="secondary"
                        className="cursor-pointer capitalize"
                        onClick={() => setSelectedTag(tag)}
                      >
                        {tag}
                      </Badge>
                    ))}
                    {entry.sentiment && (
                      <Badge variant="outline" className="capitalize flex items-center gap-1">
                        <Sparkles className="w-3 h-3 text-purple-600" />
                        {entry.sentiment.sentiment_label} ({formatSentimentSourceLabel(entry.sentiment)})
                      </Badge>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
