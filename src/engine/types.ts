export type StatKey = 'health' | 'happiness' | 'smarts' | 'looks' | 'karma';
export const STAT_KEYS: StatKey[] = ['health', 'happiness', 'smarts', 'looks', 'karma'];
export const STAT_LABELS: Record<StatKey, string> = {
  health: 'здоровье', happiness: 'счастье', smarts: 'ум', looks: 'внешность', karma: 'карма',
};

export type Gender = 'm' | 'f' | 'any';
export type HeroGender = 'm' | 'f';
export type Wealth = 'poor' | 'mid' | 'rich';
export type Parents = 'both' | 'mom' | 'dad' | 'none';

/** Человек в жизни героя. Возраст считается от героя: age = hero.age + ageDiff */
export interface Person {
  id: string;
  name: string;
  relation: string;
  ageDiff: number;
  alive: boolean;
  gender: Gender;
  notes: string[];
  /** отношения с героем 0..100 */
  rel: number;
}

export interface Fact { age: number; text: string; }
export interface RecentEntry { age: number; scene: string; choice: string; outcome: string; }

/** Память в три слоя: рассказ (сжатое старое) → факты → последние сцены */
export interface Memory {
  summary: string;
  summarizedUpTo: number;
  facts: Fact[];
  recent: RecentEntry[];
}

/** Сцена, которая уже написана, но выбор ещё не сделан (переживает перезагрузку) */
export interface PendingScene {
  text: string;
  /** варианты от ИИ */
  choices: string[];
  /** «прошло 3 месяца» — сколько времени пропустили до сцены */
  gap?: string;
  eventId?: string;
  raw?: string;
  /** описание кадра на английском */
  image?: string;
  /** как просили промотать (для «другой сцены») */
  skip?: string;
}

/** Внешность героя для картинок */
export interface Look {
  hair: string; style: string; eyes: string; build: string;
  /** особые приметы по-русски (игрок пишет) */
  extra: string;
  /** то же по-английски (переводит ИИ) */
  extraEn: string;
  /** изменения по жизни (шрамы, тату, седина) — пишет ИИ, англ. */
  changes: string;
  /** портрет (маленький jpeg data URL) */
  portrait?: string;
}

export interface Thread { text: string; open: boolean; since: number; }

export interface Character {
  id: string;
  name: string;
  /** полных лет — всегда floor(days / 365.25) */
  age: number;
  /** сколько дней прожито */
  days: number;
  birthYear: number;
  country: string;
  city: string;
  /** культура имён (world.ts) */
  culture: string;
  look: Look;
  /** «о герое» от игрока */
  bio: string;
  /** что сейчас: работа, где живёт, особое (ставит ИИ) */
  status: Record<string, string>;
  /** долгие линии жизни: цели, враги, тайны, долги — ИИ видит их всегда */
  threads: Thread[];
  /** правила мира от гейм-мастера (игрока) — важнее всего */
  rules: string[];
  /** имущество: дома, машины, компании, артефакты (ведёт ИИ) */
  assets: string[];
  /** шаг назад: состояние до сцены или до выбора */
  back?: { kind: 'scene' | 'choice'; state: Character; skip?: string };
  deathCause?: string;
  gender: HeroGender;
  /** внешность словами, для картинок */
  appearance: string;
  family: { wealth: Wealth; parents: Parents };
  traits: string[];
  stats: Record<StatKey, number>; // 0..100
  money: number;
  flags: Record<string, boolean | number | string>;
  people: Person[];
  memory: Memory;
  scene?: PendingScene;
  dead?: boolean;
  createdAt: number;
  updatedAt: number;
}

/** Что событие делает с миром. Только код применяет это. */
export interface Effects {
  stats?: Partial<Record<StatKey, number>>; // дельты
  money?: number;
  setFlags?: Record<string, boolean | number | string>;
  addTraits?: string[];
}

export interface Choice {
  id: string;
  label: string;
  effects?: Effects;
  /** Запись в память от кода. Можно {age}, {name}, {npc}. Пишется всегда, не зависит от ИИ. */
  memory?: string;
  /** подсказка ИИ, к чему ведёт выбор */
  outcomeHint?: string;
}

/** Человек, которого событие создаёт (или берёт уже знакомого) */
export interface NpcSpec {
  relation: string;
  /** на сколько лет старше героя: [от, до] */
  ageDiff: [number, number];
  gender?: Gender;
  /** взять живого человека с таким же relation, если есть */
  reuseRelation?: boolean;
}

export interface GameEvent {
  id: string;
  age: [number, number];
  /** 1 = светлое, 5 = очень тёмное */
  intensity: 1 | 2 | 3 | 4 | 5;
  tags: string[];
  weight?: number;
  once?: boolean;
  when?: (c: Character) => boolean;
  npc?: NpcSpec;
  /** базовый текст (работает и без ИИ). Можно {age}, {name}, {npc} */
  base: string;
  aiHint?: string;
  choices: Choice[];
}
