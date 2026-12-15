import type { SentimentLabel } from '../types';

export interface EvalSample {
  id: string;
  text: string;
  language: 'en' | 'ms' | 'mixed';
  expected: Exclude<SentimentLabel, 'uncertain'>;
}

export const SENTIMENT_EVAL_DATASET: EvalSample[] = [
  // English samples
  { id: 'en-1', text: 'I feel calm and grateful after finishing my assignment early.', language: 'en', expected: 'positive' },
  { id: 'en-2', text: 'Great day today, had a relaxing walk and slept well.', language: 'en', expected: 'positive' },
  { id: 'en-3', text: 'I am proud of myself for taking a break when I needed it.', language: 'en', expected: 'positive' },
  { id: 'en-4', text: 'I am not sad anymore, feeling much better now.', language: 'en', expected: 'positive' },
  { id: 'en-5', text: 'Attended two lectures and had lunch on campus.', language: 'en', expected: 'neutral' },
  { id: 'en-6', text: 'Normal Tuesday, studying at the library for a few hours.', language: 'en', expected: 'neutral' },
  { id: 'en-7', text: 'Feeling overwhelmed and stressed with three deadlines this week.', language: 'en', expected: 'negative' },
  { id: 'en-8', text: 'I am exhausted and anxious about my upcoming exams.', language: 'en', expected: 'negative' },
  { id: 'en-9', text: 'I do not feel good today, very tired and frustrated.', language: 'en', expected: 'negative' },
  { id: 'en-10', text: 'Not happy with how my presentation went, feeling down.', language: 'en', expected: 'negative' },

  // Bahasa Melayu samples
  { id: 'ms-1', text: 'Saya rasa tenang dan bersyukur hari ini.', language: 'ms', expected: 'positive' },
  { id: 'ms-2', text: 'Alhamdulillah, semua tugasan berjalan lancar dan saya sangat gembira.', language: 'ms', expected: 'positive' },
  { id: 'ms-3', text: 'Hari ini saya pergi ke kelas dan makan tengah hari bersama kawan.', language: 'ms', expected: 'neutral' },
  { id: 'ms-4', text: 'Biasa sahaja hari ini, tiada apa yang luar biasa.', language: 'ms', expected: 'neutral' },
  { id: 'ms-5', text: 'Saya sangat penat dan tertekan dengan kerja kursus minggu ini.', language: 'ms', expected: 'negative' },
  { id: 'ms-6', text: 'Rasa risau dan sedih sebab peperiksaan semakin dekat.', language: 'ms', expected: 'negative' },
  { id: 'ms-7', text: 'Saya tidak gembira hari ini, kepala pening dan serabut.', language: 'ms', expected: 'negative' },
  { id: 'ms-8', text: 'Tak tenang langsung malam ni, susah nak tidur.', language: 'ms', expected: 'negative' },

  // Mixed-language (English + Bahasa Melayu) samples
  { id: 'mix-1', text: 'Today was super lega, finally submitted my FYP draft!', language: 'mixed', expected: 'positive' },
  { id: 'mix-2', text: 'Feeling sangat bersyukur for my supportive friends.', language: 'mixed', expected: 'positive' },
  { id: 'mix-3', text: 'Penat sangat today, too many deadlines and meetings.', language: 'mixed', expected: 'negative' },
  { id: 'mix-4', text: 'I am so serabut and stressed with this semester.', language: 'mixed', expected: 'negative' },
  { id: 'mix-5', text: 'Just finished kelas pagi, now heading to library.', language: 'mixed', expected: 'neutral' },
  { id: 'mix-6', text: 'Tak happy langsung with my quiz result today.', language: 'mixed', expected: 'negative' },
];
