import { emptyLook, newCharacter, YEAR } from './engine';
import { COUNTRIES, countryByName } from './world';
import { deleteAlbum } from './album';
import type { Character } from './types';

/** Сохранения в браузере (localStorage). Картинки не храним, только героя. */
const KEY = 'lifesim:saves:v1';
const LAST = 'lifesim:last';

function readAll(): Record<string, Character> {
  try { return JSON.parse(localStorage.getItem(KEY) ?? '{}'); } catch { return {}; }
}
function writeAll(all: Record<string, Character>) {
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) { console.warn('save failed', e); }
}

/** Привести старый или чужой JSON к текущему формату */
export function normalize(raw: unknown): Character | null {
  const r = raw as Partial<Character> & { log?: unknown };
  if (!r || typeof r !== 'object' || typeof r.name !== 'string' || typeof r.age !== 'number') return null;
  const base = newCharacter(r.name);
  const { log: _old, ...rest } = r;
  void _old;
  // старый формат: country = «Россия, Самара»
  let country = r.country ?? base.country, city = r.city ?? '';
  if (!r.city && country.includes(',')) { const [a, ...b] = country.split(','); country = a.trim(); city = b.join(',').trim(); }
  const culture = r.culture ?? countryByName(country)?.culture ?? COUNTRIES[0].culture;
  const sc = r.scene as (Character['scene'] & { choices?: string[] }) | undefined;
  return {
    ...base, ...rest,
    id: r.id || base.id,
    stats: { ...base.stats, ...(r.stats ?? {}) },
    flags: r.flags ?? {},
    traits: r.traits ?? [],
    people: Array.isArray(r.people) ? r.people.map((p) => ({ ...p, rel: typeof p.rel === 'number' ? p.rel : 50, notes: p.notes ?? [] })) : [],
    gender: r.gender === 'f' ? 'f' : 'm',
    appearance: r.appearance ?? '',
    family: r.family ?? base.family,
    memory: { ...base.memory, ...(r.memory ?? {}) },
    days: typeof r.days === 'number' ? r.days : r.age * YEAR,
    birthYear: r.birthYear ?? new Date().getFullYear() - r.age,
    country, city, culture,
    look: { ...emptyLook(), ...(r.look ?? {}), extra: r.look?.extra ?? (r.look ? '' : r.appearance ?? ''), extraEn: r.look?.extraEn ?? '' },
    bio: r.bio ?? '',
    status: r.status ?? {},
    threads: Array.isArray(r.threads) ? r.threads : [],
    rules: Array.isArray(r.rules) ? r.rules : [],
    assets: Array.isArray(r.assets) ? r.assets : [],
    back: r.back && r.back.state ? r.back : undefined,
    // старая сцена без вариантов — выбросить, ИИ напишет новую
    scene: sc && Array.isArray(sc.choices) ? sc : undefined,
  };
}

export function saveHero(c: Character) {
  const all = readAll();
  all[c.id] = { ...c, updatedAt: Date.now() };
  writeAll(all);
  try { localStorage.setItem(LAST, c.id); } catch { /* ignore */ }
}

export const listHeroes = (): Character[] =>
  Object.values(readAll()).map(normalize).filter((c): c is Character => !!c).sort((a, b) => b.updatedAt - a.updatedAt);

export const loadHero = (id: string) => normalize(readAll()[id]);

export function deleteHero(id: string) {
  const all = readAll();
  delete all[id];
  writeAll(all);
  deleteAlbum(id);
}

export function lastHeroId(): string | null {
  try { return localStorage.getItem(LAST); } catch { return null; }
}

export function exportHero(c: Character) {
  const blob = new Blob([JSON.stringify(c, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `lifesim-${c.name}-${c.age}.json`.replace(/[^\p{L}\p{N}._-]+/gu, '_');
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export async function importHero(file: File): Promise<Character> {
  const c = normalize(JSON.parse(await file.text()));
  if (!c) throw new Error('Это не файл героя Lifesim');
  saveHero(c);
  return c;
}
