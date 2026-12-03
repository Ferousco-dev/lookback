import { AI_LIMITS, AWARD_IDEAS, MAX_AWARDS } from '../../config/lookback';
import { wordsIn, type GroupStats } from '../analytics/group';
import { CHAPTER_IDS, type Caption, type ChapterId } from '../story/ids';
import type { ChatMessage, ParsedChat } from '../types';
import type { LlmClient, Schema } from './gemini';

export interface Award {
  member: string;
  title: string;
  reason: string;
}

export interface Interpretation {
  wordsOfTheYear: { text: string; count: number }[];
  burstTopics: Record<number, string>;
  awards: Award[];
  courseRep: { member: string; reason: string } | null;
  groupPersonality: { title: string; line: string } | null;
  captions: Partial<Record<ChapterId, Caption>>;
  dropped: { field: string; reason: string }[];
}

const CHAPTER_BRIEFS: Record<ChapterId, string> = {
  cover: 'Opening flyer for the whole group and year. Do not repeat the group name in the headline.',
  'headline-act': 'Only the single busiest burst, FACTS.bursts[0]: its day, message count and what it was about.',
  'top-yappers': 'The members who sent the most messages, FACTS.leaders.talkers.',
  'best-duo': 'The two members who reply to each other the most, FACTS.duo.',
  'night-crew': 'The hour of the day the group is busiest (FACTS.rhythm.peakHour) and who stays up after midnight, FACTS.leaders.night.',
  'course-rep': 'The member who posts announcements and keeps everyone informed.',
  'exam-season': 'How activity rose and fell across the months, and the loudest spikes.',
  'by-the-numbers': 'The whole year in raw counts: words, photos, voice notes, links, longest streak, busiest weekday.',
  'words-of-year': 'The words and phrases this group lived on (your wordsOfTheYear picks).',
  'the-plug': 'Who shares the most links, files and materials, FACTS.leaders.links.',
  'voice-notes': 'Voice notes and stickers, FACTS.leaders.voiceNotes and FACTS.leaders.stickers.',
  'ask-and-answer': 'Who asked the most questions and who answered the most.',
  deleted: 'Deleted messages, FACTS.totals.deleted and FACTS.leaders.deleted.',
  awards: 'The Hall of Fame, a long list of awards for everyone: hype up the ceremony, no single winner.',
  'final-flyer': 'Closing flyer, a warm sign-off for the year.',
  board: '',
  weekdays: '',
};

const PHONE_NAME = /^\+?[\d\s()-]{7,}$/;
const NUMBER_RE = /\d[\d,]*(?:\.\d+)?/g;

export function displayName(name: string): string {
  return PHONE_NAME.test(name) ? `### *** ${name.replace(/\D/g, '').slice(-3)}` : name;
}

