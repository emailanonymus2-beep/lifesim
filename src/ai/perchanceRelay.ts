import type { ImageProvider, TextProvider } from './types';

/**
 * Perchance не имеет API. Мы ходим через локальный relay (npm run relay):
 * игра -> relay -> userscript -> страница на perchance.org -> их ИИ.
 * См. perchance/README.md и docs/PERCHANCE.md.
 */
const RELAY = (import.meta.env.VITE_RELAY_URL as string | undefined) ?? 'http://127.0.0.1:8787';

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${RELAY}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? `relay ${res.status}`);
  return data.result as T;
}

export const perchanceText: TextProvider = { id: 'perchance', generate: (req) => post<string>('/api/text', req) };
export const perchanceImage: ImageProvider = {
  id: 'perchance',
  async generate(req) {
    // Perchance принимает только стандартные размеры
    const out = await post<string>('/api/image', { ...req, width: req.width ?? 768, height: req.height ?? 512 });
    if (typeof out !== 'string' || !out.startsWith('data:image')) {
      throw new Error('relay вернул не картинку: ' + String(out).slice(0, 80));
    }
    return out;
  },
};

export async function relayStatus(): Promise<boolean> {
  try { return (await (await fetch(`${RELAY}/status`)).json()).relayConnected === true; } catch { return false; }
}
