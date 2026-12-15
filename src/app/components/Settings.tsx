import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { Settings as SettingsIcon, Download, Trash2, Shield, Bell, Moon } from 'lucide-react';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Switch } from './ui/switch';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { getDisplayName } from '../utils/supabase';
import {
  fetchUserPreferences,
  updateUserPreferences,
  updateUserProfile,
  exportAllUserData,
  deleteAccount,
} from '../services/database';
import { toast } from 'sonner';

export function Settings() {
  const { user, isDemoMode, signOut } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState('');
  const [language, setLanguage] = useState<'en' | 'ms'>('en');
  const [aiConsent, setAiConsent] = useState(false);
  const [reminderEnabled, setReminderEnabled] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    setDisplayName(getDisplayName(user, isDemoMode));
    fetchUserPreferences(user.id, isDemoMode).then((prefs) => {
      setLanguage(prefs.language);
      setAiConsent(prefs.ai_analysis_consent);
      setReminderEnabled(prefs.reminder_enabled);
    });
  }, [user, isDemoMode]);

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    try {
      await Promise.all([
        updateUserProfile(user.id, isDemoMode, displayName),
        updateUserPreferences(user.id, isDemoMode, {
          language,
          theme,
          ai_analysis_consent: aiConsent,
          reminder_enabled: reminderEnabled,
        }),
      ]);
      toast.success('Settings saved');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async () => {
    if (!user) return;
    try {
      const data = await exportAllUserData(user.id, isDemoMode);
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `mindguard-export-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Personal data exported');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Export failed');
    }
  };

  const handleDeleteAccount = async () => {
    if (confirmDelete !== 'DELETE') {
      toast.error('Please type DELETE to confirm account deletion.');
      return;
    }
    try {
      await deleteAccount(isDemoMode);
      await signOut();
      toast.success('Account deleted');
      navigate('/');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Account deletion failed');
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-2">
          <SettingsIcon className="w-7 h-7 text-purple-600" />
          Profile &amp; Settings
        </h1>
        <p className="text-slate-600 dark:text-slate-400">
          Manage your preferences, privacy consent, and personal data.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Profile &amp; Appearance</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="display-name">Display Name</Label>
            <Input
              id="display-name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              disabled={isDemoMode}
            />
          </div>

          <div className="flex items-center justify-between">
            <Label className="flex items-center gap-2">
              <Moon className="w-4 h-4" />
              Dark Mode
            </Label>
            <Switch checked={theme === 'dark'} onCheckedChange={(c) => setTheme(c ? 'dark' : 'light')} />
          </div>

          <div className="flex items-center justify-between">
            <Label>Language Preference</Label>
            <div className="flex gap-2">
              <Button size="sm" variant={language === 'en' ? 'default' : 'outline'} onClick={() => setLanguage('en')}>
                English
              </Button>
              <Button size="sm" variant={language === 'ms' ? 'default' : 'outline'} onClick={() => setLanguage('ms')}>
                Bahasa Melayu
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-teal-600" />
            Privacy &amp; Notifications
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <Label>Default AI Sentiment Analysis Consent</Label>
              <p className="text-xs text-slate-500">Allow optional AI analysis of reflections when enabled</p>
            </div>
            <Switch checked={aiConsent} onCheckedChange={setAiConsent} />
          </div>

          <div className="flex items-center justify-between gap-4">
            <div>
              <Label className="flex items-center gap-1.5">
                <Bell className="w-4 h-4" />
                Opt-in Daily Check-In Reminder
              </Label>
              <p className="text-xs text-slate-500">Never displays sensitive wellbeing details on lock screen</p>
            </div>
            <Switch checked={reminderEnabled} onCheckedChange={setReminderEnabled} />
          </div>

          <Button onClick={handleSave} disabled={saving} className="bg-purple-600 hover:bg-purple-700 text-white">
            {saving ? 'Saving...' : 'Save Preferences'}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Data Export &amp; Account Deletion</CardTitle>
          <CardDescription>You own your personal wellbeing records.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Button variant="outline" onClick={handleExport}>
            <Download className="w-4 h-4 mr-2" />
            Export All My Data (JSON)
          </Button>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
            <Label htmlFor="confirm-delete" className="text-rose-600 font-semibold">
              Delete Account (type DELETE to confirm)
            </Label>
            <div className="flex gap-2">
              <Input
                id="confirm-delete"
                placeholder="Type DELETE"
                value={confirmDelete}
                onChange={(e) => setConfirmDelete(e.target.value)}
              />
              <Button variant="destructive" onClick={handleDeleteAccount}>
                <Trash2 className="w-4 h-4 mr-1.5" />
                Delete
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
