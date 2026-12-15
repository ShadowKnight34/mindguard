import { useEffect, useState } from 'react';
import { Wind, Play, Pause, RotateCcw, Square, CheckCircle2, Sparkles } from 'lucide-react';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { useAuth } from '../contexts/AuthContext';
import { recordBreathingSession } from '../services/database';
import type { ExerciseType } from '../types';
import { toast } from 'sonner';

const BREATHING_PATTERNS: Record<'box_breathing' | '478_breathing', { name: string; phases: { label: string; seconds: number }[] }> = {
  box_breathing: {
    name: 'Box Breathing (4-4-4-4)',
    phases: [
      { label: 'Inhale gently', seconds: 4 },
      { label: 'Hold', seconds: 4 },
      { label: 'Exhale slowly', seconds: 4 },
      { label: 'Hold', seconds: 4 },
    ],
  },
  '478_breathing': {
    name: '4-7-8 Relaxing Breath',
    phases: [
      { label: 'Inhale through nose', seconds: 4 },
      { label: 'Hold gently', seconds: 7 },
      { label: 'Exhale slowly', seconds: 8 },
    ],
  },
};

export function WellnessToolkit() {
  const { user, isDemoMode } = useAuth();
  const [exercise, setExercise] = useState<'box_breathing' | '478_breathing'>('box_breathing');
  const [isRunning, setIsRunning] = useState(false);
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(4);
  const [totalElapsed, setTotalElapsed] = useState(0);
  const [meditationSeconds, setMeditationSeconds] = useState(300);
  const [meditationRunning, setMeditationRunning] = useState(false);

  const pattern = BREATHING_PATTERNS[exercise];
  const currentPhase = pattern.phases[phaseIndex % pattern.phases.length];

  useEffect(() => {
    if (!isRunning) return;
    const timer = setInterval(() => {
      setTotalElapsed((t) => t + 1);
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          const nextIdx = (phaseIndex + 1) % pattern.phases.length;
          setPhaseIndex(nextIdx);
          return pattern.phases[nextIdx].seconds;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [isRunning, phaseIndex, pattern.phases]);

  useEffect(() => {
    if (!meditationRunning) return;
    const timer = setInterval(() => {
      setMeditationSeconds((prev) => {
        if (prev <= 1) {
          setMeditationRunning(false);
          toast.success('Meditation timer completed!');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [meditationRunning]);

  const handleStopAndSave = async (type: ExerciseType, duration: number) => {
    setIsRunning(false);
    setMeditationRunning(false);
    if (user && duration >= 10) {
      try {
        await recordBreathingSession(user.id, isDemoMode, type, duration);
        toast.success('Session saved to your wellbeing history.');
      } catch {
        // Non-blocking
      }
    }
    setPhaseIndex(0);
    setSecondsLeft(pattern.phases[0].seconds);
    setTotalElapsed(0);
  };

  const handleReset = () => {
    setIsRunning(false);
    setPhaseIndex(0);
    setSecondsLeft(pattern.phases[0].seconds);
    setTotalElapsed(0);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold">Wellness Toolkit</h1>
        <p className="text-slate-600 dark:text-slate-400">
          Gentle, self-paced relaxation exercises. Stop anytime if you feel uncomfortable.
        </p>
      </div>

      <Tabs defaultValue="breathing" className="space-y-4">
        <TabsList>
          <TabsTrigger value="breathing">Guided Breathing</TabsTrigger>
          <TabsTrigger value="grounding">5-4-3-2-1 Grounding</TabsTrigger>
          <TabsTrigger value="meditation">Meditation Timer</TabsTrigger>
        </TabsList>

        <TabsContent value="breathing">
          <Card>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Wind className="w-5 h-5 text-teal-600" />
                    {pattern.name}
                  </CardTitle>
                  <CardDescription>Follow the calm visual cue or text instructions below</CardDescription>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant={exercise === 'box_breathing' ? 'default' : 'outline'}
                    onClick={() => {
                      setExercise('box_breathing');
                      setIsRunning(false);
                      setPhaseIndex(0);
                      setSecondsLeft(4);
                    }}
                  >
                    Box (4-4-4-4)
                  </Button>
                  <Button
                    size="sm"
                    variant={exercise === '478_breathing' ? 'default' : 'outline'}
                    onClick={() => {
                      setExercise('478_breathing');
                      setIsRunning(false);
                      setPhaseIndex(0);
                      setSecondsLeft(4);
                    }}
                  >
                    4-7-8
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col items-center py-8 space-y-6">
              {/* Accessible breathing circle with reduced-motion support */}
              <div
                role="status"
                aria-live="polite"
                className={`w-44 h-44 rounded-full flex flex-col items-center justify-center border-4 border-teal-400 bg-teal-50 dark:bg-teal-950/40 transition-transform duration-1000 motion-reduce:transition-none ${
                  isRunning && currentPhase.label.includes('Inhale') ? 'scale-110' : 'scale-100'
                }`}
              >
                <span className="text-3xl font-bold text-teal-700 dark:text-teal-300">{secondsLeft}s</span>
                <span className="text-sm font-medium text-slate-700 dark:text-slate-200 mt-1">
                  {currentPhase.label}
                </span>
              </div>

              <div className="flex flex-wrap gap-2 justify-center">
                <Button onClick={() => setIsRunning(!isRunning)} className="bg-teal-600 hover:bg-teal-700 text-white">
                  {isRunning ? <Pause className="w-4 h-4 mr-1.5" /> : <Play className="w-4 h-4 mr-1.5" />}
                  {isRunning ? 'Pause' : totalElapsed > 0 ? 'Resume' : 'Start'}
                </Button>
                <Button variant="outline" onClick={handleReset}>
                  <RotateCcw className="w-4 h-4 mr-1.5" />
                  Reset
                </Button>
                <Button variant="destructive" onClick={() => handleStopAndSave(exercise, totalElapsed)}>
                  <Square className="w-4 h-4 mr-1.5" />
                  Stop &amp; Save
                </Button>
              </div>
              <p className="text-xs text-slate-500">Elapsed: {totalElapsed}s</p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="grounding">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-purple-600" />
                5-4-3-2-1 Sensory Grounding
              </CardTitle>
              <CardDescription>
                A gentle technique to bring your attention back to the present moment when feeling overwhelmed.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {[
                { num: 5, sense: 'See', prompt: 'Name 5 things you can see around you right now.' },
                { num: 4, sense: 'Touch', prompt: 'Notice 4 things you can physically feel (e.g., chair, floor, fabric).' },
                { num: 3, sense: 'Hear', prompt: 'Listen for 3 distinct sounds in your environment.' },
                { num: 2, sense: 'Smell', prompt: 'Notice 2 scents you can smell.' },
                { num: 1, sense: 'Taste', prompt: 'Notice 1 taste or take a slow sip of water.' },
              ].map((step) => (
                <div
                  key={step.num}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex items-start gap-4"
                >
                  <div className="w-9 h-9 rounded-full bg-purple-100 dark:bg-purple-900/40 text-purple-700 dark:text-purple-300 font-bold flex items-center justify-center shrink-0">
                    {step.num}
                  </div>
                  <div>
                    <h3 className="font-semibold">{step.sense}</h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400">{step.prompt}</p>
                  </div>
                </div>
              ))}
              <Button
                onClick={() => handleStopAndSave('grounding_54321', 60)}
                className="bg-purple-600 hover:bg-purple-700 text-white"
              >
                <CheckCircle2 className="w-4 h-4 mr-2" />
                Mark Grounding Complete
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="meditation">
          <Card>
            <CardHeader>
              <CardTitle>Quiet Meditation Timer</CardTitle>
              <CardDescription>Choose a duration and sit comfortably</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col items-center py-8 space-y-6">
              <div className="text-5xl font-bold tabular-nums text-purple-700 dark:text-purple-300">
                {String(Math.floor(meditationSeconds / 60)).padStart(2, '0')}:
                {String(meditationSeconds % 60).padStart(2, '0')}
              </div>
              <div className="flex gap-2">
                {[180, 300, 600].map((sec) => (
                  <Button
                    key={sec}
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setMeditationRunning(false);
                      setMeditationSeconds(sec);
                    }}
                  >
                    {sec / 60} min
                  </Button>
                ))}
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={() => setMeditationRunning(!meditationRunning)}
                  className="bg-purple-600 hover:bg-purple-700 text-white"
                >
                  {meditationRunning ? 'Pause' : 'Start Timer'}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setMeditationRunning(false);
                    setMeditationSeconds(300);
                  }}
                >
                  Reset
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
