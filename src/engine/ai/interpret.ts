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

export interface Tribe {
  name: string;
  line: string;
  members: string[];
}

export interface Interpretation {
  wordsOfTheYear: { text: string; count: number }[];
  burstTopics: Record<number, string>;
  awards: Award[];
  courseRep: { member: string; reason: string } | null;
  groupPersonality: { title: string; line: string } | null;
  tribes: Tribe[];
  market: { member: string; sells: string }[];
  captions: Partial<Record<ChapterId, Caption>>;
  dropped: { field: string; reason: string }[];
}

const CHAPTER_BRIEFS: Record<ChapterId, string> = {
  cover: 'Opening flyer for the whole group and year. Do not repeat the group name in the headline.',
  'big-number': 'The total number of messages this year (FACTS.totals.messages) and words typed (FACTS.totals.words).',
  'headline-act': 'Only the single busiest burst, FACTS.bursts[0]: its day, message count and what it was about.',
  'breaking-news': 'All five loudest bursts in FACTS.bursts, told like breaking news headlines.',
  'exam-season': 'How activity rose and fell across the months: FACTS.peakMonth and FACTS.quietestMonth.',
  clock: 'The hour of the day the group is busiest (FACTS.rhythm.peakHour) and how little happens after midnight (FACTS.rhythm.nightSharePercent).',
  'main-characters': 'The five members who sent the most messages, FACTS.leaders.talkers. They are the main characters.',
  queens: 'The women in FACTS.members marked queen: true who talked the most.',
  couples: 'The pairs who reply to each other the most, FACTS.duo first. Campus couples, allegedly. Never claim they are dating.',
  beef: 'The pairs in FACTS.backAndForth who keep going back and forth fast: the beef board, all in good fun.',
  'real-oracle': 'The member whose messages pull the most replies (repliesReceived compared with messages): the one everybody listens to.',
  tribes: 'The interest tribes you found (your tribes picks).',
  market: 'The sellers in your market picks: who sells what in this group. Jumia, Konga and Temu are shaking.',
  customers: 'Members who keep replying to price posts: always asking how much, rarely buying.',
  'ask-and-answer': 'Who asked the most questions and who answered the most: the help desk.',
  'the-plug': 'Who shares the most links, FACTS.leaders.links.',
  'channel-lord': 'Who keeps dropping WhatsApp channel links, FACTS.channels: parking everybody in their channels.',
  ghosts: 'Of FACTS.totals.joined people who joined this year, FACTS.totals.silentMembers never sent a message; FACTS.totals.left people left or were removed.',
  deleted: 'Deleted messages (FACTS.totals.deleted, FACTS.leaders.deleted) and edited ones (FACTS.totals.edited): the crime scene.',
  'words-of-year': 'The words and phrases this group lived on (your wordsOfTheYear picks).',
  'by-the-numbers': 'The whole year in raw counts: words, media, emoji, links, longest streak.',
  awards: 'The Hall of Fame, a long list of awards for everyone: hype up the ceremony, no single winner.',
  'final-flyer': 'Closing flyer, a warm sign-off for the year.',
  board: '',
};

const PHONE_NAME = /^\+?[\d\s()-]{7,}$/;
const NUMBER_RE = /\d[\d,]*(?:\.\d+)?/g;

