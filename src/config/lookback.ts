export const AI_LIMITS = {
  maxRetries: 1,
  maxWordCandidates: 150,
  maxBusyDays: 5,
  maxSamplePerDay: 40,
  maxAwardees: 80,
  maxSamplePerMember: 6,
} as const;

export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';

export const MAX_AWARDS = 70;

export const AWARD_IDEAS = [
  'Chief Disturber',
  'Minister of Voice Notes',
  'Professional Spectator',
  'Most Likely to Reply "Lol" to an Emergency',
  'CEO of "Who Has the Material?"',
  'Head of Late-Night Gist',
  'Sticker Distribution Agent',
  'Breaking News Correspondent',
  'The Human Alarm Clock',
  'Typing… Forever',
  'Deleted It Before Anyone Saw',
  'Answers Questions Nobody Asked',
  'Lover Boy of the Department',
  'Sugar Mommy (Allegedly)',
  'Odogwu of the Comment Section',
  'Certified Yapper, Zero Facts',
  'Says Rubbish With Full Chest',
  'Bookworm Who Reads the Syllabus',
  'Motivational Speaker Nobody Booked',
  'President of the Ignore Club',
  'Here Only for Gist, Not Class',
  'Main Character Energy',
  'The Group Pastor',
  'Forwarded Many Times Specialist',
] as const;
