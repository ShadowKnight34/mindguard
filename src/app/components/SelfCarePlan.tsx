import { useEffect, useState, type FormEvent } from 'react';
import { CheckSquare, Plus, Trash2, Sparkles } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Checkbox } from './ui/checkbox';
import { Progress } from './ui/progress';
import { useAuth } from '../contexts/AuthContext';
import {
  fetchSelfCareTasks,
  createSelfCareTask,
  toggleSelfCareTask,
  deleteSelfCareTask,
} from '../services/database';
import type { SelfCareTask } from '../types';
import { toast } from 'sonner';

const SUGGESTED_ACTIVITIES = [
  'Take a short 10-minute break',
  'Write in your journal',
  'Go for a relaxing walk',
  'Connect with a friend or family member',
  'Practice 4-7-8 breathing',
  'Maintain a regular sleep routine',
  'Reach out to a trusted person or counselor',
];

export function SelfCarePlan() {
  const { user, isDemoMode } = useAuth();
  const [tasks, setTasks] = useState<SelfCareTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [newTitle, setNewTitle] = useState('');

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    fetchSelfCareTasks(user.id, isDemoMode)
      .then(setTasks)
      .finally(() => setLoading(false));
  }, [user, isDemoMode]);

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !newTitle.trim()) return;
    try {
      const created = await createSelfCareTask(user.id, isDemoMode, {
        title: newTitle.trim(),
        category: 'custom',
      });
      setTasks((prev) => [created, ...prev]);
      setNewTitle('');
      toast.success('Self-care activity added');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to add activity');
    }
  };

  const handleToggle = async (task: SelfCareTask) => {
    if (!user) return;
    try {
      const updated = await toggleSelfCareTask(user.id, isDemoMode, task.id, !task.is_completed);
      setTasks((prev) => prev.map((t) => (t.id === task.id ? updated : t)));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update task');
    }
  };

  const handleDelete = async (id: string) => {
    if (!user) return;
    try {
      await deleteSelfCareTask(user.id, isDemoMode, id);
      setTasks((prev) => prev.filter((t) => t.id !== id));
      toast.success('Activity removed');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to remove activity');
    }
  };

  const completedCount = tasks.filter((t) => t.is_completed).length;
  const progress = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold">Personalized Self-Care Plan</h1>
        <p className="text-slate-600 dark:text-slate-400">
          Small, gentle steps at your own pace—no pressure or guilt.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between text-lg">
            <span className="flex items-center gap-2">
              <CheckSquare className="w-5 h-5 text-teal-600" />
              Your Progress
            </span>
            <span className="text-sm font-normal text-slate-500">
              {completedCount} of {tasks.length} completed
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Progress value={progress} className="h-2.5" />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add Self-Care Activity</CardTitle>
          <CardDescription>Create your own or pick a suggestion below</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <form onSubmit={handleAdd} className="flex gap-2">
            <Input
              placeholder="e.g., Drink a glass of water and stretch..."
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
            />
            <Button type="submit" className="bg-purple-600 hover:bg-purple-700 text-white">
              <Plus className="w-4 h-4 mr-1" />
              Add
            </Button>
          </form>

          <div className="flex flex-wrap gap-1.5">
            {SUGGESTED_ACTIVITIES.map((act) => (
              <button
                key={act}
                type="button"
                onClick={() => setNewTitle(act)}
                className="text-xs px-2.5 py-1 rounded-full border border-slate-200 dark:border-slate-700 hover:border-purple-400 flex items-center gap-1"
              >
                <Sparkles className="w-3 h-3 text-purple-500" />
                {act}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Your Activities</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {loading ? (
            <p className="text-sm text-slate-500">Loading activities...</p>
          ) : tasks.length === 0 ? (
            <p className="text-sm text-slate-500">No self-care activities yet. Add one above!</p>
          ) : (
            tasks.map((task) => (
              <div
                key={task.id}
                className="flex items-center justify-between p-3 rounded-xl border border-slate-200 dark:border-slate-800"
              >
                <div className="flex items-center gap-3">
                  <Checkbox
                    checked={task.is_completed}
                    onCheckedChange={() => handleToggle(task)}
                    id={`task-${task.id}`}
                  />
                  <label
                    htmlFor={`task-${task.id}`}
                    className={`text-sm cursor-pointer ${
                      task.is_completed ? 'line-through text-slate-400' : ''
                    }`}
                  >
                    {task.title}
                  </label>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Delete activity"
                  onClick={() => handleDelete(task.id)}
                >
                  <Trash2 className="w-4 h-4 text-rose-500" />
                </Button>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
