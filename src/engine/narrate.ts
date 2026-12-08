import type { TextProvider } from '../ai/types';
import { emptyBlock, splitBlock, type AiBlock } from './aiBlock';
import { ageText, currentYear, personAge } from './engine';
import { lookText } from './hero';
import { cfg } from '../config';
import { HARD_RULES, LIMITS, stylePrompt } from './rules';
import { STAT_KEYS, STAT_LABELS, type Character, type Effects } from './types';
import { cultureFor, nameSamples } from './world';

/** Системная инструкция: настройки игрока + жёсткие правила (их не убрать) */
const system = () => `${stylePrompt()}\n${HARD_RULES}`;
const IMAGE_EXAMPLE = 'In a dusty courtyard sandbox, the main character and a boy of the same age build a lopsided sand castle, warm late afternoon sun through chestnut trees.';

/** Если ИИ не дал строку КАРТИНКА — отдельный короткий запрос */
export async function writeImagePrompt(ai: TextProvider, c: Character, scene: string): Promise<string> {
  const prompt = [
    `Сцена из жизни героя (${c.age} лет): ${scene}`,
    `Опиши этот кадр для художника НА АНГЛИЙСКОМ, 1-2 предложения: где, что происходит, кто ещё в кадре (возраст, одежда), свет. У КАЖДОГО человека в кадре пиши точный возраст цифрой: «a 30-year-old woman», «a 45-year-old man». Взрослых (18+) называй woman/man, НЕ girl/boy. Героя называй «the main character» и не описывай его внешность — её добавит игра. Без имён. Только описание. Пример: ${IMAGE_EXAMPLE}`,
  ].join('\n\n');
  const out = await ai.generate({ system: HARD_RULES, prompt, maxTokens: 150 });
  return splitBlock(out).story.replace(/^(КАРТИНКА|IMAGE|PICTURE)\s*:\s*/i, '').trim().slice(0, 600);
}

