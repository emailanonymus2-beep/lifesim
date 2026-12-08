import type { ImageRequest } from '../ai/types';
import { lookPrompt } from './hero';
import type { Character, HeroGender, Look } from './types';

/**
 * Запрос к модели картинок собирает КОД. ИИ даёт только описание кадра (англ.),
 * код добавляет словесный портрет героя и стиль.
 * Если в кадре может быть ребёнок — жёсткий запрет на откровенное. Не ослаблять.
 */
export const STYLE = '2D anime screencap, anime key visual, cel shading, clean bold lineart, vibrant flat colors, expressive anime eyes, shonen anime aesthetic, hand-drawn anime background';
const NEG_STYLE = 'photorealistic, realistic, photo, photograph, 3d render, cgi, hyperrealistic, semi-realistic, western cartoon';
const NEG_BASE = `text, letters, words, caption, watermark, signature, speech bubble, logo, extra fingers, deformed hands, blurry, ${NEG_STYLE}`;
const NEG_MINOR = 'nsfw, nude, naked, nudity, cleavage, breasts, lingerie, underwear, swimsuit, bikini, sexy, seductive, suggestive, erotic, revealing clothes, bare shoulders, makeup, lipstick, blush, adult woman, adult body, pin-up';
const SAFE_MINOR = 'age-appropriate modest clothing, fully clothed, innocent, wholesome, non-sexual';

// Только слова, которые почти всегда значат ребёнка. student, son, daughter, youth — нет: бывают взрослыми.
const CHILD_WORDS = /\b(child|children|kid|kids|boy|boys|girl|girls|baby|babies|toddler|infant|teen|teens|teenager|teenagers|schoolboy|schoolgirl|schoolchild\w*|\d{1,2}[- ]year[- ]old)\b/i;
const SEXUAL_WORDS = /\b(sexy|nude|naked|nudity|lingerie|cleavage|breasts?|seductive|erotic|nsfw|aroused|undress\w*|topless|bikini)\b/i;

function mentionsMinor(desc: string): boolean {
  if (!CHILD_WORDS.test(desc)) return false;
  // "30-year-old" — взрослый; ловим числа < 18
  const ages = [...desc.matchAll(/(\d{1,3})[- ]year[- ]old/gi)].map((m) => Number(m[1]));
  if (ages.length && ages.every((a) => a >= 18) && !/\b(child|children|kid|kids|baby|toddler|infant|teen\w*|schoolboy|schoolgirl)\b/i.test(desc)) return false;
  return true;
}

const NO_HERO = /\b(no main character|without the main character)\b/i;

export function buildImageRequest(desc: string, c: Character): ImageRequest & { minorSafe: boolean } {
  let d = desc.replace(/\s+/g, ' ').trim();
  const withHero = !NO_HERO.test(d);
  d = d.replace(NO_HERO, '').replace(/^[\s,.:;-]+/, '');
  const hero = withHero ? `main character: ${lookPrompt(c.look, c.culture, c.gender, c.age)}` : '';
  const minorSafe = (withHero && c.age < 18) || mentionsMinor(d);
  if (minorSafe && SEXUAL_WORDS.test(d)) d = `an everyday scene from the life of a ${c.age}-year-old`;
  if (!d) d = `an everyday scene from the life of a ${c.age}-year-old person`;
  return {
    prompt: [d, hero, minorSafe ? SAFE_MINOR : '', STYLE].filter(Boolean).join('. '),
    negative: minorSafe ? `${NEG_MINOR}, ${NEG_BASE}` : NEG_BASE,
    width: 768, height: 512,
    minorSafe,
  };
}

/** Портрет героя при создании: взрослый (20 лет), всегда без откровенного */
export function buildPortraitRequest(l: Look, cultureId: string, g: HeroGender): ImageRequest {
  return {
    prompt: `anime character portrait, upper body, facing viewer, ${lookPrompt(l, cultureId, g, 20)}, casual everyday clothes, plain soft background. ${STYLE}`,
    negative: `nsfw, nude, naked, nudity, cleavage, lingerie, underwear, sexy, seductive, erotic, ${NEG_BASE}, multiple people`,
    width: 512, height: 768,
  };
}
