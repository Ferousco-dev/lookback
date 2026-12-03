import type { Chapter } from '../engine/story/build';

export interface Deck {
  groupName: string | null;
  year: number | null;
  from: string;
  to: string;
  aiUsed: boolean;
  generatedAt: string;
  chapters: Chapter[];
}
