import type { Count, GroupStats } from '../analytics/group';
import { displayName, type Award, type Interpretation, type Tribe } from '../ai/interpret';
import { CHAPTER_IDS, CODE_ONLY, type Caption, type ChapterId } from './ids';
import { buildBoards, type Board } from './boards';
import { hallOfFame, superlatives } from './superlatives';

export interface Person {
  name: string;
  count: number;
}

export interface Pair {
  a: string;
  b: string;
  count: number;
  longest?: number;
}

export interface Headline {
  date: string;
  count: number;
  members: number;
  topic: string | null;
}

export interface ChapterDataMap {
  cover: { groupName: string | null; year: number | null; from: string; to: string; messages: number; members: number; activeDays: number };
  'big-number': { messages: number; words: number; media: number; perDay: number; days: number };
  'headline-act': Headline;
  'breaking-news': { items: Headline[] };
  'exam-season': { months: { key: string; count: number; partial: boolean }[]; peak: string | null; quiet: string | null };
  clock: { hours: number[]; weekdays: number[]; peakHour: number; peakDay: number; nightShare: number };
  'main-characters': { cards: { name: string; messages: number; share: number; rank: number; peakHour: number | null; award: string | null }[] };
  queens: { rows: Person[] };
  couples: { pairs: Pair[] };
  beef: { pairs: Pair[] };
  'real-oracle': { name: string; replies: number; messages: number; ratio: number; runners: { name: string; ratio: number }[] };
  tribes: { tribes: Tribe[] };
  market: { sellers: { name: string; posts: number; sells: string | null }[] };
  customers: { rows: Person[] };
  'ask-and-answer': { askers: Person[]; answerers: Person[] };
  'the-plug': { rows: Person[]; domains: Person[] };
  'channel-lord': { rows: (Person & { channels: number })[]; total: number; people: number };
  ghosts: { silent: number; known: number; joined: number; left: number; vanished: Person | null };
  deleted: { total: number; edited: number; rows: Person[] };
  'words-of-year': { words: { text: string; count: number }[] };
  'by-the-numbers': { stats: { label: string; value: string }[] };
  awards: { awards: Award[]; group: { title: string; line: string } | null };
  'final-flyer': { groupName: string | null; year: number | null; messages: number; groupTitle: string | null; topYappers: string[]; topWords: string[] };
  board: Board;
}

export type Chapter = {
  [K in ChapterId]: { id: K; data: ChapterDataMap[K]; caption: Caption; captionSource: 'ai' | 'fallback' };
}[ChapterId];

export const MIN = {
  members: 2,
  rows: 3,
  links: 3,
  questions: 3,
  deleted: 3,
  awards: 3,
  months: 2,
  pair: 10,
  rallies: 2,
  sellerPosts: 10,
  inquiries: 5,
  oracleMessages: 200,
  channels: 10,
} as const;

