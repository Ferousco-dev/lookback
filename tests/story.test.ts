import { describe, expect, it, vi } from 'vitest';
import { createSession } from '../src/app/session';
import { computeGroupStats } from '../src/engine/analytics/group';
import type { GenerateRequest, LlmClient } from '../src/engine/ai/gemini';
import { buildFacts, displayName, quoteChecker, validate } from '../src/engine/ai/interpret';
import { parseWhatsApp } from '../src/engine/parse/whatsapp';
import { buildLookback } from '../src/engine/pipeline';
import { buildStory } from '../src/engine/story/build';
import { renderChat, sampleMessages } from './fixtures/sample-chat';

const chat = parseWhatsApp(renderChat(sampleMessages(), 'ios'));
const stats = computeGroupStats(chat, 2026);
const facts = buildFacts(stats, chat);

function fakeLlm(response: unknown): LlmClient & { calls: GenerateRequest[] } {
  const calls: GenerateRequest[] = [];
  return {
    calls,
    async generateJson<T>(req: GenerateRequest) {
      calls.push(req);
      return response as T;
    },
  };
}

const good = {
  wordsOfTheYear: ['omo test is tomorrow', 'omo', 'not a candidate'],
  burstTopics: [{ index: 0, topic: 'Panic before the 201 test' }],
  awards: [
    { member: 'Tobi', title: 'Minister of Voice Notes', reason: 'Would rather talk than type.' },
    { member: 'Kemi A.', title: 'Sticker Distribution Agent', reason: 'Fluent in stickers.' },
    { member: 'Zainab', title: 'CEO of Who Has the Material', reason: 'Asks before the lecturer finishes.' },
    { member: 'Nobody', title: 'Ghost', reason: 'Not in the group.' },
    { member: 'Tobi', title: 'Second Title', reason: 'Second award for the same person.' },
    { member: 'Femi', title: 'Minister of Voice Notes', reason: 'Same title twice.' },
  ],
  courseRep: { member: 'Course Rep 📚', reason: 'First with every announcement.' },
  groupPersonality: { title: 'The Night Shift', line: 'Never fully asleep.' },
  captions: [
    { chapter: 'cover', headline: 'SWE, the year in messages', body: 'Here is how the class talked.' },
    { chapter: 'top-yappers', headline: 'Someone sent 99,999 messages', body: 'Invented.' },
    { chapter: 'deleted', headline: 'Secrets were kept', body: 'As Tobi said, the lecturer said test is next week.' },
  ],
};

describe('facts sent to Gemini', () => {
  it('masks phone-number names and strips links', () => {
    const json = JSON.stringify(facts);
    expect(json).not.toContain('801 234 5678');
    expect(json).toContain('### *** 678');
    expect(json).not.toContain('5678');
    expect(json).not.toContain('drive.google.com');
  });

  it('only offers word candidates the code counted', () => {
    expect(facts.wordCandidates.every((c) => c.count >= 3)).toBe(true);
  });
});

describe('validate', () => {
  const out = validate(good, facts, quoteChecker(chat));

  it('keeps only words of the year that the code counted, with the real count', () => {
    expect(out.wordsOfTheYear.map((w) => w.text)).toEqual(['omo test is tomorrow', 'omo']);
    expect(out.wordsOfTheYear[0]!.count).toBe(stats.wordCandidates.phrases.find((p) => p.key === 'omo test is tomorrow')!.count);
  });

  it('gives each real member at most one award', () => {
    expect(out.awards.map((a) => [a.member, a.title])).toEqual([
      ['Tobi', 'Minister of Voice Notes'],
      ['Kemi A.', 'Sticker Distribution Agent'],
      ['Zainab', 'CEO of Who Has the Material'],
    ]);
    expect(out.courseRep).toEqual({ member: 'Course Rep 📚', reason: 'First with every announcement.' });
  });

  it('drops invented numbers and quoted messages', () => {
    expect(out.captions.cover).toBeDefined();
    expect(out.captions['top-yappers']).toBeUndefined();
    expect(out.captions.deleted).toBeUndefined();
    expect(out.dropped.map((d) => d.reason)).toEqual(expect.arrayContaining(['numbers not in facts: 99,999', 'quotes a message']));
  });
});

describe('story', () => {
  it('builds every supported slide with plain text when there is no AI', () => {
    const chapters = buildStory(stats, null);
    const ids = chapters.map((c) => c.id);
    expect(ids[0]).toBe('cover');
    expect(ids.at(-1)).toBe('final-flyer');
    expect(ids).toEqual(expect.arrayContaining(['headline-act', 'top-yappers', 'night-crew', 'course-rep']));
    expect(ids).not.toContain('silent-majority' as never);
    expect(ids).toContain('awards');
    const hall = chapters.find((c) => c.id === 'awards');
    expect(hall?.id === 'awards' && hall.data.awards.length).toBeGreaterThanOrEqual(10);
    expect(ids).not.toContain('voice-notes');
    for (const c of chapters) {
      expect(c.captionSource).toBe('fallback');
      expect(`${c.caption.headline} ${c.caption.body}`).not.toMatch(/undefined|NaN|null|\[object/);
    }
  });

  it('does not repeat the year when the group name has it', () => {
    const chapters = buildStory(stats, null);
    expect(chapters[0]!.caption.headline).toBe('2026: the group chat that never rested');
    expect(chapters.at(-1)!.caption.headline).toBe('That was SWE 2026');
  });

  it('hides words of the year without Gemini, since raw phrases are fragments', () => {
    expect(buildStory(stats, null).map((c) => c.id)).not.toContain('words-of-year');
  });

  it('shows phone-number members safely', () => {
    expect(displayName('+234 801 234 5678')).toBe('### *** 678');
    expect(JSON.stringify(buildStory(stats, null))).not.toContain('801 234 5678');
  });

  it('builds the full wrap with AI in one call', async () => {
    const llm = fakeLlm(good);
    const result = await buildLookback(chat, { year: 2026, llm });
    expect(llm.calls).toHaveLength(1);
    const ids = result.chapters.map((c) => c.id);
    expect(ids).toContain('awards');
    expect(result.chapters.find((c) => c.id === 'course-rep')!.data).toMatchObject({ source: 'ai', name: 'Course Rep 📚' });
    expect(result.chapters.find((c) => c.id === 'headline-act')!.data).toMatchObject({ topic: 'Panic before the 201 test' });
    expect(result.chapters.find((c) => c.id === 'cover')!.captionSource).toBe('ai');
  });

  it('still builds when Gemini fails', async () => {
    const llm: LlmClient = {
      async generateJson() {
        throw new Error('quota');
      },
    };
    const result = await buildLookback(chat, { year: 2026, llm });
    expect(result.aiError).toBe('quota');
    expect(result.chapters.length).toBeGreaterThan(8);
  });
});

describe('session', () => {
  it('goes from idle to ready and can switch year', async () => {
    const parse = vi.fn(async () => chat);
    const session = createSession({ parse });
    await session.load(new File(['x'], 'chat.txt'));
    expect(session.getState().status).toBe('ready');
    await session.setYear(null);
    const s = session.getState();
    expect(s.status === 'ready' && s.year).toBe(null);
    expect(parse).toHaveBeenCalledTimes(1);
  });
});
