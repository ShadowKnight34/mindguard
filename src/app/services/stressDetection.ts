import type { MoodEntry, StressInsight } from '../types';

export interface DailyAggregate {
  date: string; // YYYY-MM-DD
  avgMood: number;
  avgStress: number | null;
  count: number;
}

export interface StressorCount {
  stressor: string;
  count: number;
}

export interface TrendSummary {
  sevenDayAvgMood: number | null;
  thirtyDayAvgMood: number | null;
  sevenDayAvgStress: number | null;
  thirtyDayAvgStress: number | null;
  dailyAggregates7d: DailyAggregate[];
  dailyAggregates30d: DailyAggregate[];
  topStressors: StressorCount[];
  insights: StressInsight[];
}

const CONCERNING_PHRASES = [
  'hurt myself', 'harm myself', 'end my life', 'want to die', 'suicide',
  'bunuh diri', 'cederakan diri', 'taknak hidup', 'tidak mahu hidup', 'give up on life',
];

export function hasConcerningReflection(text: string | null | undefined): boolean {
  if (!text) return false;
  const lower = text.toLowerCase();
  return CONCERNING_PHRASES.some((phrase) => lower.includes(phrase));
}

/**
 * Aggregates mood entries by local calendar day (YYYY-MM-DD)
 * to prevent multiple check-ins on the same day from skewing pattern detection.
 */
export function aggregateByDay(entries: MoodEntry[], daysWindow: number): DailyAggregate[] {
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - daysWindow);
  cutoff.setHours(0, 0, 0, 0);

  const byDay = new Map<string, { moodSum: number; stressSum: number; stressCount: number; count: number }>();

  for (const entry of entries) {
    const d = new Date(entry.created_at);
    if (d < cutoff) continue;
    const key = d.toISOString().slice(0, 10);
    const existing = byDay.get(key) ?? { moodSum: 0, stressSum: 0, stressCount: 0, count: 0 };
    existing.moodSum += entry.mood_score;
    existing.count += 1;
    if (typeof entry.stress_level === 'number') {
      existing.stressSum += entry.stress_level;
      existing.stressCount += 1;
    }
    byDay.set(key, existing);
  }

  return Array.from(byDay.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, agg]) => ({
      date,
      avgMood: Number((agg.moodSum / agg.count).toFixed(2)),
      avgStress: agg.stressCount > 0 ? Number((agg.stressSum / agg.stressCount).toFixed(2)) : null,
      count: agg.count,
    }));
}

export function analyzeStressorFrequency(entries: MoodEntry[]): StressorCount[] {
  const counts = new Map<string, number>();
  for (const entry of entries) {
    for (const s of entry.stressors ?? []) {
      counts.set(s, (counts.get(s) ?? 0) + 1);
    }
  }
  return Array.from(counts.entries())
    .map(([stressor, count]) => ({ stressor, count }))
    .sort((a, b) => b.count - a.count);
}