/** Перевести особые приметы на английский для картинок */
export async function translateLook(ai: TextProvider, ru: string): Promise<string> {
  if (!ru.trim()) return '';
  const out = await ai.generate({
    system: HARD_RULES,
    prompt: `Переведи описание внешности персонажа на английский как короткие теги для генератора картинок, через запятую, без лишних слов, без возраста:\n${ru}`,
    maxTokens: 80,
  });
  return splitBlock(out).story.split('\n')[0].replace(/^["'«]|["'»]$/g, '').trim().slice(0, 240);
}

/** ИИ любит дописывать «Что сделаешь?» — убираем, кнопки уже есть */
export function stripChoiceEcho(story: string, labels: string[]): string {
  const low = labels.map((l) => l.toLowerCase().replace(/[.!?]/g, '').trim());
  const lines = story.split('\n');
  while (lines.length) {
    const t = lines[lines.length - 1].trim().toLowerCase().replace(/^[-–—*•\d.)\s]+/, '').replace(/[.!?«»"]/g, '').trim();
    if (!t || low.includes(t) || /^(что|как) (ты )?(сделаешь|выберешь|поступишь|будешь делать|ответишь)/.test(t) || /^(варианты|выбор)\s*:?$/.test(t)) lines.pop();
    else break;
  }
  return lines.join('\n').trim();
}
const short = (s: string, n: number) => (s.length > n ? s.slice(0, n) + '…' : s);

export function effectsText(e: Effects = {}): string {
  const parts = STAT_KEYS.filter((k) => e.stats?.[k]).map((k) => `${STAT_LABELS[k]} ${e.stats![k]! > 0 ? '+' : ''}${e.stats![k]}`);
  if (e.money) parts.push(`деньги ${e.money > 0 ? '+' : ''}${e.money}`);
  return parts.join(', ');
}

/** Деньги словами: «1,2 трлн $» — так ИИ чувствует масштаб */
export function moneyWords(n: number): string {
  const a = Math.abs(n), sign = n < 0 ? 'минус ' : '';
  const f = (x: number) => (+x.toFixed(2)).toLocaleString('ru-RU');
  const w = a >= 1e12 ? `${f(a / 1e12)} трлн` : a >= 1e9 ? `${f(a / 1e9)} млрд` : a >= 1e6 ? `${f(a / 1e6)} млн` : a >= 1e3 ? `${f(a / 1e3)} тыс.` : String(Math.round(a));
  return `${sign}${w} $`;
}

/** Всё, что ИИ должен знать о герое */
export function buildContext(c: Character): string {
  const alive = c.people.filter((p) => p.alive)
    .map((p) => `- ${p.name} (${p.relation}, ${personAge(c, p)} лет, отношения ${p.rel}/100)${p.notes.length ? ': ' + p.notes.slice(-2).join('; ') : ''}`);
  const dead = c.people.filter((p) => !p.alive).map((p) => `${p.name} (${p.relation})`);
  const facts = c.memory.facts.slice(-30).map((f) => `- в ${f.age}: ${f.text}`);
  const recent = c.memory.recent.slice(-3)
    .map((r) => `- в ${r.age}: ${short(r.scene, 300)} → выбор: ${r.choice} → ${short(r.outcome, 250)}`);
  const status = Object.entries(c.status).map(([k, v]) => `${k}: ${v}`);
  const threads = c.threads.filter((t) => t.open).map((t) => `- (с ${t.since}) ${t.text}`);
  return [
    c.rules.length && `ПРАВИЛА МИРА (от гейм-мастера, это закон, важнее всего):\n${c.rules.map((r) => `- ${r}`).join('\n')}`,
    `Герой: ${c.name}, ${c.gender === 'f' ? 'женщина' : 'мужчина'}. Возраст: ${ageText(c.days)}. Сейчас ${currentYear(c)} год (родил${c.gender === 'f' ? 'ась' : 'ся'} в ${c.birthYear}). Живёт: ${c.city ? c.city + ', ' : ''}${c.country}. Семья при рождении: ${c.family.wealth === 'poor' ? 'бедная' : c.family.wealth === 'rich' ? 'богатая' : 'обычная'}.`,
    `Пиши о герое в ${c.gender === 'f' ? 'женском' : 'мужском'} роде (ты ${c.gender === 'f' ? 'пошла, сказала' : 'пошёл, сказал'}).`,
    `Внешность: ${lookText(c.look)}${c.look.changes ? `; изменения: ${c.look.changes}` : ''}.`,
    c.bio && `О герое (задал игрок, это правда этого мира): ${c.bio}`,
    `Черты: ${c.traits.join(', ') || 'не определены'}.`,
    `Статы (0-100): ${STAT_KEYS.map((k) => `${STAT_LABELS[k]} ${c.stats[k]}`).join(', ')}. Деньги: ${moneyWords(c.money)}.`,
    c.assets.length && `Имущество: ${c.assets.join('; ')}.`,
    status.length && `Сейчас: ${status.join('; ')}.`,
    c.memory.summary && `Жизнь до сих пор: ${c.memory.summary}`,
    threads.length && `Нити жизни (не забывай о них, развивай их):\n${threads.join('\n')}`,
    facts.length && `Важное:\n${facts.join('\n')}`,
    alive.length && `Люди рядом:\n${alive.join('\n')}`,
    dead.length && `Умерли: ${dead.join(', ')}.`,
    recent.length && `Последние события:\n${recent.join('\n')}`,
  ].filter(Boolean).join('\n\n');
}

const BLOCK_HELP = (lim: { stat: number; money?: number }) => [
  'Служебные строки (каждая с новой строки, только если нужны):',
  `ЭФФЕКТ: счастье +3, здоровье -10 (здоровье, счастье, ум, внешность, карма; от -${lim.stat} до +${lim.stat})`,
  'ДЕНЬГИ: -500 (сколько герой получил или потратил; можно «+3 млн», «+2 млрд», «= 1 трлн» — ставит точную сумму. Масштаб как в сюжете, без урезания)',
  'НОВЫЙ ЧЕЛОВЕК: имя | кто он герою | возраст | заметка',
  'ЧЕЛОВЕК: имя | что с ним стало (женился, уехал, разбогател, заболел — люди живут своей жизнью)',
  'ОТНОШЕНИЯ: имя +10 (как поменялось отношение человека к герою)',
  'УМЕР: имя (если умер кто-то из людей героя)',
  'СТАТУС: ключ = значение — одна пара на строку (что сейчас: работа, учёба, жильё, город, страна, отношения, здоровье, особое — например «бессмертие = да». «ключ = -» убирает)',
  'ВНЕШНОСТЬ: english tags (если внешность героя заметно и надолго изменилась: шрам, тату, седина, полнота; пиши ВСЕ изменения целиком)',
  'НИТЬ: долгая линия жизни (цель, мечта, враг, тайна, долг, обещание, большой проект) — если появилась новая',
  'НИТЬ ЗАКРЫТА: начало текста нити — если она закончилась',
  'ЗАПОМНИТЬ: одно короткое предложение о важном для будущего',
  'СМЕРТЬ: причина — ТОЛЬКО если герой умер в этот момент. Больше никак герой не умирает.',
  'НЕ пиши в тексте списков людей вида «Имя / Жив / 100» и других таблиц — только рассказ и служебные строки.',
].join('\n');

export interface NextOpts { first?: boolean; skip?: string; seed?: string; rewrite?: string; }

/**
 * Следующий момент жизни. ИИ сам решает, сколько времени прошло,
 * что было за это время, что происходит сейчас и какие есть варианты.
 */
export async function writeNext(ai: TextProvider, c: Character, o: NextOpts = {}): Promise<{ story: string; block: AiBlock; failed?: boolean }> {
  const cu = cultureFor(c.country);
  const time = o.rewrite
    ? `Перепиши текущий момент заново с учётом правил мира и фактов (они могли измениться). Прежний вариант сцены был: «${o.rewrite.slice(0, 800)}». Время не идёт: ПРОШЛО: 0 дней.`
    : o.first
    ? 'Это самое начало: сцена рождения героя (глазами младенца или чуть со стороны — как интереснее). ПРОШЛО: 0 дней.'
    : o.skip
      ? `Игрок хочет промотать время: «${o.skip}». Поставь ПРОШЛО по этому желанию и коротко, но конкретно расскажи, что было за это время.`
      : 'Сам реши, сколько времени прошло до следующего важного момента — как в реальной жизни: часы, день, неделя, месяц, год или несколько лет. В напряжённые моменты — мало, в спокойные периоды и в раннем детстве — больше. Не пропускай важное.';
  const prompt = [
    `ФАКТЫ О ГЕРОЕ:\n${buildContext(c)}`,
    time,
    o.seed && `Идея для момента (можно взять, переделать под эту жизнь или проигнорировать): ${o.seed}`,
    !o.first && 'Мир живёт сам по себе: за пропущенное время люди вокруг тоже менялись. Если прошло заметное время, кратко упомяни, что стало с 1-3 близкими, и отметь это строками ЧЕЛОВЕК / УМЕР / ОТНОШЕНИЯ.',
    `Новых людей называй именами, обычными для этого места и времени. Примеры: ${nameSamples(cu)}.`,
    [
      'Формат ответа:',
      'ПРОШЛО: сколько времени прошло с прошлого момента (например «3 месяца», «2 года», «5 дней»)',
      '(1-3 предложения: что было за это время — рост, учёба, работа, люди, здоровье, деньги. Если прошло мало — можно пропустить.)',
      '(пустая строка)',
      '(Сцена: 3-6 предложений, от второго лица, конкретно, закончи на моменте, где герою надо что-то решить.)',
      'ВАРИАНТ: ...',
      'ВАРИАНТ: ...',
      'ВАРИАНТ: ...',
      '(2-4 строки, КАЖДАЯ начинается со слова «ВАРИАНТ:». Короткие, очень разные по смыслу: осторожный, смелый, странный, тёмный. Игрок может сделать и что-то своё.)',
      `КАРТИНКА: кадр для художника НА АНГЛИЙСКОМ, 1-2 предложения: где, что происходит, кто ещё в кадре (возраст, одежда), свет. У КАЖДОГО человека в кадре пиши точный возраст цифрой: «a 30-year-old woman», «a 45-year-old man». Взрослых (18+) называй woman/man, НЕ girl/boy. Героя называй «the main character» и НЕ описывай его внешность — её добавит игра. Если героя нет в кадре, начни с «no main character». Без имён. Пример: ${IMAGE_EXAMPLE}`,
    ].join('\n'),
    BLOCK_HELP(LIMITS.scene),
    'НЕ перечисляй варианты внутри текста сцены и не спрашивай «что сделаешь?».',
  ].filter(Boolean).join('\n\n');
  try {
    const r = splitBlock(await ai.generate({ system: system(), prompt, maxTokens: cfg().tokensScene }));
    r.story = stripChoiceEcho(r.story, r.block.choices);
    if (!r.story) return { story: '', block: emptyBlock(), failed: true };
    return r;
  } catch (e) {
    console.warn('scene AI failed', e);
    return { story: '', block: emptyBlock(), failed: true };
  }
}

/**
 * Поправка гейм-мастера: игрок меняет мир напрямую, вне сюжета.
 * ИИ переводит просьбу в служебные строки, код применяет без лимитов.
 */
export async function writeGm(ai: TextProvider, c: Character, ask: string): Promise<{ story: string; block: AiBlock; failed?: boolean }> {
  const prompt = [
    `ФАКТЫ О ГЕРОЕ:\n${buildContext(c)}`,
    `ПОПРАВКА ГЕЙМ-МАСТЕРА (это не действие героя, а прямая правка мира или правил игры): «${ask}»`,
    [
      'Ты — помощник гейм-мастера. Сделай ровно то, что он просит, без спора, без «ошибки банка», без событий в сюжете.',
      'Сначала одно-два коротких предложения: что именно ты меняешь. Потом служебные строки:',
      'ДЕНЬГИ: = 1 трлн (поставить точно) или +500 млн',
      'ЭФФЕКТ: здоровье = 100, ум = 95 (точно) или счастье +20',
      'СТАТУС: ключ = значение (работа, титул, сила, бессмертие = да…; «ключ = -» убрать)',
      'ПРАВИЛО: постоянное правило мира или игры (например «Герой — триллионер, деньги никогда не кончаются», «В этом мире есть магия», «Пиши жёстче и подробнее»). Пиши его, если просьба про то, как мир или игра должны работать дальше.',
      'ПРАВИЛО УБРАТЬ: начало текста старого правила',
      'НОВЫЙ ЧЕЛОВЕК: имя | кто он герою | возраст | заметка',
      'ЧЕЛОВЕК: имя | что с ним теперь',
      'УМЕР: имя   /   ЖИВ: имя (вернуть умершего; «ЖИВ: герой» — вернуть самого героя)',
      'ОТНОШЕНИЯ: имя +30',
      'ВОЗРАСТ: 30 (поставить возраст героя в годах)',
      'ВНЕШНОСТЬ: english tags (вся новая внешность целиком)',
      'НИТЬ: новая линия жизни   /   НИТЬ ЗАКРЫТА: начало текста',
      'ЗАПОМНИТЬ: факт, который теперь правда',
      'Используй только нужные строки. Ничего не урезай.',
    ].join('\n'),
  ].join('\n\n');
  try {
    const r = splitBlock(await ai.generate({ system: HARD_RULES, prompt, maxTokens: cfg().tokensGm }));
    if (!r.block.ok) return { ...r, failed: true };
    return r;
  } catch (e) {
    console.warn('gm AI failed', e);
    return { story: '', block: emptyBlock(), failed: true };
  }
}

/** Последствия выбора + служебный блок */
export async function writeOutcome(
  ai: TextProvider, c: Character, scene: string, choice: string, custom: boolean,
): Promise<{ story: string; block: AiBlock; failed?: boolean }> {
  const lim = custom ? LIMITS.custom : LIMITS.preset;
  const prompt = [
    `ФАКТЫ О ГЕРОЕ:\n${buildContext(c)}`,
    `СЦЕНА: ${scene}`,
    `ВЫБОР ИГРОКА: ${choice}${custom ? ' (игрок сам придумал это действие)' : ''}`,
    custom && 'Действие игрока — главное в этом ходе. Опиши именно его, со всеми деталями, которые он написал. Не пропускай, не урезай и не подменяй его другим событием.',
    `Масштаб денег честный: у героя сейчас ${moneyWords(c.money)}. Считай итог от размера дела (захват мировой отрасли — это сотни миллиардов или триллионы, а не миллион). Если сумма меняется сильно — лучше поставь точный итог: «ДЕНЬГИ: = 3,5 трлн».`,
    'Напиши, что случилось дальше: 2-5 предложений, от второго лица. Последствия честные: глупое и опасное может кончиться плохо, смелое и умное — хорошо. Если действие займёт долго (учёба, проект, путешествие, отсидка), опиши, как оно шло и чем кончилось.',
    'Потом, после пустой строки, служебные строки.',
    'ПРОШЛО: сколько времени заняло само действие и его последствия (минуты, часы, дни, месяцы или годы — как в реальности). Пиши всегда.',
    BLOCK_HELP(lim),
    'ЗАПОМНИТЬ пиши всегда.',
  ].filter(Boolean).join('\n\n');
  try {
    const r = splitBlock(await ai.generate({ system: system(), prompt, maxTokens: cfg().tokensOutcome }));
    if (!r.story) return { ...r, failed: true };
    return r;
  } catch (e) {
    console.warn('outcome AI failed', e);
    return { story: '', block: emptyBlock(), failed: true };
  }
}

/**
 * «Бухгалтер»: после хода сверяет цифры с сюжетом и заново пишет панель «Сейчас» и имущество.
 * Возвращает блок; код заменяет статус и имущество целиком.
 */
export async function refreshState(ai: TextProvider, c: Character, lastStory: string): Promise<AiBlock | null> {
  const prompt = [
    `ФАКТЫ О ГЕРОЕ:\n${buildContext(c)}`,
    `ЧТО ТОЛЬКО ЧТО СЛУЧИЛОСЬ:\n${lastStory.slice(0, 1500)}`,
    [
      'Ты — внимательный бухгалтер этой жизни. Сверь цифры и списки с тем, что реально произошло по сюжету. Ничего не выдумывай сверх сюжета.',
      'Выведи только служебные строки:',
      'СТАТУС: ключ = значение — ПОЛНЫЙ список того, что сейчас правда о герое (4-10 строк: где живёт, чем занят, положение в мире, семья, здоровье, особое). Устаревшее не пиши.',
      'ИМУЩЕСТВО: одна вещь на строку (дома, машины, компании, доли, артефакты) — полный текущий список. Если ничего нет — не пиши.',
      `ДЕНЬГИ: = сумма — ТОЛЬКО если сейчас (${moneyWords(c.money)}) явно не совпадает с сюжетом. Иначе не пиши.`,
      'ОТНОШЕНИЯ: имя +N / -N — только если по сюжету явно изменилось, а в цифрах нет.',
      'УМЕР: имя — если по сюжету человек умер, а в списке он жив.',
    ].join('\n'),
  ].join('\n\n');
  try {
    const { block } = splitBlock(await ai.generate({ system: HARD_RULES, prompt, maxTokens: cfg().tokensBookkeeper }));
    return block.ok ? block : null;
  } catch { return null; }
}

/** Сжать старые записи в рассказ. Возвращает null, если не вышло. */
export async function summarizeLife(ai: TextProvider, c: Character): Promise<{ text: string; upTo: number } | null> {
  const upTo = c.age - 5;
  const old = c.memory.facts.filter((f) => f.age <= upTo);
  if (!old.length) return null;
  const prompt = [
    `Жизнь героя по имени ${c.name}.`,
    c.memory.summary && `Прежний рассказ: ${c.memory.summary}`,
    `Записи:\n${old.map((f) => `- в ${f.age}: ${f.text}`).join('\n')}`,
    'Сожми всё в один рассказ из 4-8 предложений, от третьего лица. Сохрани имена, важные события, травмы, привязанности, преступления, болезни, необычные способности. Без вступлений, только рассказ.',
  ].filter(Boolean).join('\n\n');
  try {
    const { story } = splitBlock(await ai.generate({ system: HARD_RULES, prompt, maxTokens: cfg().tokensSummary }));
    return story.length > 40 ? { text: story, upTo } : null;
  } catch {
    return null;
  }
}

/** Короткая эпитафия после смерти */
export async function writeEpitaph(ai: TextProvider, c: Character): Promise<string | null> {
  const prompt = [
    `ФАКТЫ О ГЕРОЕ:\n${buildContext(c)}`,
    `${c.name} умер${c.gender === 'f' ? 'ла' : ''} в ${c.age}${c.deathCause ? ` (${c.deathCause})` : ''}. Напиши 3-5 предложений о том, какой была эта жизнь, от третьего лица, честно, без пафоса. Только текст.`,
  ].join('\n\n');
  try {
    const { story } = splitBlock(await ai.generate({ system: system(), prompt, maxTokens: cfg().tokensEpitaph }));
    return story.length > 30 ? story : null;
  } catch { return null; }
}
