import { addFact } from './memory';
import { emptyLook, newCharacter, uid } from './engine';
import { COUNTRIES, CULTURES, countryByName, cultureById, firstName, fullName } from './world';
import type { Character, HeroGender, Look, Parents, Person, StatKey, Wealth } from './types';

/** Всё, что игрок выбирает при создании героя */
export interface HeroSetup {
  name: string;
  gender: HeroGender;
  country: string;
  city: string;
  culture: string;
  birthYear: number;
  look: Look;
  bio: string;
  wealth: Wealth;
  parents: Parents;
  traits: string[]; // ключи из TRAITS
}

/** Черты: ключ (м.р.) → ж.р. и сдвиги статов при рождении */
export const TRAITS: Record<string, { f: string; stats?: Partial<Record<StatKey, number>> }> = {
  'упрямый': { f: 'упрямая' }, 'добрый': { f: 'добрая', stats: { karma: 5 } },
  'трусливый': { f: 'трусливая' }, 'вспыльчивый': { f: 'вспыльчивая', stats: { karma: -3 } },
  'умный': { f: 'умная', stats: { smarts: 10 } }, 'ленивый': { f: 'ленивая', stats: { smarts: -3 } },
  'обаятельный': { f: 'обаятельная', stats: { looks: 5 } }, 'злопамятный': { f: 'злопамятная', stats: { karma: -3 } },
  'мечтательный': { f: 'мечтательная', stats: { happiness: 3 } }, 'жадный': { f: 'жадная', stats: { karma: -5 } },
  'смелый': { f: 'смелая' }, 'замкнутый': { f: 'замкнутая', stats: { happiness: -3 } },
  'хитрый': { f: 'хитрая' }, 'весёлый': { f: 'весёлая', stats: { happiness: 5 } },
  'жестокий': { f: 'жестокая', stats: { karma: -8 } }, 'честолюбивый': { f: 'честолюбивая' },
};
export const traitLabel = (key: string, g: HeroGender) => (g === 'f' ? TRAITS[key]?.f ?? key : key);

export const WEALTH: Record<Wealth, { label: string; hint: string; gen: string }> = {
  poor: { label: 'Бедная', hint: 'долги, тесно', gen: 'бедной' },
  mid: { label: 'Обычная', hint: 'как у всех', gen: 'обычной' },
  rich: { label: 'Богатая', hint: 'свой дом, связи', gen: 'богатой' },
};
export const PARENTS: Record<Parents, { label: string; text: string }> = {
  both: { label: 'Оба родителя', text: 'с мамой и папой' },
  mom: { label: 'Только мама', text: 'с мамой, без отца' },
  dad: { label: 'Только отец', text: 'с отцом, без матери' },
  none: { label: 'Детдом', text: 'в детском доме' },
};

/** Варианты внешности: русская подпись → английские слова для картинки */
export const HAIR: Record<string, string> = {
  'чёрные': 'black', 'тёмно-каштановые': 'dark brown', 'каштановые': 'chestnut brown', 'русые': 'light brown',
  'светлые': 'blonde', 'платиновые': 'platinum blonde', 'рыжие': 'ginger red', 'белые': 'white',
};
export const STYLE: Record<string, string> = {
  'короткие': 'short', 'ёжик': 'buzz cut', 'средние': 'medium-length', 'длинные': 'long', 'кудрявые': 'curly',
  'растрёпанные': 'messy spiky', 'хвост': 'ponytail', 'косы': 'braided', 'каре': 'bob cut',
};
export const EYES: Record<string, string> = {
  'карие': 'brown', 'тёмные': 'dark brown', 'серые': 'grey', 'голубые': 'blue', 'зелёные': 'green', 'янтарные': 'amber', 'разные': 'heterochromia, one blue one brown',
};
export const BUILD: Record<string, string> = {
  'худое': 'slim', 'обычное': 'average', 'спортивное': 'athletic', 'крепкое': 'stocky', 'полное': 'chubby', 'высокое, худое': 'tall and lanky', 'маленькое': 'petite',
};

const pick = <T,>(a: T[], rng = Math.random) => a[Math.floor(rng() * a.length)];
const DARK = /East Asian|South Asian|African|Middle Eastern|Arab|Persian|Latin|Caucasian|Turkish|Central Asian|Southeast|Mediterranean|Brazilian|Greek|Balkan/;

export function randomLook(cultureId: string, g: HeroGender, rng = Math.random): Look {
  const dark = DARK.test(cultureById(cultureId).look);
  const hair = dark ? pick(['чёрные', 'чёрные', 'тёмно-каштановые', 'каштановые'], rng) : pick(Object.keys(HAIR).filter((h) => h !== 'белые' && h !== 'платиновые'), rng);
  const eyes = dark ? pick(['карие', 'тёмные', 'тёмные', 'янтарные'], rng) : pick(['карие', 'серые', 'голубые', 'зелёные', 'тёмные'], rng);
  const style = g === 'f' ? pick(['длинные', 'средние', 'хвост', 'косы', 'каре', 'кудрявые'], rng) : pick(['короткие', 'ёжик', 'растрёпанные', 'средние', 'кудрявые'], rng);
  return { ...emptyLook(), hair, style, eyes, build: pick(Object.keys(BUILD), rng) };
}

