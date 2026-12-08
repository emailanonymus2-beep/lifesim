import { cultureFor, firstName } from './world';
import type { Character, Effects, GameEvent, Look, NpcSpec, Person, StatKey } from './types';

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));
export const YEAR = 365.25;

export const emptyLook = (): Look => ({ hair: 'brown', style: 'short', eyes: 'brown', build: 'average', extra: '', extraEn: '', changes: '' });

export function newCharacter(name = 'Безымянный'): Character {
  const now = Date.now();
  return {
    id: uid(), name, age: 0, days: 0, birthYear: 2000, country: 'Россия', city: 'Москва', culture: 'ru',
    look: emptyLook(), bio: '', status: {}, threads: [], rules: [], assets: [], traits: [],
    gender: 'm', appearance: '', family: { wealth: 'mid', parents: 'both' },
    stats: { health: 80, happiness: 70, smarts: 50, looks: 50, karma: 50 },
    money: 0, flags: {}, people: [],
    memory: { summary: '', summarizedUpTo: 0, facts: [], recent: [] },
    createdAt: now, updatedAt: now,
  };
}

export function applyEffects(c: Character, e: Effects = {}): Character {
  const next: Character = structuredClone(c);
  for (const [k, d] of Object.entries(e.stats ?? {})) {
    next.stats[k as StatKey] = clamp(next.stats[k as StatKey] + (d ?? 0));
  }
  next.money += e.money ?? 0;
  Object.assign(next.flags, e.setFlags);
  for (const t of e.addTraits ?? []) if (!next.traits.includes(t)) next.traits.push(t);
  return next;
}

/** Время идёт. Возраст — только из дней. Смерть — только когда ИИ её напишет. */
export function passTime(c: Character, days: number): Character {
  const d = Math.max(0, Math.min(days, 100 * YEAR));
  const total = c.days + d;
  return { ...c, days: total, age: Math.floor(total / YEAR) };
}

export const personAge = (c: Character, p: Person) => Math.max(0, c.age + p.ageDiff);
export const isDead = (c: Character) => !!c.dead;
export const currentYear = (c: Character) => c.birthYear + c.age;

/** «4 года 3 мес.», «5 мес.», «12 дн.» */
export function ageText(days: number): string {
  const y = Math.floor(days / YEAR);
  const m = Math.floor((days - y * YEAR) / (YEAR / 12));
  if (y === 0 && m === 0) return `${Math.floor(days)} ${plural(Math.floor(days), 'день', 'дня', 'дней')}`;
  if (y === 0) return `${m} мес.`;
  return `${y} ${plural(y, 'год', 'года', 'лет')}${m ? ` ${m} мес.` : ''}`;
}
export function plural(n: number, one: string, few: string, many: string) {
  const a = n % 10, b = n % 100;
  return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many;
}

/** Сколько дней в «3 месяца», «2-3 недели», «полгода», «пару лет». null — не поняли. */
export function parseDuration(s: string): number | null {
  const t = s.toLowerCase().replace(/ё/g, 'е').replace(',', '.');
  if (/полтора\s+год/.test(t)) return 1.5 * YEAR;
  if (/пол\s*года|полгода|half a year/.test(t)) return YEAR / 2;
  if (/полмесяц|пол месяц/.test(t)) return 15;
  if (/десятилети|decade/.test(t)) return (/(два|две|2)\s/.test(t) ? 2 : /(три|3)\s/.test(t) ? 3 : 1) * 10 * YEAR;
  if (/^\s*(0|ничего|нисколько|сразу|мгновенно)/.test(t)) return 0;
  const WORDS: Record<string, number> = { один: 1, одна: 1, одну: 1, одного: 1, два: 2, две: 2, пару: 2, пара: 2, три: 3, четыре: 4, пять: 5, шесть: 6, семь: 7, восемь: 8, девять: 9, десять: 10, несколько: 3, много: 10, a: 1, an: 1, one: 1, two: 2, three: 3, few: 3, several: 3 };
  const UNITS: [RegExp, number][] = [
    [/^(сек|second)/, 1 / 86400], [/^(мин|minute)/, 1 / 1440], [/^(час|hour)/, 1 / 24],
    [/^(сут|ден|дн|day)/, 1], [/^(недел|нед|week)/, 7], [/^(месяц|мес|month)/, YEAR / 12],
    [/^(десятилет|decade)/, 10 * YEAR], [/^(год|лет|year)/, YEAR],
  ];
  const m = t.match(/(\d+(?:\.\d+)?|[a-zа-я]+)?\s*(?:[-–—]|до|to)?\s*(\d+(?:\.\d+)?)?\s*(сек\S*|мин\S*|час\S*|сут\S*|ден\S*|дн\S*|день|недел\S*|нед\S*|месяц\S*|мес\S*|десятилет\S*|год\S*|лет|second\S*|minute\S*|hour\S*|day\S*|week\S*|month\S*|year\S*|decade\S*)/);
  if (!m) return null;
  const unit = UNITS.find(([re]) => re.test(m[3]))?.[1];
  if (unit === undefined) return null;
  let n = m[1] ? (Number.isFinite(Number(m[1])) ? Number(m[1]) : WORDS[m[1]] ?? 1) : 1;
  if (m[2]) n = (n + Number(m[2])) / 2;
  return n * unit;
}

/** Взять знакомого или создать нового человека для события (имя по культуре страны) */
export function ensureNpc(c: Character, spec: NpcSpec, rng = Math.random): { hero: Character; npc: Person } {
  if (spec.reuseRelation) {
    const known = c.people.find((p) => p.alive && p.relation === spec.relation);
    if (known) return { hero: c, npc: known };
  }
  const [lo, hi] = spec.ageDiff;
  let diff = Math.round(lo + rng() * (hi - lo));
  if (c.age + diff < 0) diff = -c.age;
  const gender = spec.gender && spec.gender !== 'any' ? spec.gender : rng() < 0.5 ? 'm' : 'f';
  const name = firstName(cultureFor(c.country, rng), gender, new Set(c.people.map((p) => p.name)), rng);
  const npc: Person = { id: uid(), name, relation: spec.relation, ageDiff: diff, alive: true, gender, notes: [], rel: 50 };
  return { hero: { ...c, people: [...c.people, npc] }, npc };
}

/** Событие-идея для ИИ (может и не использовать) */
export function pickEvent(c: Character, events: GameEvent[], rng = Math.random): GameEvent | null {
  const pool = events.filter(
    (ev) =>
      c.age >= ev.age[0] && c.age <= ev.age[1] &&
      !(ev.once && c.flags[`seen:${ev.id}`]) &&
      (ev.when ? ev.when(c) : true),
  );
  const total = pool.reduce((s, ev) => s + (ev.weight ?? 1), 0);
  if (!total) return null;
  let r = rng() * total;
  for (const ev of pool) { r -= ev.weight ?? 1; if (r <= 0) return ev; }
  return pool[pool.length - 1];
}

/** {npc} — подстановка; {подружился|подружилась} — по полу героя (мужской|женский) */
export const fill = (t: string, vars: Record<string, string>) =>
  t.replace(/\{([^{}|]+)\|([^{}|]+)\}/g, (_m, a: string, b: string) => (vars.$gender === 'f' ? b : a))
    .replace(/\{(\w+)\}/g, (m, k: string) => vars[k] ?? m);

export const eventVars = (c: Character, npc?: Person) =>
  ({ name: c.name, age: String(c.age), npc: npc?.name ?? 'кто-то', $gender: c.gender });
