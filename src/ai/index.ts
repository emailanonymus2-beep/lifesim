import { a1111 } from './a1111';
import { mockImage, mockText } from './mock';
import { openaiCompat } from './openaiCompat';
import { getPerchanceRoot, perchanceNativeImage, perchanceNativeText } from './perchanceNative';
import { perchanceImage, perchanceText } from './perchanceRelay';
import type { ImageProvider, TextProvider } from './types';

const env = import.meta.env;

/** На perchance.org всегда берём их плагины напрямую, .env не нужен */
export const onPerchance = () => getPerchanceRoot() !== null;

export function getTextProvider(): TextProvider {
  const pc = getPerchanceRoot();
  if (pc) return perchanceNativeText(pc);
  switch (env.VITE_TEXT_PROVIDER) {
    case 'openai': return openaiCompat(env.VITE_TEXT_BASE_URL, env.VITE_TEXT_MODEL, env.VITE_TEXT_API_KEY);
    case 'perchance': return perchanceText;
    default: return mockText;
  }
}
export function getImageProvider(): ImageProvider {
  const pc = getPerchanceRoot();
  if (pc) return perchanceNativeImage(pc);
  switch (env.VITE_IMAGE_PROVIDER) {
    case 'a1111': return a1111(env.VITE_IMAGE_BASE_URL);
    case 'perchance': return perchanceImage;
    default: return mockImage;
  }
}