const hourLabel = (h: number | null) => (h === null ? null : h === 0 ? '12 AM' : h === 12 ? '12 PM' : h < 12 ? `${h} AM` : `${h - 12} PM`);
const dayLabel = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const monthLabel = (key: string | null) => (key ? new Date(`${key}-01T00:00:00Z`).toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' }) : null);

function scrub(text: string): string {
  return text
    .replace(/https?:\/\/\S+/g, '[link]')
    .replace(/@\d+/g, '@member')
    .replace(/\+?\d[\d\s-]{6,}\d/g, '[number]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 140);
}

function spread<T>(items: readonly T[], n: number): T[] {
  if (items.length <= n) return [...items];
  const step = items.length / n;
  return Array.from({ length: n }, (_, i) => items[Math.floor(i * step)]!);
}

export function buildFacts(stats: GroupStats, chat: ParsedChat) {
  const texts = chat.messages.filter((m) => m.kind === 'text' && m.text.trim());
  const sampleFor = (pick: (m: ChatMessage) => boolean, n: number) => spread(texts.filter(pick), n).map((m) => scrub(m.text)).filter(Boolean);
  const awardees = stats.members.filter((m) => displayName(m.name).trim().length > 0).slice(0, AI_LIMITS.maxAwardees);

  return {
    group: { name: stats.groupName, year: stats.scope.year, from: stats.scope.from && dayLabel(stats.scope.from), to: stats.scope.to && dayLabel(stats.scope.to) },
    totals: stats.totals,
    rhythm: { peakHour: hourLabel(stats.rhythm.peakHour), nightSharePercent: Math.round(stats.rhythm.nightShare * 100) },
    duo: stats.duo && { members: [displayName(stats.duo.a), displayName(stats.duo.b)], replies: stats.duo.count },
    busiestDay: stats.days.busiest && { date: dayLabel(stats.days.busiest.date), messages: stats.days.busiest.count },
    longestStreakDays: stats.days.longestStreak?.days ?? null,
    peakMonth: monthLabel(stats.peakMonth),
    quietestMonth: monthLabel(stats.quietestMonth),
    leaders: Object.fromEntries(
      Object.entries(stats.leaders).map(([k, v]) => [k, Array.isArray(v) ? v.slice(0, 3).map((c) => ({ member: displayName(c.key), count: c.count })) : v && { member: displayName(v.name), words: v.words }]),
    ),
    bursts: stats.bursts.slice(0, AI_LIMITS.maxBusyDays).map((b, index) => ({
      index,
      date: dayLabel(b.date),
      messages: b.count,
      members: b.members,
      sample: sampleFor((m) => m.ts >= b.start && m.ts <= b.end, AI_LIMITS.maxSamplePerDay),
    })),
    wordCandidates: [...stats.wordCandidates.phrases, ...stats.wordCandidates.words].slice(0, AI_LIMITS.maxWordCandidates).map((c) => ({ text: c.key, count: c.count })),
    members: awardees.map((s) => ({
      member: displayName(s.name),
      messages: s.messages,
      night: s.night,
      voiceNotes: s.media.audio ?? 0,
      stickers: s.media.sticker ?? 0,
      links: s.links,
      questions: s.questions,
      answers: s.answers,
      starters: s.starters,
      deleted: s.deleted,
      sample: sampleFor((m) => m.author === s.name, AI_LIMITS.maxSamplePerMember),
    })),
  };
}

export type Facts = ReturnType<typeof buildFacts>;

const SYSTEM = `You write the copy for Lookback, a year in review of one WhatsApp group chat, in the spirit of Spotify Wrapped.
The group is usually Nigerian university classmates. Your job is to make the whole class laugh out loud and screenshot every slide.

Voice: very funny. Write like the funniest person in the class: Nigerian campus humour, a sprinkle of Pidgin where it lands ("omo", "e no easy", "na so"), playful exaggeration, savage but loving. Never flat, never corporate, never motivational.

Rules:
- Every joke must be built on something real in FACTS. Use only numbers that appear in FACTS; never calculate or invent one.
- Never quote a message word for word. Joke about habits, timing and topics, not what someone said.
- Tease, never wound: nothing about anyone's looks, intelligence, grades, real money, religion or health. No slurs, no sexual content, never claim two real members are actually dating. Playful persona titles are welcome when a member's vibe fits (sweet-talking everyone, lots of hearts = Lover Boy; generous, always settling people = Sugar Mommy (Allegedly)); keep them obviously a joke.
- Words of the year must be chosen from FACTS.wordCandidates exactly as written: pick 5 to 8 that feel like this group's slang or running jokes, skipping plain filler.
- For each burst, give a topic of at most 8 words saying what the group was talking about. No names.
- Awards: be wildly creative. Hand a funny made-up title (at most 8 words) to as many members in FACTS.members as you can, up to ${MAX_AWARDS}, one title each, no two the same. Read each member's sample to find their persona: the lover boy, the sugar mommy, the one who says rubbish with full chest, the bookworm, the pastor, the gist merchant, the motivational speaker, the ghost. Styles to riff on, not copy: ${AWARD_IDEAS.join('; ')}. Each gets a one-line reason built on their real numbers or habits, written like a roast at a dinner award night.
- courseRep: the member who posts announcements and keeps everyone informed, with a funny one-line reason.
- groupPersonality: a short funny title for the whole group and one line explaining it.
- captions: one per chapter in CHAPTERS, in order. Headline up to 9 words, body up to 30 words. Each caption must be funny. No hashtags.`;

function schemaFor(chapters: readonly ChapterId[], members: string[], bursts: number): Schema {
  return {
    type: 'OBJECT',
    properties: {
      wordsOfTheYear: { type: 'ARRAY', items: { type: 'STRING' } },
      burstTopics: {
        type: 'ARRAY',
        items: { type: 'OBJECT', properties: { index: { type: 'INTEGER' }, topic: { type: 'STRING' } }, required: ['index', 'topic'] },
      },
      awards: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: {
            member: { type: 'STRING', enum: members.length ? members : ['none'] },
            title: { type: 'STRING' },
            reason: { type: 'STRING' },
          },
          required: ['member', 'title', 'reason'],
        },
      },
      courseRep: {
        type: 'OBJECT',
        properties: { member: { type: 'STRING', enum: members.length ? members : ['none'] }, reason: { type: 'STRING' } },
        required: ['member', 'reason'],
      },
      groupPersonality: { type: 'OBJECT', properties: { title: { type: 'STRING' }, line: { type: 'STRING' } }, required: ['title', 'line'] },
      captions: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: { chapter: { type: 'STRING', enum: [...chapters] }, headline: { type: 'STRING' }, body: { type: 'STRING' } },
          required: ['chapter', 'headline', 'body'],
        },
      },
    },
    required: bursts ? ['wordsOfTheYear', 'burstTopics', 'awards', 'courseRep', 'groupPersonality', 'captions'] : ['wordsOfTheYear', 'awards', 'courseRep', 'groupPersonality', 'captions'],
  };
}

interface Raw {
  wordsOfTheYear?: string[];
  burstTopics?: { index?: number; topic?: string }[];
  awards?: { member?: string; title?: string; reason?: string }[];
  courseRep?: { member?: string; reason?: string };
  groupPersonality?: { title?: string; line?: string };
  captions?: { chapter?: string; headline?: string; body?: string }[];
}

