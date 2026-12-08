import type { Effects, StatKey } from './types';

/**
 * Служебный блок в конце ответа ИИ. ИИ ПРЕДЛАГАЕТ, код проверяет (memory.applyAiBlock).
 *   ЗАПОМНИТЬ: ...
 *   ЭФФЕКТ: счастье +3, здоровье -2   (или «здоровье = 100» — поставить точно)
 *   ДЕНЬГИ: -50   (или «+2 млрд», или «= 1 трлн» — поставить точно)
 *   НОВЫЙ ЧЕЛОВЕК: Имя | кто он герою | возраст | заметка
 *   ЧЕЛОВЕК: Имя | что с ним стало
 *   УМЕР: Имя         ЖИВ: Имя (вернуть, только гейм-мастер)
 *   ОТНОШЕНИЯ: Имя -10, Имя2 +5
 *   КАРТИНКА: English description of the shot (только в сцене)
 *   ВАРИАНТ: что можно сделать (2-4 строки, в сцене)
 *   ПРОШЛО: 3 месяца
 *   СТАТУС: работа = курьер   (или «работа = -», чтобы убрать)
 *   ВНЕШНОСТЬ: scar on left cheek, shaved head (англ., изменения тела)
 *   НИТЬ: долгая линия жизни (цель, враг, тайна, долг)    НИТЬ ЗАКРЫТА: начало текста нити
 *   ПРАВИЛО: постоянное правило мира (гейм-мастер)          ПРАВИЛО УБРАТЬ: начало текста
 *   ВОЗРАСТ: 30 (только гейм-мастер)
 *   СМЕРТЬ: причина (единственный способ умереть)
 * Разбор терпит мусор: кривую строку просто пропускаем.
 */
export interface NewPerson { name: string; relation: string; age?: number; note?: string; }
export interface AiBlock {
  remember: string[];
  newPeople: NewPerson[];
  personNotes: { name: string; note: string }[];
  effects: Effects;
  statSet: Partial<Record<StatKey, number>>;
  moneySet?: number;
  died: string[];
  revived: string[];
  rel: { name: string; delta: number }[];
  image?: string;
  choices: string[];
  passed?: string;
  status: [string, string][];
  look?: string;
  threadsNew: string[];
  threadsClosed: string[];
  rules: string[];
  rulesRemove: string[];
  ageSet?: number;
  /** точные отношения: из строк вида «Ида / Жива / 100» */
  relSet: { name: string; value: number; alive?: boolean; note?: string }[];
  /** полный список имущества (если ИИ его дал) */
  assets: string[];
  death?: string;
  ok: boolean;   // нашли хоть одну строку блока
  raw: string;   // строки блока как есть (для ?debug)
}

export const emptyBlock = (): AiBlock => ({
  remember: [], newPeople: [], personNotes: [], effects: {}, statSet: {}, died: [], revived: [], rel: [], choices: [], status: [],
  threadsNew: [], threadsClosed: [], rules: [], rulesRemove: [], relSet: [], assets: [], ok: false, raw: '',
});

