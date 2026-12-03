import type { Burst, Count, GroupStats } from '../analytics/group';
import { displayName, type Award, type Interpretation } from '../ai/interpret';
import type { MediaKind } from '../types';
import { CHAPTER_IDS, CODE_ONLY, type Caption, type ChapterId } from './ids';
import { buildBoards, type Board } from './boards';
import { hallOfFame, superlatives } from './superlatives';

export interface ChapterDataMap {
  cover: { groupName: string | null; year: number | null; from: string; to: string; messages: number; members: number; activeDays: number };
  'headline-act': { burst: Burst; topic: string | null };
  'top-yappers': { podium: { name: string; messages: number; share: number }[] };
  'best-duo': { a: string; b: string; count: number };
  board: Board;
  weekdays: { days: number[]; peak: number };
  'by-the-numbers': { stats: { label: string; value: string }[] };
  'night-crew': { peakHour: number; nightShare: number; hours: number[]; crew: Count[] };
  'course-rep': { name: string; source: 'ai' | 'starters'; reason: string | null; starters: number };
  'exam-season': { months: { key: string; count: number }[]; spikes: (Burst & { topic: string | null })[] };
  'words-of-year': { words: { text: string; count: number }[]; source: 'ai' | 'raw' };
  'the-plug': { leaders: Count[]; domains: Count[] };
  'voice-notes': { voice: Count[]; stickers: Count[]; typesKnown: boolean; media: Partial<Record<MediaKind, number>> };
  'ask-and-answer': { askers: Count[]; answerers: Count[] };
  deleted: { total: number; leaders: Count[] };
  awards: { awards: Award[]; group: { title: string; line: string } | null };
  'final-flyer': {
    groupName: string | null;
    year: number | null;
    messages: number;
    peakHour: number | null;
    groupTitle: string | null;
    topYappers: string[];
    topWords: string[];
    nightCrew: string[];
  };
}

export type Chapter = {
  [K in ChapterId]: { id: K; data: ChapterDataMap[K]; caption: Caption; captionSource: 'ai' | 'fallback' };
}[ChapterId];

export const MIN = {
  members: 2,
  plugLinks: 3,
  media: 5,
  questions: 3,
  deleted: 3,
  awards: 3,
  months: 2,
  spike: 20,
  duo: 10,
} as const;

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

function receipts(stats: GroupStats): { label: string; value: string }[] {
  const { totals, media, days, rhythm, leaders } = stats;
  const rows: [string, number | string | null | undefined][] = [
    ['Words typed', totals.words],
    ['Photos', media.image],
    ['Voice notes', media.audio],
    ['Stickers', media.sticker],
    ['Videos', media.video],
    ['Links', totals.links],
    ['Emoji', totals.emoji],
    ['Deleted', totals.deleted],
    ['Days active', days.active],
    ['Longest streak', days.longestStreak && days.longestStreak.days > 1 ? `${days.longestStreak.days} days` : null],
    ['Busiest day', rhythm.peakWeekday === null ? null : WEEKDAYS[rhythm.peakWeekday]],
    ['Longest message', leaders.longest && leaders.longest.words >= 20 ? `${leaders.longest.words} words` : null],
  ];
  return rows
    .filter(([, v]) => (typeof v === 'number' ? v >= 3 : !!v))
    .map(([label, v]) => ({ label, value: typeof v === 'number' ? n(v) : String(v) }))
    .slice(0, 8);
}

const n = (x: number) => x.toLocaleString('en-US');
const plural = (c: number, one: string, many = `${one}s`) => `${n(c)} ${c === 1 ? one : many}`;
const pct = (x: number) => `${Math.round(x * 100)}%`;
const named = (c: Count) => ({ ...c, key: displayName(c.key) });
const titled = (name: string | null, year: number | null, fallback: string) =>
  !name ? (year ? `${fallback} ${year}` : fallback) : year && !name.includes(String(year)) ? `${name} ${year}` : name;
