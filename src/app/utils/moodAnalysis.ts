// Mock data storage (in a real app, this would be in a database)
export interface MoodEntry {
  id: string;
  date: string;
  mood: 'great' | 'good' | 'okay' | 'sad' | 'stressed';
  reflection: string;
  stressLevel: number;
  sentimentScore: number;
}

// Simple sentiment analysis function
export function analyzeSentiment(text: string): number {
  const lowerText = text.toLowerCase();
  
  // Negative keywords
  const negativeWords = [
    'stressed', 'anxious', 'worried', 'tired', 'exhausted', 'overwhelmed',
    'depressed', 'sad', 'hopeless', 'alone', 'afraid', 'scared', 'panic',
    'burnout', 'struggle', 'difficult', 'hard', 'pain', 'hurt', 'cry',
    'terrible', 'awful', 'bad', 'worse', 'worst', 'hate', 'angry'
  ];
  
  // Positive keywords
  const positiveWords = [
    'happy', 'great', 'good', 'excellent', 'wonderful', 'amazing', 'love',
    'joy', 'excited', 'grateful', 'thankful', 'peaceful', 'calm', 'relaxed',
    'confident', 'proud', 'hopeful', 'optimistic', 'blessed', 'fun', 'enjoy'
  ];
  
  let score = 0;
  
  negativeWords.forEach(word => {
    const regex = new RegExp(`\\b${word}\\b`, 'gi');
    const matches = lowerText.match(regex);
    if (matches) score -= matches.length;
  });
  
  positiveWords.forEach(word => {
    const regex = new RegExp(`\\b${word}\\b`, 'gi');
    const matches = lowerText.match(regex);
    if (matches) score += matches.length;
  });
  
  // Normalize to 0-100 scale (50 is neutral)
  return Math.max(0, Math.min(100, 50 + (score * 10)));
}

export function calculateStressLevel(mood: string, sentimentScore: number): number {
  const moodScores: Record<string, number> = {
    'great': 10,
    'good': 30,
    'okay': 50,
    'sad': 70,
    'stressed': 90
  };
  
  const moodScore = moodScores[mood] || 50;
  const sentimentStress = 100 - sentimentScore;
  
  // Weight: 40% mood, 60% sentiment
  return Math.round((moodScore * 0.4) + (sentimentStress * 0.6));
}

export function getStressCategory(level: number): {
  label: string;
  color: string;
  bgColor: string;
  description: string;
} {
  if (level < 30) {
    return {
      label: 'Low',
      color: 'text-green-700',
      bgColor: 'bg-green-100',
      description: 'You\'re doing great! Keep up the positive habits.'
    };
  } else if (level < 50) {
    return {
      label: 'Mild',
      color: 'text-blue-700',
      bgColor: 'bg-blue-100',
      description: 'Some stress is normal. Practice self-care regularly.'
    };
  } else if (level < 70) {
    return {
      label: 'Moderate',
      color: 'text-yellow-700',
      bgColor: 'bg-yellow-100',
      description: 'Consider trying stress-relief techniques or talking to someone.'
    };
  } else if (level < 85) {
    return {
      label: 'High',
      color: 'text-orange-700',
      bgColor: 'bg-orange-100',
      description: 'Your stress levels are elevated. Reach out for support.'
    };
  } else {
    return {
      label: 'Critical',
      color: 'text-red-700',
      bgColor: 'bg-red-100',
      description: 'Please seek professional help. You don\'t have to face this alone.'
    };
  }
}

export function getMoodEmoji(mood: string): string {
  const moodEmojis: Record<string, string> = {
    'great': '😄',
    'good': '😊',
    'okay': '😐',
    'sad': '😢',
    'stressed': '😰'
  };
  return moodEmojis[mood] || '😐';
}

export function getCopingStrategies(stressLevel: number): string[] {
  if (stressLevel < 30) {
    return [
      'Continue your daily routine',
      'Practice gratitude journaling',
      'Stay connected with friends and family',
      'Maintain regular exercise'
    ];
  } else if (stressLevel < 50) {
    return [
      'Take short breaks throughout the day',
      'Practice deep breathing exercises',
      'Go for a walk in nature',
      'Listen to calming music',
      'Set boundaries with work/study'
    ];
  } else if (stressLevel < 70) {
    return [
      'Schedule time for relaxation daily',
      'Try guided meditation (10-15 minutes)',
      'Reach out to a trusted friend',
      'Prioritize sleep and nutrition',
      'Consider talking to a counselor',
      'Practice progressive muscle relaxation'
    ];
  } else {
    return [
      'Reach out to a mental health professional',
      'Contact a support hotline immediately',
      'Talk to someone you trust today',
      'Take a break from stressful activities',
      'Practice grounding techniques (5-4-3-2-1)',
      'Avoid being alone - seek companionship'
    ];
  }
}

// Local storage helpers
const STORAGE_KEY = 'mindguard_entries';

export function saveEntry(entry: MoodEntry): void {
  const entries = getEntries();
  entries.unshift(entry);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
}

export function getEntries(): MoodEntry[] {
  const stored = localStorage.getItem(STORAGE_KEY);
  return stored ? JSON.parse(stored) : [];
}

export function getRecentEntries(count: number = 7): MoodEntry[] {
  return getEntries().slice(0, count);
}

export function detectPatterns(): {
  hasRisingTrend: boolean;
  consecutiveHighStress: number;
  averageStress: number;
} {
  const recent = getRecentEntries(7);
  
  if (recent.length < 3) {
    return { hasRisingTrend: false, consecutiveHighStress: 0, averageStress: 0 };
  }
  
  // Check for rising trend
  let risingCount = 0;
  for (let i = 0; i < recent.length - 1; i++) {
    if (recent[i].stressLevel > recent[i + 1].stressLevel) {
      risingCount++;
    }
  }
  const hasRisingTrend = risingCount >= (recent.length - 1) / 2;
  
  // Count consecutive high stress days
  let consecutiveHighStress = 0;
  for (const entry of recent) {
    if (entry.stressLevel >= 70) {
      consecutiveHighStress++;
    } else {
      break;
    }
  }
  
  // Calculate average
  const averageStress = recent.reduce((sum, e) => sum + e.stressLevel, 0) / recent.length;
  
  return { hasRisingTrend, consecutiveHighStress, averageStress };
}