/** Английский словесный портрет — вставляется в КАЖДЫЙ запрос картинки */
export function lookPrompt(l: Look, cultureId: string, g: HeroGender, age: number): string {
  const origin = cultureById(cultureId).look;
  const who = age < 3 ? (g === 'f' ? 'baby girl' : 'baby boy') : age < 13 ? (g === 'f' ? 'little girl' : 'little boy')
    : age < 18 ? (g === 'f' ? 'teenage girl' : 'teenage boy') : age < 60 ? (g === 'f' ? 'woman' : 'man') : (g === 'f' ? 'elderly woman' : 'elderly man');
  const parts = [
    `${age}-year-old ${who}`, origin,
    age < 3 ? `${HAIR[l.hair] ?? l.hair} hair` : `${HAIR[l.hair] ?? l.hair} ${STYLE[l.style] ?? l.style} hair`,
    `${EYES[l.eyes] ?? l.eyes} eyes`,
    age >= 6 ? `${BUILD[l.build] ?? l.build} build` : '',
    l.extraEn, l.changes,
  ];
  return parts.filter(Boolean).join(', ');
}

/** Внешность по-русски — для ИИ-рассказчика */
export const lookText = (l: Look) =>
  [`${l.hair} ${l.style} волосы`, `${l.eyes} глаза`, `телосложение ${l.build}`, l.extra].filter(Boolean).join(', ');

export function randomSetup(rng = Math.random): HeroSetup {
  const gender: HeroGender = rng() < 0.5 ? 'm' : 'f';
  const ct = pick(COUNTRIES, rng);
  const keys = Object.keys(TRAITS);
  const traits: string[] = [];
  while (traits.length < 2) { const t = pick(keys, rng); if (!traits.includes(t)) traits.push(t); }
  return {
    name: fullName(cultureById(ct.culture), gender, rng), gender, country: ct.name, city: pick(ct.cities, rng), culture: ct.culture,
    birthYear: 1990 + Math.floor(rng() * 36), look: randomLook(ct.culture, gender, rng), bio: '',
    wealth: pick(['poor', 'mid', 'mid', 'rich'] as Wealth[], rng),
    parents: pick(['both', 'both', 'mom', 'dad', 'none'] as Parents[], rng), traits,
  };
}

export const randomName = (s: Pick<HeroSetup, 'culture' | 'gender'>, rng = Math.random) => fullName(cultureById(s.culture), s.gender, rng);

export function describeSetup(s: HeroSetup): string {
  const traits = s.traits.map((t) => traitLabel(t, s.gender));
  const place = s.city ? `${s.city} (${s.country})` : s.country;
  return `Родится в ${s.birthYear} году, ${place}, в ${WEALTH[s.wealth].gen} семье, ${PARENTS[s.parents].text}.${traits.length ? ' Характер: ' + traits.join(', ') + '.' : ''}`;
}

/** Создать героя по выбору игрока: статы, родители, первые записи памяти */
export function createHero(s: HeroSetup, rng = Math.random): Character {
  const cu = cultureById(s.culture);
  let c = newCharacter(s.name.trim() || randomName(s, rng));
  c.gender = s.gender;
  c.country = s.country.trim() || 'Где-то';
  c.city = s.city.trim();
  c.culture = cu.id;
  c.birthYear = s.birthYear;
  c.look = { ...s.look };
  c.appearance = lookText(s.look);
  c.bio = s.bio.trim().slice(0, 1500);
  c.family = { wealth: s.wealth, parents: s.parents };
  c.traits = s.traits.map((t) => traitLabel(t, s.gender));
  const bump = (k: StatKey, d: number) => { c.stats[k] = Math.max(0, Math.min(100, c.stats[k] + d)); };
  for (const t of s.traits) for (const [k, d] of Object.entries(TRAITS[t]?.stats ?? {})) bump(k as StatKey, d as number);
  if (s.wealth === 'poor') { bump('happiness', -5); bump('health', -5); }
  if (s.wealth === 'rich') { bump('happiness', 5); bump('smarts', 5); }
  if (s.parents === 'none') { bump('happiness', -10); }
  bump('looks', Math.round((rng() - 0.5) * 30));
  bump('smarts', Math.round((rng() - 0.5) * 30));

  const used = new Set<string>();
  const parent = (g: 'm' | 'f', relation: string): Person => {
    const name = firstName(cu, g, used, rng); used.add(name);
    return { id: uid(), name, relation, ageDiff: 19 + Math.floor(rng() * 17), alive: true, gender: g, notes: [], rel: 75 };
  };
  if (s.parents === 'both' || s.parents === 'mom') c.people.push(parent('f', 'мама'));
  if (s.parents === 'both' || s.parents === 'dad') c.people.push(parent('m', 'папа'));

  const born = s.gender === 'f' ? 'Родилась' : 'Родился';
  c = addFact(c, 0, `${born} в ${s.birthYear} году (${c.city ? c.city + ', ' : ''}${c.country}) в ${WEALTH[s.wealth].gen} семье, ${PARENTS[s.parents].text}`);
  return c;
}

export { COUNTRIES, CULTURES, countryByName };