export async function interpret(
  client: LlmClient,
  facts: Facts,
  chapters: readonly ChapterId[],
  isQuote: (text: string) => boolean = () => false,
  signal?: AbortSignal,
): Promise<Interpretation> {
  const raw = await client.generateJson<Raw>({
    system: SYSTEM,
    prompt: [
      `CHAPTERS (write each caption about its own subject only):\n${JSON.stringify(chapters.map((id) => ({ chapter: id, about: CHAPTER_BRIEFS[id] })))}`,
      `FACTS:\n${JSON.stringify(facts)}`,
    ].join('\n\n'),
    schema: schemaFor(chapters, facts.members.map((m) => m.member), facts.bursts.length),
    temperature: 0.8,
    signal,
  });
  return validate(raw, facts, isQuote);
}

export function validate(raw: Raw, facts: Facts, isQuote: (text: string) => boolean = () => false): Interpretation {
  const allowed = new Set<string>([...Array.from({ length: 11 }, (_, i) => String(i))]);
  for (const m of JSON.stringify(facts).matchAll(NUMBER_RE)) allowed.add(String(Number(m[0].replace(/,/g, ''))));
  const dropped: Interpretation['dropped'] = [];
  const honest = (field: string, text: string) => {
    const bad = [...text.matchAll(NUMBER_RE)].map((m) => m[0]).filter((n) => !allowed.has(String(Number(n.replace(/,/g, '')))));
    if (bad.length) dropped.push({ field, reason: `numbers not in facts: ${bad.join(', ')}` });
    if (!bad.length && isQuote(text)) {
      dropped.push({ field, reason: 'quotes a message' });
      return false;
    }
    return bad.length === 0;
  };
  const clean = (s: unknown) => (typeof s === 'string' ? s.trim() : '');

  const candidates = new Map(facts.wordCandidates.map((c) => [c.text.toLowerCase(), c]));
  const wordsOfTheYear = (raw.wordsOfTheYear ?? [])
    .map((w) => candidates.get(clean(w).toLowerCase()))
    .filter((c): c is { text: string; count: number } => !!c)
    .filter((c, i, arr) => arr.findIndex((x) => x.text === c.text) === i)
    .slice(0, 8);

  const burstTopics: Record<number, string> = {};
  for (const b of raw.burstTopics ?? []) {
    const topic = clean(b.topic);
    if (Number.isInteger(b.index) && b.index! >= 0 && b.index! < facts.bursts.length && topic && honest(`burstTopics.${b.index}`, topic)) {
      burstTopics[b.index!] = topic;
    }
  }

  const members = new Set(facts.members.map((m) => m.member));
  const awards: Award[] = [];
  for (const a of raw.awards ?? []) {
    const member = clean(a.member);
    const title = clean(a.title);
    const reason = clean(a.reason);
    if (!members.has(member) || !title || title.split(/\s+/).length > 10 || !reason) continue;
    if (awards.some((x) => x.member === member || x.title.toLowerCase() === title.toLowerCase())) continue;
    if (!honest(`awards.${member}`, `${title} ${reason}`)) continue;
    awards.push({ member, title, reason });
    if (awards.length >= MAX_AWARDS) break;
  }

  const rep = raw.courseRep;
  const courseRep =
    rep && members.has(clean(rep.member)) && clean(rep.reason) && honest('courseRep', clean(rep.reason))
      ? { member: clean(rep.member), reason: clean(rep.reason) }
      : null;

  const gp = raw.groupPersonality;
  const groupPersonality = gp && clean(gp.title) && honest('groupPersonality', `${gp.title} ${gp.line}`) ? { title: clean(gp.title), line: clean(gp.line) } : null;

  const captions: Interpretation['captions'] = {};
  for (const c of raw.captions ?? []) {
    const id = CHAPTER_IDS.find((x) => x === c.chapter);
    const caption = { headline: clean(c.headline), body: clean(c.body) };
    if (!id || captions[id] || !caption.headline) continue;
    if (honest(`captions.${id}`, `${caption.headline} ${caption.body}`)) captions[id] = caption;
  }

  return { wordsOfTheYear, burstTopics, awards, courseRep, groupPersonality, captions, dropped };
}

const QUOTE_RUN = 6;

export function quoteChecker(chat: ParsedChat): (text: string) => boolean {
  const runs = new Set<string>();
  for (const m of chat.messages) {
    if (m.kind !== 'text') continue;
    const w = wordsIn(m.text);
    for (let i = 0; i + QUOTE_RUN <= w.length; i++) runs.add(w.slice(i, i + QUOTE_RUN).join(' '));
  }
  return (text) => {
    const w = wordsIn(text);
    for (let i = 0; i + QUOTE_RUN <= w.length; i++) if (runs.has(w.slice(i, i + QUOTE_RUN).join(' '))) return true;
    return false;
  };
}
