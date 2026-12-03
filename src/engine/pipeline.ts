import { availableYears, computeGroupStats, defaultYear, type GroupStats } from './analytics/group';
import type { LlmClient } from './ai/gemini';
import { buildFacts, interpret, quoteChecker, type Interpretation } from './ai/interpret';
import { decodeChatFile, parseWhatsApp } from './parse/whatsapp';
import { buildStory, plannedChapters, type Chapter } from './story/build';
import type { ParsedChat, ProgressFn } from './types';

export interface PipelineOptions {
  year?: number | null;
  llm?: LlmClient | null;
  signal?: AbortSignal;
  onProgress?: ProgressFn;
  queens?: readonly string[];
}

export interface LookbackResult {
  chat: Omit<ParsedChat, 'messages' | 'events'> & { messageCount: number; eventCount: number };
  years: ReturnType<typeof availableYears>;
  stats: GroupStats;
  ai: Interpretation | null;
  aiError: string | null;
  chapters: Chapter[];
}

export function readChat(bytes: Uint8Array, fileName: string, progress: ProgressFn = () => {}): ParsedChat {
  progress({ stage: 'reading', detail: `Opening ${fileName}` });
  const { text, name } = decodeChatFile(bytes, fileName);
  progress({ stage: 'parsing', detail: 'Reading every message' });
  const chat = parseWhatsApp(text, name === '_chat.txt' ? fileName : name);
  progress({ stage: 'parsing', detail: `${chat.messages.length.toLocaleString('en-US')} messages found` });
  return chat;
}

export async function buildLookback(chat: ParsedChat, opts: PipelineOptions = {}): Promise<LookbackResult> {
  const progress = opts.onProgress ?? (() => {});
  const year = opts.year === undefined ? defaultYear(chat) : opts.year;

  progress({ stage: 'analysing', detail: year === null ? 'Counting everything' : `Counting ${year}` });
  const stats = computeGroupStats(chat, year);

  let ai: Interpretation | null = null;
  let aiError: string | null = null;
  if (opts.llm) {
    progress({ stage: 'interpreting', detail: 'Handing out the awards' });
    try {
      ai = await interpret(opts.llm, buildFacts(stats, chat, new Set(opts.queens ?? [])), plannedChapters(stats, { queens: opts.queens }), quoteChecker(chat), opts.signal);
    } catch (e) {
      if (opts.signal?.aborted) throw e;
      aiError = e instanceof Error ? e.message : String(e);
    }
  }

  progress({ stage: 'stories', detail: 'Printing the flyers' });
  const chapters = buildStory(stats, ai, { queens: opts.queens });
  progress({ stage: 'done', detail: `${chapters.length} slides ready` });

  const { messages, events, ...meta } = chat;
  return {
    chat: { ...meta, messageCount: messages.length, eventCount: events.length },
    years: availableYears(chat),
    stats,
    ai,
    aiError,
    chapters,
  };
}