const hourLabel = (h: number) => (h === 0 ? '12 AM' : h === 12 ? '12 PM' : h < 12 ? `${h} AM` : `${h - 12} PM`);
const dayLabel = (date: string) => new Date(`${date}T00:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' });

type Writers = { [K in ChapterId]: (d: ChapterDataMap[K]) => Caption };

const FALLBACK: Writers = {
  cover: (d) => ({
    headline: d.year ? `${d.year}: the group chat that never rested` : 'The group chat that never rested',
    body: `${plural(d.messages, 'message')}, ${plural(d.members, 'person', 'people')}, zero chill.`,
  }),
  'headline-act': (d) => ({
    headline: d.topic ?? `${dayLabel(d.burst.date)}: everybody lost it`,
    body: `${plural(d.burst.count, 'message')} in a few hours. Nobody was reading, everybody was typing.`,
  }),
  'top-yappers': (d) => ({
    headline: `${d.podium[0]!.name} carried this group on their head`,
    body: `${plural(d.podium[0]!.messages, 'message')}, ${pct(d.podium[0]!.share)} of everything. Their data plan is in therapy.`,
  }),
  'night-crew': (d) => ({
    headline: `${hourLabel(d.peakHour)} was the group's hour`,
    body: d.crew[0]
      ? `${d.crew[0].key} was still typing after midnight ${plural(d.crew[0].count, 'time')}. Sleep is a scam, apparently.`
      : `${pct(d.nightShare)} of messages came after midnight. Who are you people?`,
  }),
  'course-rep': (d) =>
    d.source === 'ai'
      ? { headline: `${d.name}, the course rep`, body: d.reason ?? 'If you missed class, it is not because nobody told you.' }
      : { headline: `${d.name}, the human alarm clock`, body: `Woke the chat up ${plural(d.starters, 'time')}. Somebody had to.` },
  'exam-season': (d) => ({
    headline: d.spikes[0]?.topic ?? 'The chat had seasons',
    body: 'Calm months, then exam week came and everybody remembered this group exists.',
  }),
  'words-of-year': (d) => ({
    headline: `"${d.words[0]!.text}"`,
    body: `Said ${plural(d.words[0]!.count, 'time')}. At this point it is the class anthem.`,
  }),
  'the-plug': (d) => ({
    headline: `${d.leaders[0]!.key} is the plug`,
    body: `${plural(d.leaders[0]!.count, 'link or file', 'links and files')}. Half the class is passing because of this person.`,
  }),
  'voice-notes': (d) =>
    d.typesKnown && d.voice[0]
      ? { headline: `${d.voice[0].key}, minister of voice notes`, body: `${plural(d.voice[0].count, 'voice note')}. Typing was never an option.` }
      : { headline: 'Pictures, videos, voice notes', body: `${plural(Object.values(d.media).reduce((a, b) => a + (b ?? 0), 0), 'media drop')}. Reading is hard, sending is easy.` },
  'ask-and-answer': (d) => ({
    headline: `${d.askers[0]!.key} asked, ${d.answerers[0]?.key ?? 'nobody'} answered`,
    body: `${plural(d.askers[0]!.count, 'question')} this year. Google could never.`,
  }),
  deleted: (d) => ({
    headline: `${plural(d.total, 'message')} deleted`,
    body: d.leaders[0] ? `${d.leaders[0].key} deleted the most. We will never know, and it is eating us.` : 'We will never know, and it is eating us.',
  }),
  'best-duo': (d) => ({ headline: `${d.a} and ${d.b}: the group's main characters`, body: `They replied to each other ${plural(d.count, 'time')}. The rest of us were just the audience.` }),
  board: (d) => ({ headline: d.headline, body: d.body }),
  weekdays: (d) => {
    const day = WEEKDAYS[d.peak]!;
    return { headline: `${day}s hit different`, body: `${n(d.days[d.peak]!)} messages on ${day}s alone. Sunday had ${n(d.days[6]!)}. Some of you are texting in church.` };
  },
  'by-the-numbers': () => ({ headline: 'The receipts', body: 'Every number here is real. Nobody can deny it.' }),
  awards: (d) => ({ headline: d.group?.title ?? 'Awards night', body: d.group?.line ?? 'Everybody wins something. No refunds, no complaints.' }),
  'final-flyer': (d) => ({ headline: `That was ${titled(d.groupName, d.year, 'the group')}`, body: 'Screenshot it, post it, tag the group. Same time next year.' }),
};

export function fallbackCaption<K extends ChapterId>(id: K, data: ChapterDataMap[K]): Caption {
  return (FALLBACK[id] as (d: ChapterDataMap[K]) => Caption)(data);
}

