import type { ImageProvider, TextProvider } from './types';

/**
 * Игра запущена прямо на perchance.org: плагины доступны без relay.
 * Загрузчик (scripts/build-perchance.mjs) кладёт `root` генератора в globalThis.__pcRoot.
 */
interface PcRoot {
  ai: (o: { instruction: string }) => Promise<unknown>;
  t2i: (o: Record<string, unknown>) => Promise<unknown>;
}

export function getPerchanceRoot(): PcRoot | null {
  const r = (globalThis as { __pcRoot?: PcRoot }).__pcRoot;
  return r && typeof r.ai === 'function' && typeof r.t2i === 'function' ? r : null;
}

type Any = Record<string, unknown> | null | undefined;

export function perchanceNativeText(root: PcRoot): TextProvider {
  return {
    id: 'perchance-native',
    async generate({ system, prompt }) {
      const r = (await root.ai({ instruction: (system ? system + '\n\n' : '') + prompt })) as Any | string;
      if (typeof r === 'string') return r;
      if (r && typeof r.text === 'string') return r.text;
      if (r && typeof r.generatedText === 'string') return r.generatedText;
      throw new Error('неизвестный формат текста: ' + Object.keys(r ?? {}).join(','));
    },
  };
}

const blobToDataUrl = (b: Blob) => new Promise<string>((ok, bad) => {
  const fr = new FileReader();
  fr.onload = () => ok(String(fr.result));
  fr.onerror = () => bad(fr.error);
  fr.readAsDataURL(b);
});

export function perchanceNativeImage(root: PcRoot): ImageProvider {
  return {
    id: 'perchance-native',
    async generate({ prompt, negative = '', width = 768, height = 512, seed = -1 }) {
      const r = (await root.t2i({ prompt, negativePrompt: negative, resolution: `${width}x${height}`, seed })) as Any | string;
      if (typeof r === 'string') return r;
      if (r && typeof r.dataUrl === 'string') return r.dataUrl;
      const out = (r?.iframe as { textToImagePluginOutput?: { dataUrl?: string; blob?: Blob } } | undefined)?.textToImagePluginOutput;
      if (out?.dataUrl) return out.dataUrl;
      if (out?.blob) return blobToDataUrl(out.blob);
      throw new Error('неизвестный формат картинки: ' + Object.keys(r ?? {}).join(','));
    },
  };
}
