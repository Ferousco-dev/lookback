export const CHAPTER_IDS = [
  'cover',
  'headline-act',
  'top-yappers',
  'best-duo',
  'night-crew',
  'course-rep',
  'exam-season',
  'by-the-numbers',
  'words-of-year',
  'the-plug',
  'voice-notes',
  'ask-and-answer',
  'deleted',
  'awards',
  'final-flyer',
  'board',
  'weekdays',
] as const;

export const CODE_ONLY: ReadonlySet<string> = new Set(['board', 'weekdays']);

export type ChapterId = (typeof CHAPTER_IDS)[number];

export interface Caption {
  headline: string;
  body: string;
}
