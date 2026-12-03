import type { GroupStats, MemberStat } from '../analytics/group';
import { displayName } from '../ai/interpret';

export type BoardColor = 'lavender' | 'yellow' | 'green' | 'red' | 'cream' | 'coal';
export type BoardLayout = 'podium' | 'receipt' | 'bars';

export interface Board {
  key: string;
  title: string;
  unit: string;
  color: BoardColor;
  layout: BoardLayout;
  rows: { name: string; count: number }[];
  headline: string;
  body: string;
}

const n = (x: number) => x.toLocaleString('en-US');

interface Spec {
  key: string;
  title: string;
  unit: string;
  pick?: (m: MemberStat) => number;
  min?: number;
  headline: (name: string, v: string) => string;
  body: (name: string, v: string) => string;
}

export const BOARD_SPECS: Spec[] = [
  {
    key: 'bench', title: 'The Bench', unit: 'messages',
    headline: () => 'So close to the podium',
    body: (name, v) => `${name} sent ${v} messages and still no medal. Talk more next year, abeg.`,
  },
  {
    key: 'couples', title: 'Campus Couples (Allegedly)', unit: 'replies',
    headline: (name) => `${name}: we see you o`,
    body: (_, v) => `${v} quick replies to each other. Na only friends? Okay. We are watching quietly.`,
  },
  {
    key: 'angry', title: 'The Angry Bosses', unit: 'shouts', pick: (m) => m.shouts + m.exclaims,
    headline: (name) => `${name}, who offended you?`,
    body: (_, v) => `${v} messages in CAPS or with "!!" and "??". Calm down, oga. Nobody is owing you.`,
  },
  {
    key: 'tags', title: 'The Tag Gang', unit: 'tags', pick: (m) => m.mentions,
    headline: (name) => `${name} tags people like it is free`,
    body: (_, v) => `${v} @mentions this year. Some of us have notifications PTSD because of you.`,
  },
  {
    key: 'night', title: 'Night Shift Supervisors', unit: 'after midnight', pick: (m) => m.night,
    headline: (name) => `${name} does not sleep`,
    body: (_, v) => `${v} messages between midnight and 5AM. Who is paying for this light?`,
  },
  {
    key: 'morning', title: 'Morning Devotion Crew', unit: 'before 9AM', pick: (m) => m.early,
    headline: (name) => `${name} was online before the lecturer`,
    body: (_, v) => `${v} messages before 9AM. Who is waking up at dawn to gist? Rest, please.`,
  },
  {
    key: 'alarm', title: 'The Alarm Clocks', unit: 'mornings', pick: (m) => m.firstOfDay,
    headline: (name) => `${name} said "good morning" so we don't have to`,
    body: (_, v) => `First to speak on ${v} days. Some people just cannot let the group rest.`,
  },
  {
    key: 'lecture', title: 'Texting From the Lecture Hall', unit: 'in class hours', pick: (m) => m.lecture,
    headline: (name) => `${name}, what did the lecturer say?`,
    body: (_, v) => `${v} messages on weekdays between 8AM and 4PM. Attendance: present. Attention: absent.`,
  },
  {
    key: 'stickers', title: 'Central Bank of Stickers', unit: 'stickers', pick: (m) => m.media.sticker ?? 0,
    headline: (name) => `${name} prints stickers like naira`,
    body: (_, v) => `${v} stickers. Why type a sentence when one cartoon face can do the work?`,
  },
  {
    key: 'resurrect', title: 'Chat Resurrection Team', unit: 'revivals', pick: (m) => m.starters,
    headline: (name) => `${name} raised this chat from the dead`,
    body: (_, v) => `Restarted the conversation ${v} times after hours of silence. Pastor of the group.`,
  },
  {
    key: 'killers', title: 'Conversation Killers', unit: 'chats ended', pick: (m) => m.killers,
    headline: (name) => `Once ${name} types, everybody sleeps`,
    body: (_, v) => `Sent the last message before a 3-hour silence ${v} times. Na you dey end gist?`,
  },
  {
    key: 'oneword', title: 'The "Ok" Association', unit: 'one-word replies', pick: (m) => m.oneWord,
    headline: (name) => `${name}: "ok." "lol." "yes."`,
    body: (_, v) => `${v} one-word replies. Short and dry like garri without sugar.`,
  },
  {
    key: 'essays', title: 'Essay Writers Union', unit: 'essays', pick: (m) => m.essays, min: 3,
    headline: (name) => `${name} thinks this is a term paper`,
    body: (_, v) => `${v} messages of 40+ words. Some of us are still reading the first one.`,
  },
  {
    key: 'double', title: 'Serial Double Texters', unit: 'streaks', pick: (m) => m.doubleTexts,
    headline: (name) => `${name} replies to ${name}`,
    body: (_, v) => `Sent 3+ messages in a row ${v} times. Nobody answered, so they kept the meeting going alone.`,
  },
  {
    key: 'photos', title: 'The Paparazzi', unit: 'photos', pick: (m) => m.media.image ?? 0,
    headline: (name) => `${name} is the group photographer`,
    body: (_, v) => `${v} photos. Screenshots of notes, memes, evidence. Mostly evidence.`,
  },
  {
    key: 'voice', title: 'Ministry of Voice Notes', unit: 'voice notes', pick: (m) => m.media.audio ?? 0,
    headline: (name) => `${name} refuses to type`,
    body: (_, v) => `${v} voice notes. Some of them are longer than the lectures.`,
  },
  {
    key: 'polls', title: 'INEC Officials', unit: 'polls', pick: (m) => m.media.poll ?? 0, min: 3,
    headline: (name) => `${name} runs the elections here`,
    body: (_, v) => `${v} polls created. Democracy is alive in this group, even if attendance is not.`,
  },
  {
    key: 'weekend', title: 'Weekend Warriors', unit: 'weekend messages', pick: (m) => m.weekend,
    headline: (name) => `${name} has no weekend plans`,
    body: (_, v) => `${v} messages on Saturdays and Sundays. Go outside. Touch grass. Come back Monday.`,
  },
  {
    key: 'punct', title: 'Punctuation Terrorists', unit: 'messages', pick: (m) => m.exclaims,
    headline: (name) => `${name} types like this!!!???`,
    body: (_, v) => `${v} messages with "!!" or "??". Calm down, nobody is chasing you.`,
  },
  {
    key: 'edits', title: 'The Editors', unit: 'edits', pick: (m) => m.edited,
    headline: (name) => `${name} edits more than a journalist`,
    body: (_, v) => `${v} messages edited after sending. We saw the first version. We always see it.`,
  },
  {
    key: 'ghosts', title: 'Ghosts Who Came Back', unit: 'days missing', pick: (m) => m.longestAbsence, min: 21,
    headline: (name) => `${name} returned like nothing happened`,
    body: (_, v) => `Disappeared for ${v} days straight, then walked back in with "guys what did I miss?"`,
  },
  {
    key: 'novel', title: 'The Novelists', unit: 'words', pick: (m) => m.words,
    headline: (name) => `${name} typed a whole book`,
    body: (_, v) => `${v} words this year. If only that energy went into the assignment.`,
  },
  {
    key: 'attendance', title: 'Perfect Attendance', unit: 'days active', pick: (m) => m.activeDays,
    headline: (name) => `${name} never misses roll call`,
    body: (_, v) => `Showed up on ${v} different days. More consistent than the timetable.`,
  },
];