const LABELS = [
  'ЗАПОМНИТЬ', 'НОВЫЙ ЧЕЛОВЕК', 'НОВЫЙ', 'ЧЕЛОВЕК', 'ЭФФЕКТЫ?', 'ДЕНЬГИ', 'УМЕРЛ[АИ]?', 'УМЕР', 'ЖИВА?', 'ВОСКРЕС',
  'REMEMBER', 'NEW PERSON', 'EFFECTS?', 'MONEY', 'DIED', 'КАРТИНКА', 'IMAGE', 'PICTURE', 'ОТНОШЕНИЯ', 'ОТНОШЕНИЕ', 'RELATIONS?',
  'ВАРИАНТ', 'ВЫБОР', 'OPTION', 'CHOICE', 'ПРОШЛО', 'ВРЕМЯ', 'TIME PASSED', 'ELAPSED', 'СТАТУС', 'STATUS',
  'ВНЕШНОСТЬ', 'LOOK', 'ИМУЩЕСТВО', 'НИТЬ ЗАКРЫТА', 'НИТЬ', 'ПРАВИЛО УБРАТЬ', 'ПРАВИЛО', 'ВОЗРАСТ', 'СМЕРТЬ', 'DEATH',
];
const LINE = new RegExp(`^[\\s\\-*•#>]*\\**\\s*(${LABELS.join('|')})\\s*\\d*\\s*\\**\\s*[:：]\\s*(.*)$`, 'iu');
/** ИИ иногда пишет «Ида / Жива / 100 (заметка)» прямо в текст — ловим и применяем как отношения */
const PERSON_LINE = /^[\s\-*•]*\**([А-ЯЁA-Z][^/|\n]{0,40}?)\**\s*[/|]\s*(жива?|живы|мёртв[аы]?|мертв[аы]?|умер(?:ла)?|alive|dead)\s*[/|]\s*(\d{1,3})\s*(?:\/100)?\s*(.*)$/iu;
const JUNK = /^\s*(```.*|-{3,}|={3,}|\**\s*(служебный блок|служебные строки|блок|service block)\s*\**\s*:?)\s*$/iu;

const STAT_ALIASES: Record<string, StatKey | 'money'> = {
  здоровье: 'health', health: 'health',
  счастье: 'happiness', настроение: 'happiness', happiness: 'happiness',
  ум: 'smarts', интеллект: 'smarts', smarts: 'smarts',
  внешность: 'looks', красота: 'looks', looks: 'looks',
  карма: 'karma', karma: 'karma',
  деньги: 'money', money: 'money',
};

const num = (sign: string, digits: string) => {
  const n = Number(digits.replace(/[\s ]/g, '').replace(',', '.'));
  if (!Number.isFinite(n)) return 0;
  return /[-−–]/.test(sign) ? -n : n;
};

const MULT: [RegExp, number][] = [
  [/^(трлн|триллион|trillion|t\b)/i, 1e12], [/^(млрд|миллиард|billion|b\b|bn)/i, 1e9],
  [/^(млн|миллион|million|m\b|mln)/i, 1e6], [/^(тыс|тысяч|k\b|к\b|thousand)/i, 1e3],
];

/** «+2 млрд», «= 1 трлн», «-500», «1 000 000» */
export function parseMoney(v: string): { set?: number; delta?: number } | null {
  const m = v.match(/^\s*(=)?\s*([+\-−–]?)\s*\$?\s*(\d[\d\s ]*(?:[.,]\d+)?)\s*([a-zа-яё]+)?/iu);
  if (!m) return null;
  let n = num(m[2], m[3]);
  const mult = m[4] ? MULT.find(([re]) => re.test(m[4]))?.[1] ?? 1 : 1;
  n = Math.round(n * mult);
  if (!Number.isFinite(n) || Math.abs(n) > 1e18) return null;
  return m[1] ? { set: n } : { delta: n };
}

function parseEffects(v: string, b: AiBlock) {
  for (const part of v.split(/[,;]/)) {
    const m = part.match(/([a-zа-яё]+)\s*(=|:)?\s*([+\-−–]?)\s*(\d[\d\s]*)/iu);
    if (!m) continue;
    const key = STAT_ALIASES[m[1].toLowerCase()];
    if (!key) continue;
    const d = num(m[3], m[4]);
    if (key === 'money') { const r = parseMoney(part.slice(part.toLowerCase().indexOf(m[1].toLowerCase()) + m[1].length).replace(/^\s*:/, '')); if (r?.set !== undefined) b.moneySet = r.set; else if (r?.delta) b.effects.money = (b.effects.money ?? 0) + r.delta; }
    else if (m[2] === '=') b.statSet[key] = d;
    else b.effects.stats = { ...b.effects.stats, [key]: (b.effects.stats?.[key] ?? 0) + d };
  }
}

export function splitBlock(text: string): { story: string; block: AiBlock } {
  const block = emptyBlock();
  const keep: string[] = [];
  const raw: string[] = [];
  for (const line of text.split('\n')) {
    const ps = line.match(PERSON_LINE);
    if (ps) {
      raw.push(line.trim());
      const st = ps[2].toLowerCase();
      block.relSet.push({ name: ps[1].trim(), value: Math.max(0, Math.min(100, Number(ps[3]))), alive: /мёртв|мертв|умер|dead/.test(st) ? false : undefined, note: ps[4]?.replace(/^[\s(—–-]+|[)\s]+$/g, '').trim() || undefined });
      continue;
    }
    const m = line.match(LINE);
    if (!m) { if (!JUNK.test(line)) keep.push(line); continue; }
    raw.push(line.trim());
    const label = m[1].toUpperCase();
    const v = m[2].replace(/^\*+|\*+$/g, '').trim();
    if (!v) continue;
    if (label === 'ЗАПОМНИТЬ' || label === 'REMEMBER') block.remember.push(v);
    else if (label.startsWith('НОВЫЙ') || label === 'NEW PERSON') {
      const [name, relation, age, note] = v.split('|').map((s) => s.trim());
      const a = Number((age ?? '').replace(/\D/g, ''));
      if (name) block.newPeople.push({ name, relation: relation || 'знакомый', age: age && Number.isFinite(a) ? a : undefined, note: note || undefined });
    } else if (label === 'ЧЕЛОВЕК') {
      const [name, ...rest] = v.split('|').map((s) => s.trim());
      if (name && rest.join(' ').trim()) block.personNotes.push({ name, note: rest.join(' ').slice(0, 200) });
    } else if (label.startsWith('ЭФФЕКТ') || label.startsWith('EFFECT')) parseEffects(v, block);
    else if (label === 'ДЕНЬГИ' || label === 'MONEY') {
      const r = parseMoney(v);
      if (r?.set !== undefined) block.moneySet = r.set;
      else if (r?.delta) block.effects.money = (block.effects.money ?? 0) + r.delta;
    } else if (label.startsWith('ОТНОШЕН') || label.startsWith('RELATION')) {
      for (const part of v.split(/[,;]/)) {
        const m2 = part.match(/^\s*(.+?)\s*:?\s*([+\-−–])\s*(\d+)\s*$/u);
        if (m2) block.rel.push({ name: m2[1].trim(), delta: num(m2[2], m2[3]) });
      }
    } else if (label === 'КАРТИНКА' || label === 'IMAGE' || label === 'PICTURE') block.image = v.slice(0, 600);
    else if (label.startsWith('УМЕР') || label === 'DIED') block.died.push(v.split(/[|,(]/)[0].trim());
    else if (label.startsWith('ЖИВ') || label === 'ВОСКРЕС') block.revived.push(v.split(/[|,(]/)[0].trim());
    else if (label === 'ВАРИАНТ' || label === 'ВЫБОР' || label === 'OPTION' || label === 'CHOICE') { if (block.choices.length < 5) block.choices.push(v.replace(/^\d+[.)]\s*/, '').slice(0, 200)); }
    else if (label === 'ПРОШЛО' || label === 'ВРЕМЯ' || label === 'TIME PASSED' || label === 'ELAPSED') block.passed = v.slice(0, 60);
    else if (label === 'СТАТУС' || label === 'STATUS') {
      // ИИ иногда пишет несколько пар в одной строке: «город = X, страна = Y»
      for (const part of v.split(/[;,]\s*(?=[^,;=]{1,30}=)/)) {
        const m2 = part.match(/^(.{1,40}?)\s*[=:—–-]\s*(.+)$/u);
        if (m2) block.status.push([m2[1].trim().toLowerCase(), m2[2].trim().slice(0, 140)]);
      }
    } else if (label === 'ВНЕШНОСТЬ' || label === 'LOOK') {
      if (/^[=+\-−–]\s*\d+$/.test(v)) parseEffects('внешность ' + v, block); // перепутал со статом
      else block.look = v.slice(0, 300);
    } else if (label === 'ИМУЩЕСТВО') { for (const a of v.split(/;\s*/)) if (a.trim() && block.assets.length < 40) block.assets.push(a.trim().slice(0, 160)); }
    else if (label === 'НИТЬ ЗАКРЫТА') block.threadsClosed.push(v.slice(0, 200));
    else if (label === 'НИТЬ') block.threadsNew.push(v.slice(0, 200));
    else if (label === 'ПРАВИЛО УБРАТЬ') block.rulesRemove.push(v.slice(0, 200));
    else if (label === 'ПРАВИЛО') block.rules.push(v.slice(0, 300));
    else if (label === 'ВОЗРАСТ') { const a = Number(v.replace(',', '.').match(/\d+(\.\d+)?/)?.[0]); if (Number.isFinite(a) && a >= 0 && a < 100000) block.ageSet = a; }
    else if (label === 'СМЕРТЬ' || label === 'DEATH') { if (!/^(нет|no|none|-)$/i.test(v)) block.death = v.slice(0, 200); }
  }
  if (!block.choices.length) {
    // ИИ забыл «ВАРИАНТ:» и дал список в конце — забираем его
    const tail: string[] = [];
    const saved = keep.length;
    const ITEM = /^\s*(\d+[.)]|[-–—•*])\s+\S/;
    let i = keep.length;
    while (i > 0 && (ITEM.test(keep[i - 1]) || (!keep[i - 1].trim() && tail.length < 5))) {
      i--;
      if (keep[i].trim()) tail.unshift(keep[i].replace(/^\s*(\d+[.)]|[-–—•*])\s+/, '').replace(/\*+/g, '').trim());
    }
    if (tail.length >= 2) { keep.length = i; block.choices = tail.slice(0, 5); }
    else keep.length = saved;
  }
  block.ok = raw.length > 0;
  block.raw = raw.join('\n');
  return { story: keep.join('\n').trim(), block };
}