export function buildStory(stats: GroupStats, ai: Interpretation | null): Chapter[] {
  const chapters: Chapter[] = [];
  const push = <K extends ChapterId>(id: K, data: ChapterDataMap[K]) => {
    const aiCaption = ai?.captions[id];
    chapters.push({ id, data, caption: aiCaption ?? fallbackCaption(id, data), captionSource: aiCaption ? 'ai' : 'fallback' } as Chapter);
  };
  const { totals, leaders, bursts, rhythm } = stats;
  const boardMap = buildBoards(stats);
  const board = (...keys: string[]) => {
    for (const k of keys) {
      const b = boardMap.get(k);
      if (b) push('board', b);
    }
  };
  const topic = (i: number) => ai?.burstTopics[i] ?? null;

  push('cover', {
    groupName: stats.groupName,
    year: stats.scope.year,
    from: stats.scope.from,
    to: stats.scope.to,
    messages: totals.messages,
    members: totals.activeMembers,
    activeDays: stats.days.active,
  });

  if (bursts[0]) push('headline-act', { burst: bursts[0], topic: topic(0) });

  if (totals.activeMembers >= MIN.members) {
    push('top-yappers', {
      podium: stats.members.slice(0, 5).map((m) => ({ name: displayName(m.name), messages: m.messages, share: m.messages / (totals.messages || 1) })),
    });
  }
  board('bench');
  if (stats.duo && stats.duo.count >= MIN.duo) push('best-duo', { a: displayName(stats.duo.a), b: displayName(stats.duo.b), count: stats.duo.count });
  board('couples');

  if (rhythm.peakHour !== null) {
    push('night-crew', { peakHour: rhythm.peakHour, nightShare: rhythm.nightShare, hours: rhythm.hours, crew: leaders.night.filter((c) => c.count > 0).map(named) });
  }
  board('morning', 'alarm');

  const rep = ai?.courseRep;
  const starter = leaders.starters[0];
  if (rep) push('course-rep', { name: rep.member, source: 'ai', reason: rep.reason, starters: 0 });
  else if (starter) push('course-rep', { name: displayName(starter.key), source: 'starters', reason: null, starters: starter.count });
  board('lecture');

  if (stats.months.length >= MIN.months) {
    const loudest = bursts[0]?.count ?? 0;
    const spikes = bursts.map((b, i) => ({ ...b, topic: topic(i) })).filter((b) => b.count >= Math.max(MIN.spike, loudest * 0.25));
    push('exam-season', { months: stats.months, spikes });
  }
  if (rhythm.peakWeekday !== null && totals.messages >= 50) push('weekdays', { days: rhythm.weekdays, peak: rhythm.peakWeekday });
  board('weekend');
  push('by-the-numbers', { stats: receipts(stats) });

  const aiWords = ai?.wordsOfTheYear ?? [];
  if (aiWords.length) push('words-of-year', { words: [...aiWords].sort((a, b) => b.count - a.count), source: 'ai' });
  board('oneword', 'essays', 'novel');

  if ((leaders.links[0]?.count ?? 0) >= MIN.plugLinks) push('the-plug', { leaders: leaders.links.map(named), domains: stats.domains });

  if (totals.media >= MIN.media) {
    push('voice-notes', { voice: leaders.voiceNotes.map(named), stickers: leaders.stickers.map(named), typesKnown: stats.mediaTypesKnown, media: stats.media });
  }
  board('voice', 'stickers', 'photos', 'polls');

  if ((leaders.questions[0]?.count ?? 0) >= MIN.questions) push('ask-and-answer', { askers: leaders.questions.map(named), answerers: leaders.answers.map(named) });
  board('resurrect', 'killers', 'double', 'punct');

  if (totals.deleted >= MIN.deleted) push('deleted', { total: totals.deleted, leaders: leaders.deleted.map(named) });
  board('edits', 'ghosts', 'attendance');


  const hall = hallOfFame(ai?.awards ?? [], superlatives(stats));
  if (hall.length >= MIN.awards) push('awards', { awards: hall, group: ai?.groupPersonality ?? null });

  push('final-flyer', {
    groupName: stats.groupName,
    year: stats.scope.year,
    messages: totals.messages,
    peakHour: rhythm.peakHour,
    groupTitle: ai?.groupPersonality?.title ?? null,
    topYappers: stats.members.slice(0, 5).map((m) => displayName(m.name)),
    topWords: aiWords.slice(0, 5).map((w) => w.text),
    nightCrew: leaders.night.filter((c) => c.count > 0).slice(0, 5).map((c) => displayName(c.key)),
  });

  return chapters;
}

export function plannedChapters(stats: GroupStats): ChapterId[] {
  const fromData = new Set<ChapterId>(buildStory(stats, null).map((c) => c.id));
  return CHAPTER_IDS.filter((id) => !CODE_ONLY.has(id) && (fromData.has(id) || id === 'words-of-year'));
}
