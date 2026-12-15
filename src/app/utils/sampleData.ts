import { saveEntry, type MoodEntry } from './moodAnalysis';

// Function to seed sample data for demonstration purposes
export function seedSampleData() {
  // Check if data already exists
  const existing = localStorage.getItem('mindguard_entries');
  if (existing) {
    return; // Don't overwrite existing data
  }

  const today = new Date();
  
  const sampleEntries: MoodEntry[] = [
    {
      id: '1',
      date: new Date(today.getTime() - 6 * 24 * 60 * 60 * 1000).toISOString(),
      mood: 'good',
      reflection: 'Had a productive day at work. Completed my project on time and got positive feedback from my team. Feeling accomplished and grateful.',
      stressLevel: 25,
      sentimentScore: 75
    },
    {
      id: '2',
      date: new Date(today.getTime() - 5 * 24 * 60 * 60 * 1000).toISOString(),
      mood: 'okay',
      reflection: 'Classes were okay today. A bit tired from staying up late studying. Need to manage my time better but overall feeling stable.',
      stressLevel: 45,
      sentimentScore: 55
    },
    {
      id: '3',
      date: new Date(today.getTime() - 4 * 24 * 60 * 60 * 1000).toISOString(),
      mood: 'stressed',
      reflection: 'Overwhelmed with upcoming deadlines. Multiple assignments due next week and I feel behind. Having trouble sleeping because of worry.',
      stressLevel: 75,
      sentimentScore: 30
    },
    {
      id: '4',
      date: new Date(today.getTime() - 3 * 24 * 60 * 60 * 1000).toISOString(),
      mood: 'sad',
      reflection: 'Feeling lonely today. Friends are all busy and I miss my family. The stress from work is getting to me. Need to reach out to someone.',
      stressLevel: 65,
      sentimentScore: 35
    },
    {
      id: '5',
      date: new Date(today.getTime() - 2 * 24 * 60 * 60 * 1000).toISOString(),
      mood: 'okay',
      reflection: 'Took a break and went for a walk. It helped clear my mind. Still worried about work but trying to stay positive and take things one step at a time.',
      stressLevel: 50,
      sentimentScore: 50
    },
    {
      id: '6',
      date: new Date(today.getTime() - 1 * 24 * 60 * 60 * 1000).toISOString(),
      mood: 'good',
      reflection: 'Talked to a friend and it really helped. Finished one of my assignments early. Feeling more optimistic and in control. Grateful for the support.',
      stressLevel: 30,
      sentimentScore: 70
    },
    {
      id: '7',
      date: today.toISOString(),
      mood: 'great',
      reflection: 'Woke up feeling refreshed! Exercise this morning really boosted my mood. Things are looking better and I feel more equipped to handle challenges. Excited for what is ahead.',
      stressLevel: 20,
      sentimentScore: 85
    }
  ];

  // Save in reverse order so most recent is first
  sampleEntries.reverse().forEach(entry => saveEntry(entry));
}