export function analyzeStressPatterns(entries: MoodEntry[]): TrendSummary {
  const daily7 = aggregateByDay(entries, 7);
  const daily30 = aggregateByDay(entries, 30);

  const avg = (nums: number[]) =>
    nums.length > 0 ? Number((nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(2)) : null;

  const sevenDayAvgMood = avg(daily7.map((d) => d.avgMood));
  const thirtyDayAvgMood = avg(daily30.map((d) => d.avgMood));
  const sevenDayAvgStress = avg(daily7.map((d) => d.avgStress).filter((v): v is number => v !== null));
  const thirtyDayAvgStress = avg(daily30.map((d) => d.avgStress).filter((v): v is number => v !== null));

  const topStressors = analyzeStressorFrequency(entries);
  const insights: StressInsight[] = [];

  // 1. Supportive workflow for concerning reflections (never relies solely on sentiment)
  const recentConcerning = entries.slice(0, 5).some((e) => hasConcerningReflection(e.reflection));
  if (recentConcerning) {
    insights.push({
      id: 'supportive-outreach',
      type: 'supportive',
      title: 'Support is available whenever you need it',
      description:
        'Some of your recent reflections suggest you may be going through a very difficult time. You do not have to carry this alone.',
      triggerExplanation: 'Triggered by specific distress phrases in a recent written reflection.',
      suggestions: [
        'Reach out to a trusted friend, family member, or campus counselor.',
        'Contact Befrienders KL (03-7627 2929) or Talian Kasih (15999) for free, confidential support.',
      ],
      showSupportResources: true,
    });
  }

  // 2. Insufficient history guard
  if (daily7.length < 3) {
    insights.push({
      id: 'insufficient-history',
      type: 'info',
      title: 'Building your wellbeing baseline',
      description:
        'Check in on at least 3 separate days this week to unlock personalized 7-day stress and mood pattern insights.',
      triggerExplanation: `Currently ${daily7.length} distinct check-in day(s) recorded in the last 7 days.`,
      suggestions: ['Try a quick 30-second daily check-in at the same time each evening.'],
      showSupportResources: false,
    });
    return {
      sevenDayAvgMood,
      thirtyDayAvgMood,
      sevenDayAvgStress,
      thirtyDayAvgStress,
      dailyAggregates7d: daily7,
      dailyAggregates30d: daily30,
      topStressors,
      insights,
    };
  }

  // 3. Repeated negative mood detection (3+ distinct days with avgMood <= 2.2)
  const lowMoodDays = daily7.filter((d) => d.avgMood <= 2.2);
  if (lowMoodDays.length >= 3) {
    insights.push({
      id: 'repeated-low-mood',
      type: 'pattern',
      title: 'Repeated low mood days noticed',
      description: `You recorded low mood on ${lowMoodDays.length} separate days over the past week.`,
      triggerExplanation: `Triggered because ${lowMoodDays.length} distinct days had an average mood score of 2.2 or below.`,
      suggestions: [
        'Consider scheduling a short break or a 10-minute walk.',
        'Try the guided breathing or 5-4-3-2-1 grounding exercise in the Wellness Toolkit.',
        'If low mood persists, speaking with a counselor can help.',
      ],
      showSupportResources: true,
    });
  }

  // 4. Consecutive days of elevated self-reported stress (3+ consecutive days >= 7)
  let maxConsecutiveHighStress = 0;
  let currentStreak = 0;
  for (const d of daily7) {
    if (d.avgStress !== null && d.avgStress >= 7) {
      currentStreak += 1;
      maxConsecutiveHighStress = Math.max(maxConsecutiveHighStress, currentStreak);
    } else {
      currentStreak = 0;
    }
  }
  if (maxConsecutiveHighStress >= 3) {
    insights.push({
      id: 'consecutive-high-stress',
      type: 'pattern',
      title: 'Consecutive days of elevated stress',
      description: `Your self-reported stress has been 7/10 or higher for ${maxConsecutiveHighStress} consecutive days.`,
      triggerExplanation: `Triggered by ${maxConsecutiveHighStress} consecutive distinct days with average stress >= 7/10.`,
      suggestions: [
        'Break large tasks into smaller 25-minute blocks with short rests.',
        'Review your Self-Care Plan and pick one low-effort restorative activity.',
      ],
      showSupportResources: true,
    });
  }

  // 5. Rising stress pattern detection (recent 3 days vs earlier days in 7d window)
  const stressDays = daily7.filter((d) => d.avgStress !== null);
  if (stressDays.length >= 5) {
    const recent3 = stressDays.slice(-3);
    const earlier = stressDays.slice(0, -3);
    const recentAvg = recent3.reduce((s, d) => s + (d.avgStress ?? 0), 0) / recent3.length;
    const earlierAvg = earlier.reduce((s, d) => s + (d.avgStress ?? 0), 0) / earlier.length;
    if (recentAvg - earlierAvg >= 1.5) {
      insights.push({
        id: 'rising-stress',
        type: 'pattern',
        title: 'Rising stress trend',
        description: `Your average stress increased from ${earlierAvg.toFixed(1)} to ${recentAvg.toFixed(1)} in recent days.`,
        triggerExplanation: 'Triggered by a >= 1.5 point increase in recent 3-day average stress compared to earlier this week.',
        suggestions: [
          'Identify what changed in the last 3 days and see if any commitments can be postponed.',
          'Prioritize sleep quality tonight.',
        ],
        showSupportResources: false,
      });
    }
  }

  // 6. Top stressor insight
  if (topStressors.length > 0 && insights.length === 0) {
    insights.push({
      id: 'top-stressor',
      type: 'info',
      title: `Most frequent stressor: ${topStressors[0].stressor}`,
      description: `${topStressors[0].stressor} appeared in ${topStressors[0].count} of your check-ins.`,
      triggerExplanation: 'Calculated from your selected stressor categories.',
      suggestions: ['Consider adding a targeted self-care task to help manage this area.'],
      showSupportResources: false,
    });
  }

  return {
    sevenDayAvgMood,
    thirtyDayAvgMood,
    sevenDayAvgStress,
    thirtyDayAvgStress,
    dailyAggregates7d: daily7,
    dailyAggregates30d: daily30,
    topStressors,
    insights,
  };
}
