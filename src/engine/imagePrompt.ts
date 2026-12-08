import { cfg } from '../config';
import type { ImageRequest } from '../ai/types';
import { lookPrompt } from './hero';
import type { Character, HeroGender, Look } from './types';

/**
 * Запрос к модели картинок собирает КОД. ИИ даёт только описание кадра (англ.),
 * код добавляет словесный портрет героя и стиль.
 * Если в кадре может быть ребёнок — жёсткий запрет на откровенное. Не ослаблять.
 */
// Стиль, negative и размеры — в настройках (src/config.ts). Ниже — защита детей, она не настраивается.
const NEG_MINOR = 'nsfw, nude, naked, nudity, cleavage, breasts, lingerie, underwear, swimsuit, bikini, sexy, seductive, suggestive, erotic, revealing clothes, bare shoulders, makeup, lipstick, blush, adult woman, adult body, pin-up';
const SAFE_MINOR = 'age-appropriate modest clothing, fully clothed, innocent, wholesome, non-sexual';

// Только слова, которые почти всегда значат ребёнка. student, son, daughter, youth — нет: бывают взрослыми.
const CHILD_WORDS = /\b(child|children|kid|kids|boy|boys|girl|girls|baby|babies|toddler|infant|teen|teens|teenager|teenagers|schoolboy|schoolgirl|schoolchild\w*|\d{1,2}[- ]year[- ]old)\b/i;
const SEXUAL_WORDS = /\b(sexy|nude|naked|nudity|lingerie|cleavage|breasts?|seductive|erotic|nsfw|aroused|undress\w*|topless|bikini)\b/i;

function mentionsMinor(desc: string): boolean {
  // любой возраст цифрой младше 18 — ребёнок
  const ages = [...desc.matchAll(/(\d{1,3})[- ]years?[- ]old|\baged (\d{1,3})/gi)].map((m) => Number(m[1] ?? m[2]));
  if (ages.some((a) => a < 18)) return true;
  // убираем только тех, у кого явно 18+ («25-year-old girl», «girl aged 25»), и смотрим, остались ли дети
  const rest = desc
    .replace(/\b(\d{1,3})[- ]years?[- ]old(\s+\w+)?/gi, (m, n) => (Number(n) >= 18 ? ' ' : m))
    .replace(/\b\w+,? aged (\d{1,3})/gi, (m, n) => (Number(n) >= 18 ? ' ' : m));
  return CHILD_WORDS.test(rest);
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
  const { imageStyle: STYLE, imageNegative: NEG_BASE } = cfg();
  return {
    prompt: [d, hero, minorSafe ? SAFE_MINOR : '', STYLE].filter(Boolean).join('. '),
    negative: minorSafe ? `${NEG_MINOR}, ${NEG_BASE}` : NEG_BASE,
    width: cfg().imageWidth, height: cfg().imageHeight,
    minorSafe,
  };
}

/** Портрет героя при создании: взрослый (20 лет), всегда без откровенного */
export function buildPortraitRequest(l: Look, cultureId: string, g: HeroGender): ImageRequest {
  const { imageStyle: STYLE, imageNegative: NEG_BASE } = cfg();
  return {
    prompt: `anime character portrait, upper body, facing viewer, ${lookPrompt(l, cultureId, g, 20)}, casual everyday clothes, plain soft background. ${STYLE}`,
    negative: `nsfw, nude, naked, nudity, cleavage, lingerie, underwear, sexy, seductive, erotic, ${NEG_BASE}, multiple people`,
    width: cfg().portraitWidth, height: cfg().portraitHeight,
  };
}
