import { cfg } from '../config';
import type { AiBlock } from './aiBlock';
import { applyEffects, uid } from './engine';
import type { Limits } from './rules';
import { STAT_KEYS, type Character, type RecentEntry, type StatKey } from './types';

const clampN = (n: number, lim: number) => Math.max(-lim, Math.min(lim, Math.round(n)));

export function addFact(c: Character, age: number, text: string): Character {
  const t = text.trim().replace(/\s+/g, ' ').slice(0, 200);
  if (!t || c.memory.facts.some((f) => f.text === t)) return c;
  return { ...c, memory: { ...c.memory, facts: [...c.memory.facts, { age, text: t }] } };
}

export function pushRecent(c: Character, e: RecentEntry): Character {
  return { ...c, memory: { ...c.memory, recent: [...c.memory.recent, e].slice(-cfg().recentScenes) } };
}

/**
 * Проверить и применить то, что предложил ИИ.
 * Деньги не режем: если по сюжету у героя триллион — пусть будет триллион.
 * gm = поправка гейм-мастера: статы тоже без лимита, можно возвращать умерших и менять возраст.
 */
export function applyAiBlock(c: Character, b: AiBlock, lim: Limits, _years = 0, gm = false): Character {
  void _years;
  const stats: Partial<Record<StatKey, number>> = {};
  for (const k of STAT_KEYS) {
    const d = b.effects.stats?.[k];
    if (d) stats[k] = gm ? Math.round(d) : clampN(d, lim.stat);
  }
  const money = b.effects.money && Number.isFinite(b.effects.money) ? Math.round(b.effects.money) : 0;
  let next = applyEffects(c, { stats, money });
  for (const k of STAT_KEYS) {
    const v = b.statSet[k];
    if (v !== undefined) next.stats[k] = Math.max(0, Math.min(100, Math.round(v)));
  }
  if (b.moneySet !== undefined) next.money = b.moneySet;
  if (gm && b.ageSet !== undefined) next = { ...next, days: b.ageSet * 365.25, age: Math.floor(b.ageSet) };

  for (const [k, v] of b.status.slice(0, gm ? 20 : 6)) {
    if (k === 'город') { next.city = v; continue; }
    if (k === 'страна') { next.country = v; continue; }
    if (/^(-|—|нет|никакой|ничего|убрать|none)$/i.test(v)) delete next.status[k];
    else if (Object.keys(next.status).length < 16 || k in next.status) next.status[k] = v;
  }
  if (b.look) next.look = { ...next.look, changes: b.look };

  const same = (a: string, q: string) => a.toLowerCase().startsWith(q.toLowerCase().slice(0, 40));
  for (const t of b.threadsClosed) for (const th of next.threads) if (th.open && same(th.text, t)) th.open = false;
  for (const t of b.threadsNew.slice(0, gm ? 10 : 2)) {
    if (!next.threads.some((th) => th.open && same(th.text, t))) next.threads.push({ text: t, open: true, since: next.age });
  }
  // открытых нитей не больше 12: самые старые уходят в закрытые
  const open = next.threads.filter((t) => t.open);
  for (const t of open.slice(0, Math.max(0, open.length - cfg().maxThreads))) t.open = false;
  next.threads = next.threads.slice(-40);

  if (gm) {
    next.rules = next.rules.filter((r) => !b.rulesRemove.some((q) => same(r, q)));
    for (const r of b.rules) if (!next.rules.includes(r)) next.rules.push(r);
    next.rules = next.rules.slice(-25);
  }

  for (const r of b.remember.slice(0, gm ? 5 : 3)) next = addFact(next, next.age, r);

  for (const p of b.newPeople.slice(0, gm ? 10 : 3)) {
    const name = p.name.slice(0, 40);
    if (next.people.some((x) => x.name.toLowerCase() === name.toLowerCase())) continue;
    const age = p.age !== undefined && p.age >= 0 && p.age <= 100000 ? p.age : next.age;
    next.people.push({
      id: uid(), name, relation: p.relation.slice(0, 40), ageDiff: age - next.age,
      alive: true, gender: 'any', rel: 50, notes: p.note ? [p.note.slice(0, 160)] : [],
    });
  }
  const find = (n: string) => next.people.find((x) => x.name.toLowerCase() === n.toLowerCase())
    ?? next.people.find((x) => x.name.toLowerCase().split(' ')[0] === n.toLowerCase().split(' ')[0]);
  for (const pn of b.personNotes.slice(0, 8)) {
    const p = find(pn.name);
    if (p) p.notes = [...p.notes, pn.note].slice(-6);
  }
  for (const r of b.rel.slice(0, 5)) {
    const p = find(r.name);
    if (p && p.alive) p.rel = Math.max(0, Math.min(100, p.rel + (gm ? r.delta : clampN(r.delta, lim.stat * 3))));
  }
  for (const r of b.relSet.slice(0, 12)) {
    const p = find(r.name);
    if (!p) continue;
    p.rel = r.value;
    if (r.alive === false) p.alive = false;
    if (r.note && p.notes.at(-1) !== r.note) p.notes = [...p.notes, r.note.slice(0, 200)].slice(-6);
  }
  if (b.assets.length) next.assets = [...new Set(b.assets)].slice(0, 40);
  for (const n of b.died) {
    const p = find(n);
    if (p && p.alive) p.alive = false;
  }
  if (gm) for (const n of b.revived) { const p = find(n); if (p) p.alive = true; }
  if (b.death) { next.dead = true; next.deathCause = b.death; }
  if (gm && b.revived.some((n) => n.toLowerCase() === next.name.toLowerCase() || /^(я|герой|hero)$/i.test(n))) { next.dead = false; next.deathCause = undefined; }
  return next;
}

/** Применить «бухгалтера»: статус и имущество заменяются целиком, остальное — как обычно */
export function applyRefresh(c: Character, b: AiBlock): Character {
  let next = c;
  if (b.status.length >= 2) {
    const status: Record<string, string> = {};
    for (const [k, v] of b.status.slice(0, 14)) {
      if (k === 'город') { next = { ...next, city: v }; continue; }
      if (k === 'страна') { next = { ...next, country: v }; continue; }
      if (!/^(-|—|нет|none)$/i.test(v)) status[k] = v;
    }
    next = { ...next, status };
  }
  const rest = { ...b, status: [], remember: [], newPeople: [], threadsNew: [], threadsClosed: [], effects: {}, statSet: {}, death: undefined, ageSet: undefined, look: undefined, revived: [], rules: [], rulesRemove: [] };
  return applyAiBlock(next, rest, { stat: 50, money: 0 });
}

/** Пора сжимать: прошло 10+ лет с прошлого сжатия и накопилось 6+ старых записей */
export function needsSummary(c: Character): boolean {
  const old = c.memory.facts.filter((f) => f.age <= c.age - 5);
  return c.age - c.memory.summarizedUpTo >= 10 && old.length >= 6;
}

export function applySummary(c: Character, summary: string, upTo: number): Character {
  return {
    ...c,
    memory: { ...c.memory, summary, summarizedUpTo: upTo, facts: c.memory.facts.filter((f) => f.age > upTo) },
  };
}