export const MAX_BOARDS = 18;

export function buildBoards(stats: GroupStats, only?: readonly string[]): Map<string, Board> {
  const out = new Map<string, Board>();
  const colors: BoardColor[] = ['lavender', 'yellow', 'green', 'red', 'cream', 'coal'];
  const members = stats.members.filter((m) => displayName(m.name).trim());
  const layouts: BoardLayout[] = ['podium', 'receipt', 'bars'];
  const specs = only ? only.map((k) => BOARD_SPECS.find((s) => s.key === k)).filter((s): s is Spec => !!s) : BOARD_SPECS;
  specs.forEach((spec, i) => {
    let rows: { name: string; count: number }[];
    if (spec.key === 'bench') rows = members.slice(5, 10).map((m) => ({ name: displayName(m.name), count: m.messages }));
    else if (spec.key === 'couples') rows = stats.duos.slice(0, 5).map((d) => ({ name: `${displayName(d.a)} & ${displayName(d.b)}`, count: d.count }));
    else
      rows = members
        .map((m) => ({ name: displayName(m.name), count: spec.pick!(m) }))
        .filter((r) => r.count > 0)
        .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
        .slice(0, 5);
    if (rows.length < 3 || rows[0]!.count < (spec.min ?? 5)) return;
    const top = rows[0]!;
    out.set(spec.key, {
      key: spec.key,
      title: spec.title,
      unit: spec.unit,
      color: colors[i % colors.length]!,
      layout: layouts[i % layouts.length]!,
      rows,
      headline: spec.headline(top.name, n(top.count)),
      body: spec.body(top.name, n(top.count)),
    });
  });
  return new Map([...out].slice(0, MAX_BOARDS));
}
