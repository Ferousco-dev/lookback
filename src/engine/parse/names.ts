import type { ParsedChat } from '../types';

const PHONE = /^\+?[\d\s()-]{7,}$/;
const MIN_TEXT = 4;
const MIN_SHARE = 0.8;

export const isPhone = (name: string) => PHONE.test(name);

const minuteKey = (ts: number, text: string) => `${Math.floor(ts / 60_000)}|${text.toLowerCase().replace(/\s+/g, ' ').trim()}`;

export function matchNames(target: ParsedChat, source: ParsedChat): Record<string, string> {
  const owners = new Map<string, string[]>();
  for (const m of source.messages) {
    if (m.kind !== 'text' || m.text.length < MIN_TEXT) continue;
    const k = minuteKey(m.ts, m.text);
    const list = owners.get(k);
    if (list) list.push(m.author);
    else owners.set(k, [m.author]);
  }
  const votes = new Map<string, Map<string, number>>();
  for (const m of target.messages) {
    if (m.kind !== 'text' || m.text.length < MIN_TEXT || !isPhone(m.author)) continue;
    const found = owners.get(minuteKey(m.ts, m.text));
    if (found?.length !== 1 || isPhone(found[0]!)) continue;
    const v = votes.get(m.author) ?? new Map<string, number>();
    votes.set(m.author, v);
    v.set(found[0]!, (v.get(found[0]!) ?? 0) + 1);
  }
  const out: Record<string, string> = {};
  const taken = new Set<string>(target.messages.map((m) => m.author).filter((a) => !isPhone(a)));
  const ranked = [...votes].map(([phone, v]) => {
    const sorted = [...v].sort((a, b) => b[1] - a[1]);
    const total = sorted.reduce((s, x) => s + x[1], 0);
    return { phone, name: sorted[0]![0], hits: sorted[0]![1], share: sorted[0]![1] / total };
  });
  ranked.sort((a, b) => b.hits - a.hits);
  for (const r of ranked) {
    if (r.share < MIN_SHARE || (r.hits < 2 && r.share < 1)) continue;
    const name = taken.has(r.name) ? `${r.name} ·${r.phone.replace(/\D/g, '').slice(-4)}` : r.name;
    taken.add(name);
    out[r.phone] = name;
  }
  return out;
}

export const isVisibleName = (raw: string) => /[\p{L}\p{N}\p{So}]/u.test(raw.replace(/[\uFFF0-\uFFFF\u3164\u115F\u1160\u2800]/g, ''));

export function applyNames(chat: ParsedChat, given: Readonly<Record<string, string>>): ParsedChat {
  let blank = 0;
  const names: Record<string, string> = {};
  for (const [k, v] of Object.entries(given)) names[k] = isVisibleName(v) ? v : blank++ ? `Invisible Name ${blank}` : 'Invisible Name';
  const rename = (a: string) => names[a] ?? a;
  return {
    ...chat,
    messages: chat.messages.map((m) => (names[m.author] ? { ...m, author: rename(m.author) } : m)),
    events: chat.events.map((e) => (e.subjects?.some((s) => names[s]) ? { ...e, subjects: e.subjects.map(rename) } : e)),
  };
}
