import type { GroupStats, MemberStat } from '../analytics/group';
import type { Award } from '../ai/interpret';
import { displayName } from '../ai/interpret';

const n = (x: number) => x.toLocaleString('en-US');
const s = (x: number, one: string, many = `${one}s`) => `${n(x)} ${x === 1 ? one : many}`;

interface Rule {
  title: string;
  pick: (m: MemberStat) => number;
  line: (v: number, m: MemberStat) => string;
  min?: number;
  lowest?: boolean;
}

const RULES: Rule[] = [
  { title: 'Chief Yapper', pick: (m) => m.messages, line: (v) => `${s(v, 'message')}. Data plan is crying.` },
  { title: 'Professional Spectator', pick: (m) => m.messages, lowest: true, line: (v) => `Only ${s(v, 'message')} all year. Watching in 4K.` },
  { title: 'Head of Night Shift', pick: (m) => m.night, line: (v) => `${s(v, 'message')} between midnight and 5AM. Sleep is a myth.` },
  { title: 'Morning Devotion Leader', pick: (m) => m.early, line: (v) => `${s(v, 'message')} before 9AM. Who wakes up like this?` },
  { title: 'Texting From Inside the Lecture', pick: (m) => m.lecture, line: (v) => `${s(v, 'message')} on weekdays between 8AM and 4PM. Lecturer dey talk o.` },
  { title: 'Weekend Warrior', pick: (m) => m.weekend, line: (v) => `${s(v, 'message')} on Saturdays and Sundays. No rest for the wicked.` },
  { title: 'Human Alarm Clock', pick: (m) => m.firstOfDay, line: (v) => `First to talk on ${s(v, 'day')}. Who asked you to wake the group?` },
  { title: 'Conversation Killer', pick: (m) => m.killers, line: (v) => `Sent the last message before silence ${s(v, 'time')}. Chat dies when you type.` },
  { title: 'Wakes the Dead Chat', pick: (m) => m.starters, line: (v) => `Restarted the conversation ${s(v, 'time')}.` },
  { title: 'Minister of Voice Notes', pick: (m) => m.media.audio ?? 0, line: (v) => `${s(v, 'voice note')}. Typing is for the weak.` },
  { title: 'Sticker Distribution Agent', pick: (m) => m.media.sticker ?? 0, line: (v) => `${s(v, 'sticker')} deployed.` },
  { title: 'Official Photographer', pick: (m) => m.media.image ?? 0, line: (v) => `${s(v, 'photo')} shared. Paparazzi.` },
  { title: 'Nollywood Distributor', min: 5, pick: (m) => m.media.video ?? 0, line: (v) => `${s(v, 'video')} shared.` },
  { title: 'GIF Lord', min: 5, pick: (m) => m.media.gif ?? 0, line: (v) => `${s(v, 'GIF')} instead of words.` },
  { title: 'The Plug (Material Department)', pick: (m) => m.links + (m.media.document ?? 0), line: (v) => `${s(v, 'link or file', 'links and files')}. Half the class is passing because of this person.` },
  { title: 'Chief Asker of Questions', pick: (m) => m.questions, line: (v) => `${s(v, 'question')}. Google is free, but okay.` },
  { title: 'Unpaid Customer Care', pick: (m) => m.answers, line: (v) => `Answered ${s(v, 'question')}. Please pay this person.` },
  { title: 'Deleted It Before Anyone Saw', pick: (m) => m.deleted, line: (v) => `${s(v, 'deleted message')}. We will never know.` },
  { title: 'Edits More Than a Journalist', pick: (m) => m.edited, line: (v) => `Edited ${s(v, 'message')} after sending.` },
  { title: 'Master of One-Word Replies', pick: (m) => m.oneWord, line: (v) => `${s(v, 'one-word reply', 'one-word replies')}. "Ok." "Lol." "Yes."` },
  { title: 'Writes Essays for Free', pick: (m) => m.essays, line: (v) => `${s(v, 'message')} of 40+ words. Is this a thesis?` },
  { title: 'Longest Single Message', pick: (m) => m.longestWords, min: 30, line: (v) => `One message, ${n(v)} words. We did not read it.` },
  { title: 'CAPS LOCK ENTHUSIAST', min: 5, pick: (m) => m.shouts, line: (v) => `${s(v, 'message')} in full caps. WHY ARE WE SHOUTING.` },
  { title: 'Punctuation Terrorist', pick: (m) => m.exclaims, line: (v) => `${s(v, 'message')} with "!!" or "??". Calm down!!` },
  { title: 'Emoji Merchant', pick: (m) => m.emojiCount, line: (v, m) => `${s(v, 'emoji', 'emoji')}${m.signatureEmoji ? `, mostly ${m.signatureEmoji}` : ''}.` },
  { title: 'Serial Double Texter', pick: (m) => m.doubleTexts, line: (v) => `Sent 3+ messages in a row ${s(v, 'time')}. Nobody replied, so they replied themselves.` },
  { title: 'Tags People Like It Is Free', min: 10, pick: (m) => m.mentions, line: (v) => `${s(v, 'mention')}. Leave people alone.` },
  { title: 'Went Missing, Came Back', pick: (m) => m.longestAbsence, min: 14, line: (v) => `Disappeared for ${s(v, 'day')} straight, then returned like nothing happened.` },
  { title: 'Most Consistent Attendance', pick: (m) => m.activeDays, line: (v) => `Showed up on ${s(v, 'day')}. Never missed a roll call.` },
  { title: 'Words Per Minute Champion', pick: (m) => m.words, line: (v) => `${s(v, 'word')} typed this year. That is a novel.` },
];

export const MAX_HALL = 50;

export function superlatives(stats: GroupStats): Award[] {
  const members = stats.members.filter((m) => m.messages > 0);
  const out: Award[] = [];
  const wins = new Map<string, number>();
  const cap = Math.max(2, Math.ceil(RULES.length / Math.max(1, members.length)) + 1);
  for (const r of RULES) {
    const ranked = members
      .map((m) => ({ m, v: r.pick(m) }))
      .filter(({ m, v }) => displayName(m.name).trim() && (r.lowest ? v > 0 : v >= (r.min ?? 3)))
      .sort((a, b) => (r.lowest ? a.v - b.v : b.v - a.v) || a.m.name.localeCompare(b.m.name));
    if (r.lowest && members.length < 4) continue;
    const pick = ranked.find(({ m }) => (wins.get(m.name) ?? 0) < cap) ?? ranked[0];
    if (!pick) continue;
    wins.set(pick.m.name, (wins.get(pick.m.name) ?? 0) + 1);
    out.push({ member: displayName(pick.m.name), title: r.title, reason: r.line(pick.v, pick.m) });
  }
  if (stats.duo && stats.duo.count >= 10) {
    out.splice(1, 0, { member: `${displayName(stats.duo.a)} & ${displayName(stats.duo.b)}`, title: 'Best Duo (Get a Room)', reason: `Replied to each other ${s(stats.duo.count, 'time')}.` });
  }
  return out;
}

export function hallOfFame(ai: readonly Award[], computed: readonly Award[]): Award[] {
  const seen = new Set<string>();
  const out: Award[] = [];
  for (const a of [...ai, ...computed]) {
    const key = a.title.toLowerCase().replace(/[^a-z]/g, '');
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(a);
    if (out.length >= MAX_HALL) break;
  }
  return out;
}
