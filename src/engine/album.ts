import { cfg } from '../config';
/** Фотоальбом жизни: маленькие картинки сцен. Хранится отдельно от героя, чтобы сохранения были лёгкими. */
export interface Photo { days: number; label: string; key: string; src: string; }
const KEY = (id: string) => `lifesim:album:${id}`;

export function loadAlbum(id: string): Photo[] {
  try { return JSON.parse(localStorage.getItem(KEY(id)) ?? '[]'); } catch { return []; }
}
export function addPhoto(id: string, p: Photo) {
  const all = loadAlbum(id);
  if (all.some((x) => x.key === p.key)) return;
  all.push(p);
  let list = all.slice(-cfg().albumMax);
  // не влезло — выкидываем старые, пока не влезет
  while (list.length) {
    try { localStorage.setItem(KEY(id), JSON.stringify(list)); return; } catch { list = list.slice(Math.ceil(list.length / 4)); }
  }
}
export function removePhoto(id: string, key: string) {
  try { localStorage.setItem(KEY(id), JSON.stringify(loadAlbum(id).filter((p) => p.key !== key))); } catch { /* ignore */ }
}
export function deleteAlbum(id: string) { try { localStorage.removeItem(KEY(id)); } catch { /* ignore */ } }