export function displayName(name: string): string {
  return PHONE_NAME.test(name) ? `### *** ${name.replace(/\D/g, '').slice(-4)}` : name;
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

export function buildFacts(stats: GroupStats, chat: ParsedChat, queens: ReadonlySet<string> = new Set()) {
  const texts = chat.messages.filter((m) => m.kind === 'text' && m.text.trim());
  const sampleFor = (pick: (m: ChatMessage) => boolean, n: number) => spread(texts.filter(pick), n).map((m) => scrub(m.text)).filter(Boolean);
  const awardees = stats.members.filter((m) => displayName(m.name).trim().length > 0).slice(0, AI_LIMITS.maxAwardees);

  return {
    group: { name: stats.groupName, year: stats.scope.year, from: stats.scope.from && dayLabel(stats.scope.from), to: stats.scope.to && dayLabel(stats.scope.to) },
    totals: stats.totals,
    rhythm: { peakHour: hourLabel(stats.rhythm.peakHour), nightSharePercent: Math.round(stats.rhythm.nightShare * 100) },
    duo: stats.duo && { members: [displayName(stats.duo.a), displayName(stats.duo.b)], replies: stats.duo.count },
    backAndForth: stats.beefs.slice(0, 3).map((b) => ({ members: [displayName(b.a), displayName(b.b)], rallies: b.rallies, longestRally: b.longest })),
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
    channels: {
      total: stats.members.reduce((a, m) => a + m.channels, 0),
      people: stats.members.filter((m) => m.channels > 0).length,
      top: [...stats.members].sort((a, b) => b.channels - a.channels).filter((m) => m.channels > 0).slice(0, 3).map((m) => ({ member: displayName(m.name), links: m.channels, differentChannels: m.channelSet.size })),
    },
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
      tags: s.mentions,
      priceMessages: s.prices,
      repliesReceived: s.pulled,
      ...(queens.has(s.name) ? { queen: true } : {}),
      distinctWords: s.distinct,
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
- tribes: from each member's distinctWords and sample, find 3 to 6 interest tribes in this group (Anime Lovers, Football Pundits, Politics Debaters, Gamers, Crypto Bros, Gym Rats, whatever is really there). Each tribe: a funny name (at most 5 words), 2 to 6 members whose words clearly show it, and one roast line. Only make a tribe the words support.
- market: for members with priceMessages above 0 whose sample or distinctWords show they sell something, say what they sell in at most 6 words (perfume, food, gadgets, data, Temu hauls, ...). Skip members who only mention fees or prices.
- Members marked queen: true are women; give them titles that fit (Queen, Mummy, Madam) where it lands. Never guess anyone else's gender.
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
      tribes: {
        type: 'ARRAY',
        items: {
          type: 'OBJECT',
          properties: { name: { type: 'STRING' }, line: { type: 'STRING' }, members: { type: 'ARRAY', items: { type: 'STRING', enum: members.length ? members : ['none'] } } },
          required: ['name', 'line', 'members'],
        },
      },
      market: {
        type: 'ARRAY',
        items: { type: 'OBJECT', properties: { member: { type: 'STRING', enum: members.length ? members : ['none'] }, sells: { type: 'STRING' } }, required: ['member', 'sells'] },
      },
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
  tribes?: { name?: string; line?: string; members?: string[] }[];
  market?: { member?: string; sells?: string }[];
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

  const tribes: Tribe[] = [];
  for (const t of raw.tribes ?? []) {
    const name = clean(t.name);
    const line = clean(t.line);
    const tm = [...new Set((t.members ?? []).map(clean).filter((m) => members.has(m)))];
    if (!name || name.split(/\s+/).length > 6 || tm.length < 2 || tribes.some((x) => x.name.toLowerCase() === name.toLowerCase())) continue;
    if (honest(`tribes.${name}`, `${name} ${line}`)) tribes.push({ name, line, members: tm.slice(0, 6) });
    if (tribes.length >= 6) break;
  }

  const sellers = new Set(facts.members.filter((m) => m.priceMessages > 0).map((m) => m.member));
  const market: Interpretation['market'] = [];
  for (const x of raw.market ?? []) {
    const member = clean(x.member);
    const sells = clean(x.sells);
    if (!sellers.has(member) || !sells || sells.split(/\s+/).length > 8 || market.some((y) => y.member === member)) continue;
    if (honest(`market.${member}`, sells)) market.push({ member, sells });
  }

  const captions: Interpretation['captions'] = {};
  for (const c of raw.captions ?? []) {
    const id = CHAPTER_IDS.find((x) => x === c.chapter);
    const caption = { headline: clean(c.headline), body: clean(c.body) };
    if (!id || captions[id] || !caption.headline) continue;
    if (honest(`captions.${id}`, `${caption.headline} ${caption.body}`)) captions[id] = caption;
  }

  return { wordsOfTheYear, burstTopics, awards, courseRep, groupPersonality, tribes, market, captions, dropped };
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