export interface StoryOptions {
  queens?: readonly string[];
}

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const n = (x: number) => x.toLocaleString('en-US');
const plural = (c: number, one: string, many = `${one}s`) => `${n(c)} ${c === 1 ? one : many}`;
const pct = (x: number) => `${Math.round(x * 100)}%`;
const person = (c: Count) => ({ name: displayName(c.key), count: c.count });
const hourLabel = (h: number) => (h === 0 ? '12 AM' : h === 12 ? '12 PM' : h < 12 ? `${h} AM` : `${h - 12} PM`);
const dayLabel = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const monthLabel = (key: string | null) => (key ? new Date(`${key}-01T00:00:00Z`).toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' }) : '');
const titled = (name: string | null, year: number | null, fallback: string) =>
  !name ? (year ? `${fallback} ${year}` : fallback) : year && !name.includes(String(year)) ? `${name} ${year}` : name;

function receipts(stats: GroupStats): { label: string; value: string }[] {
  const { totals, days, rhythm, leaders } = stats;
  const rows: [string, number | string | null | undefined][] = [
    ['Words typed', totals.words],
    ['Media dropped', totals.media],
    ['Emoji', totals.emoji],
    ['Links', totals.links],
    ['Deleted', totals.deleted],
    ['Edited', totals.edited],
    ['Longest streak', days.longestStreak && days.longestStreak.days > 1 ? `${days.longestStreak.days} days` : null],
    ['Loudest day', rhythm.peakWeekday === null ? null : WEEKDAYS[rhythm.peakWeekday]],
    ['Longest message', leaders.longest && leaders.longest.words >= 20 ? `${n(leaders.longest.words)} words` : null],
    ['New members', totals.joined],
  ];
  return rows
    .filter(([, v]) => (typeof v === 'number' ? v >= 3 : !!v))
    .map(([label, v]) => ({ label, value: typeof v === 'number' ? n(v) : String(v) }))
    .slice(0, 8);
}

type Writers = { [K in ChapterId]: (d: ChapterDataMap[K]) => Caption };

const FALLBACK: Writers = {
  cover: (d) => ({
    headline: d.year ? `${d.year}: the group chat that never rested` : 'The group chat that never rested',
    body: `${plural(d.messages, 'message')}, ${plural(d.members, 'person', 'people')}, zero chill.`,
  }),
  'big-number': (d) => ({ headline: 'Messages sent this year', body: `That is ${plural(d.words, 'word')}. If we wrote this much in exams, everybody would graduate with first class.` }),
  'headline-act': (d) => ({
    headline: d.topic ?? `${dayLabel(d.date)}: everybody lost it`,
    body: `${plural(d.count, 'message')} from ${plural(d.members, 'person', 'people')} in a few hours. Nobody was reading, everybody was typing.`,
  }),
  'breaking-news': () => ({ headline: 'Breaking news, all year', body: 'Five times this group dropped everything and started typing at once.' }),
  'exam-season': (d) => ({ headline: `${monthLabel(d.peak)} went mad`, body: d.quiet ? `${monthLabel(d.quiet)} went quiet. Everybody packed their phone and went home.` : 'Calm months, then wahala.' }),
  clock: (d) => ({ headline: `${hourLabel(d.peakHour)} is gist o'clock`, body: `${WEEKDAYS[d.peakDay]}s are the loudest. Only ${pct(d.nightShare)} of messages came after midnight. Some of you sleep, sha.` }),
  'main-characters': (d) => ({ headline: 'The main characters', body: `${d.cards[0]!.name} sent ${plural(d.cards[0]!.messages, 'message')}. Their data plan is in therapy.` }),
  queens: (d) => ({ headline: 'Queens of the group', body: `${d.rows[0]!.name} led with ${plural(d.rows[0]!.count, 'message')}. The girls carried this chat.` }),
  couples: (d) => ({ headline: 'Campus couples (allegedly)', body: `${d.pairs[0]!.a} and ${d.pairs[0]!.b} replied to each other ${plural(d.pairs[0]!.count, 'time')}. Na only friends? Okay.` }),
  beef: (d) => ({ headline: 'The beef board', body: `${d.pairs[0]!.a} and ${d.pairs[0]!.b} went back and forth ${plural(d.pairs[0]!.count, 'time')}. Somebody bring popcorn.` }),
  'real-oracle': (d) => ({ headline: `${d.name} is the real oracle`, body: `${pct(d.ratio)} of their messages got a reply. When they talk, the group listens.` }),
  tribes: () => ({ headline: 'The tribes of this group', body: 'Everybody found their people.' }),
  market: (d) => ({ headline: 'The group market', body: `${d.sellers[0]!.name} posted prices ${plural(d.sellers[0]!.posts, 'time')}. Jumia, Konga and Temu are shaking.` }),
  customers: (d) => ({ headline: 'Top customers', body: `${d.rows[0]!.name} answered a price post ${plural(d.rows[0]!.count, 'time')}. "How much?" is not a purchase.` }),
  'ask-and-answer': (d) => ({
    headline: `${d.askers[0]!.name} asked, ${d.answerers[0]?.name ?? 'nobody'} answered`,
    body: `${plural(d.askers[0]!.count, 'question')} this year. The help desk is open 24/7 and nobody is paid.`,
  }),
  'channel-lord': (d) => ({ headline: `${d.rows[0]!.name}, the Channel Lord`, body: `${plural(d.rows[0]!.count, 'channel link')} across ${plural(d.rows[0]!.channels, 'channel')}. Abeg, how many channels must we follow?` }),
  'the-plug': (d) => ({ headline: `${d.rows[0]!.name} is the plug`, body: `${plural(d.rows[0]!.count, 'link')} shared. Half the group is surviving on this person's data.` }),
  ghosts: (d) => ({
    headline: `${n(d.silent)} ghosts live here`,
    body: `${plural(d.joined, 'person', 'people')} joined this year and ${n(d.silent)} of them never typed a word. ${d.left ? `Only ${n(d.left)} found the exit.` : 'Nobody found the exit.'}`,
  }),
  deleted: (d) => ({ headline: `${plural(d.total, 'message')} deleted`, body: `${plural(d.edited, 'message')} edited too. We saw the first version. We always see it.` }),
  'words-of-year': (d) => ({ headline: `"${d.words[0]!.text}"`, body: `Said ${plural(d.words[0]!.count, 'time')}. At this point it is the group anthem.` }),
  'by-the-numbers': () => ({ headline: 'The receipts', body: 'Every number here is real. Nobody can deny it.' }),
  awards: (d) => ({ headline: d.group?.title ?? 'Awards night', body: d.group?.line ?? 'Everybody wins something. No refunds, no complaints.' }),
  'final-flyer': (d) => ({ headline: `That was ${titled(d.groupName, d.year, 'the group')}`, body: 'Screenshot it, post it, tag the group. Same time next year.' }),
  board: (d) => ({ headline: d.headline, body: d.body }),
};

export function fallbackCaption<K extends ChapterId>(id: K, data: ChapterDataMap[K]): Caption {
  return (FALLBACK[id] as (d: ChapterDataMap[K]) => Caption)(data);
}

export function buildStory(stats: GroupStats, ai: Interpretation | null, opts: StoryOptions = {}): Chapter[] {
  const chapters: Chapter[] = [];
  const push = <K extends ChapterId>(id: K, data: ChapterDataMap[K]) => {
    const aiCaption = id === 'board' ? undefined : ai?.captions[id];
    chapters.push({ id, data, caption: aiCaption ?? fallbackCaption(id, data), captionSource: aiCaption ? 'ai' : 'fallback' } as Chapter);
  };
  const { totals, leaders, bursts, rhythm } = stats;
  const members = stats.members.filter((m) => displayName(m.name).trim());
  const boards = buildBoards(stats, ['bench', 'tags', 'double', 'angry', 'night', 'morning', 'essays', 'killers', 'oneword']);
  const board = (key: string) => {
    const b = boards.get(key);
    if (b) push('board', b);
  };
  const ranked = (pick: (m: (typeof members)[number]) => number, min = 1) =>
    members
      .map((m) => ({ name: displayName(m.name), count: pick(m) }))
      .filter((r) => r.count >= min)
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
      .slice(0, 5);
  const headline = (i: number): Headline => ({ date: bursts[i]!.date, count: bursts[i]!.count, members: bursts[i]!.members, topic: ai?.burstTopics[i] ?? null });
  const rep = ai?.courseRep ? [{ member: ai.courseRep.member, title: 'Honorary Course Rep', reason: ai.courseRep.reason }] : [];
  const hall = hallOfFame([...rep, ...(ai?.awards ?? [])], superlatives(stats));

  push('cover', { groupName: stats.groupName, year: stats.scope.year, from: stats.scope.from, to: stats.scope.to, messages: totals.messages, members: totals.activeMembers, activeDays: stats.days.active });
  push('big-number', { messages: totals.messages, words: totals.words, media: totals.media, perDay: Math.round(totals.messages / Math.max(1, stats.days.active)), days: stats.days.active });

  if (bursts[0]) push('headline-act', headline(0));
  if (bursts.length >= 3) push('breaking-news', { items: bursts.map((_, i) => headline(i)) });
  if (stats.months.length >= MIN.months) push('exam-season', { months: stats.months, peak: stats.peakMonth, quiet: stats.quietestMonth });
  if (rhythm.peakHour !== null && rhythm.peakWeekday !== null) {
    push('clock', { hours: rhythm.hours, weekdays: rhythm.weekdays, peakHour: rhythm.peakHour, peakDay: rhythm.peakWeekday, nightShare: rhythm.nightShare });
  }

  if (totals.activeMembers >= MIN.members) {
    push('main-characters', {
      cards: members.slice(0, 5).map((m, i) => ({
        name: displayName(m.name),
        messages: m.messages,
        share: m.messages / (totals.messages || 1),
        rank: i + 1,
        peakHour: m.peakHour,
        award: hall.find((a) => a.member === displayName(m.name))?.title ?? null,
      })),
    });
  }
  board('bench');

  const queens = new Set(opts.queens ?? []);
  const queenRows = members.filter((m) => queens.has(m.name)).slice(0, 5).map((m) => ({ name: displayName(m.name), count: m.messages }));
  if (queenRows.length >= MIN.rows) push('queens', { rows: queenRows });

  const pairs = stats.duos.filter((d) => d.count >= MIN.pair).slice(0, 5).map((d) => ({ a: displayName(d.a), b: displayName(d.b), count: d.count }));
  if (pairs.length >= 1) push('couples', { pairs });
  const beefs = stats.beefs.filter((b) => b.rallies >= MIN.rallies).slice(0, 5).map((b) => ({ a: displayName(b.a), b: displayName(b.b), count: b.rallies, longest: b.longest }));
  if (beefs.length >= 1) push('beef', { pairs: beefs });

  const oracles = members
    .filter((m) => m.messages >= MIN.oracleMessages)
    .map((m) => ({ m, ratio: m.pulled / m.messages }))
    .sort((a, b) => b.ratio - a.ratio);
  if (oracles.length >= MIN.rows) {
    const top = oracles[0]!;
    push('real-oracle', {
      name: displayName(top.m.name),
      replies: top.m.pulled,
      messages: top.m.messages,
      ratio: top.ratio,
      runners: oracles.slice(1, 4).map((o) => ({ name: displayName(o.m.name), ratio: o.ratio })),
    });
  }

  if ((ai?.tribes.length ?? 0) >= 2) push('tribes', { tribes: ai!.tribes });
  board('tags');
  board('double');

  const sells = new Map((ai?.market ?? []).map((x) => [x.member, x.sells]));
  const sellers = ranked((m) => m.prices, MIN.sellerPosts).map((r) => ({ name: r.name, posts: r.count, sells: sells.get(r.name) ?? null }));
  if (sellers.length >= 1) push('market', { sellers });
  const customers = ranked((m) => m.inquiries, MIN.inquiries);
  if (customers.length >= MIN.rows) push('customers', { rows: customers });

  if ((leaders.questions[0]?.count ?? 0) >= MIN.questions) push('ask-and-answer', { askers: leaders.questions.map(person), answerers: leaders.answers.map(person) });
  if ((leaders.links[0]?.count ?? 0) >= MIN.links) push('the-plug', { rows: leaders.links.map(person), domains: stats.domains.map((d) => ({ name: d.key, count: d.count })) });
  const lords = [...members].filter((m) => m.channels > 0).sort((a, b) => b.channels - a.channels);
  if ((lords[0]?.channels ?? 0) >= MIN.channels) {
    push('channel-lord', {
      rows: lords.slice(0, 4).map((m) => ({ name: displayName(m.name), count: m.channels, channels: m.channelSet.size })),
      total: members.reduce((a, m) => a + m.channels, 0),
      people: lords.length,
    });
  }
  board('angry');
  board('night');
  board('morning');

  const gone = [...members].sort((a, b) => b.longestAbsence - a.longestAbsence)[0];
  push('ghosts', { silent: totals.silentMembers, known: totals.knownMembers, joined: totals.joined, left: totals.left, vanished: gone && gone.longestAbsence >= 14 ? { name: displayName(gone.name), count: gone.longestAbsence } : null });
  if (totals.deleted >= MIN.deleted) push('deleted', { total: totals.deleted, edited: totals.edited, rows: leaders.deleted.map(person) });
  board('essays');
  board('killers');
  board('oneword');

  const aiWords = ai?.wordsOfTheYear ?? [];
  if (aiWords.length) push('words-of-year', { words: [...aiWords].sort((a, b) => b.count - a.count) });
  push('by-the-numbers', { stats: receipts(stats) });
  if (hall.length >= MIN.awards) push('awards', { awards: hall, group: ai?.groupPersonality ?? null });

  push('final-flyer', {
    groupName: stats.groupName,
    year: stats.scope.year,
    messages: totals.messages,
    groupTitle: ai?.groupPersonality?.title ?? null,
    topYappers: members.slice(0, 5).map((m) => displayName(m.name)),
    topWords: aiWords.slice(0, 5).map((w) => w.text),
  });

  return chapters;
}

export function plannedChapters(stats: GroupStats, opts: StoryOptions = {}): ChapterId[] {
  const fromData = new Set<ChapterId>(buildStory(stats, null, opts).map((c) => c.id));
  return CHAPTER_IDS.filter((id) => !CODE_ONLY.has(id) && (fromData.has(id) || id === 'words-of-year' || id === 'tribes'));
}
