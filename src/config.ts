/**
 * ═══════════════════════════════════════════════════════════
 *  НАСТРОЙКИ LIFESIM — всё, что можно крутить, лежит тут.
 * ═══════════════════════════════════════════════════════════
 *
 * Два способа менять:
 *  1) В игре: Меню → «Настройки». Сохраняется в браузере, код трогать не надо.
 *  2) Здесь, в DEFAULTS — это значения «по умолчанию» для всех новых браузеров.
 *
 * Чего тут НЕТ (и не будет): защита детей на картинках и правило «никакого
 * сексуального контента младше 18». Это жёсткая граница проекта, она в коде
 * (`engine/rules.ts`, `engine/imagePrompt.ts`) и не отключается.
 */

export interface Settings {
  // ── ИИ-рассказчик ──
  /** Главная инструкция рассказчику: стиль, тон, свобода. Каждая строка — отдельное правило. */
  narratorStyle: string;

  // ── Картинки ──
  /** Стиль рисовки: добавляется в конец каждой картинки */
  imageStyle: string;
  /** Чего НЕ рисовать (negative). Для взрослых сцен это весь список. */
  imageNegative: string;
  /** Размер картинки сцены, пиксели */
  imageWidth: number;
  imageHeight: number;
  /** Размер портрета при создании героя */
  portraitWidth: number;
  portraitHeight: number;
  /** Рисовать картинки вообще */
  imagesOn: boolean;

  // ── Лимиты: на сколько ИИ может сдвинуть стат (0..100) за один ответ ──
  statLimitScene: number;   // за пропущенное время
  statLimitPreset: number;  // выбор кнопкой
  statLimitCustom: number;  // своё действие

  // ── Длина ответов ИИ (в токенах; больше = длиннее текст, дольше ждать) ──
  tokensScene: number;      // новая сцена
  tokensOutcome: number;    // что вышло из выбора
  tokensGm: number;         // гейм-мастер
  tokensBookkeeper: number; // бухгалтер (панель «Сейчас»)
  tokensSummary: number;    // сжатие памяти
  tokensEpitaph: number;    // эпитафия

  // ── Поведение игры ──
  /** Бухгалтер: после хода ИИ заново пишет «Сейчас» и имущество */
  bookkeeperOn: boolean;
  /** Готовить следующую сцену заранее, пока читаешь итог */
  prefetchOn: boolean;
  /** Шанс (0..1), что сцена будет построена вокруг готового события из списка */
  eventChance: number;
  /** Сколько последних сцен ИИ помнит дословно */
  recentScenes: number;
  /** Максимум открытых «нитей жизни» */
  maxThreads: number;
  /** Максимум фото в альбоме */
  albumMax: number;

  // ── Кнопки ──
  /** Кнопки промотки времени, через запятую */
  skips: string;
  /** Варианты, если ИИ не дал своих, через запятую */
  fallbackChoices: string;
  /** Меню «Действия»: строка = «Раздел: идея; идея; идея» */
  actions: string;
}

export const DEFAULTS: Settings = {
  narratorStyle: [
    'Ты ведёшь целую жизнь героя в симуляторе жизни. Пиши по-русски, от второго лица, живо, конкретно, без морализаторства.',
    'Опирайся на факты о герое и его людях. Не путай имена, не оживляй умерших.',
    'Мир живой и честный. Игрок может пытаться сделать что угодно, даже то, чего никто не ждал. Не отказывай «по правилам игры»: решай по логике мира, силам и прошлому героя.',
    'Невероятное (бессмертие, магия, власть над миром) возможно, если герой к этому шёл; тогда мир меняется по-настоящему. Без подготовки — честная неудача.',
    'Масштаб честный, без усреднения: маленькое дело — маленький итог, огромное — огромный. Если герой построил империю, у него миллиарды; если стал богом — он бог. Не урезай успех и провал до «середины».',
    'Если в «Правилах мира» что-то сказано — это закон, важнее всего остального. Не спорь с ним и не объясняй его «ошибкой».',
    'Герой не умирает сам по себе от возраста или цифр — смерть пишешь только ты, когда она правда случилась по сюжету.',
  ].join('\n'),

  imageStyle: '2D anime screencap, anime key visual, cel shading, clean bold lineart, vibrant flat colors, expressive anime eyes, shonen anime aesthetic, hand-drawn anime background',
  imageNegative: 'text, letters, words, caption, watermark, signature, speech bubble, logo, extra fingers, deformed hands, blurry, photorealistic, realistic, photo, photograph, 3d render, cgi, hyperrealistic, semi-realistic, western cartoon',
  imageWidth: 768,
  imageHeight: 512,
  portraitWidth: 512,
  portraitHeight: 768,
  imagesOn: true,

  statLimitScene: 30,
  statLimitPreset: 40,
  statLimitCustom: 50,

  tokensScene: 700,
  tokensOutcome: 550,
  tokensGm: 500,
  tokensBookkeeper: 500,
  tokensSummary: 500,
  tokensEpitaph: 350,

  bookkeeperOn: true,
  prefetchOn: true,
  eventChance: 0.35,
  recentScenes: 5,
  maxThreads: 12,
  albumMax: 50,

  skips: 'неделя, месяц, полгода, год, 5 лет',
  fallbackChoices: 'Жить как живётся, Рискнуть, Отступить',
  actions: [
    'Работа и учёба: Пойти учиться; Устроиться на работу; Попросить повышение; Уволиться; Открыть свой бизнес; Освоить новый навык',
    'Отношения: Найти новых друзей; Пойти на свидание; Помириться с кем-то; Завести семью; Порвать отношения; Побыть одному',
    'Деньги: Вложить деньги; Купить недвижимость; Купить что-то очень дорогое; Сыграть в казино; Пожертвовать на благотворительность; Взять кредит',
    'Здоровье и тело: Пойти в спортзал; Сходить к врачу; Сесть на диету; Сделать пластическую операцию; Сделать тату; Отдохнуть как следует',
    'Риск и криминал: Украсть; Обмануть кого-то; Начать драку; Связаться с мафией; Сбежать от закона',
    'Путешествия: Поехать в отпуск; Переехать в другой город; Переехать в другую страну; Отправиться в экспедицию',
    'Безумное: Пойти в политику; Захватить власть; Основать культ; Искать бессмертие; Изучать запретное знание',
  ].join('\n'),
};

/** Подписи для экрана «Настройки»: [ключ, название, подсказка] по разделам */
export const SETTINGS_UI: { title: string; items: [keyof Settings, string, string?][] }[] = [
  { title: 'Рассказчик', items: [
    ['narratorStyle', 'Инструкция ИИ', 'Как писать, какой тон, сколько свободы. Одна строка — одно правило.'],
  ] },
  { title: 'Картинки', items: [
    ['imagesOn', 'Рисовать картинки'],
    ['imageStyle', 'Стиль рисовки', 'Английские теги. Добавляются к каждой картинке.'],
    ['imageNegative', 'Чего не рисовать', 'Английские теги через запятую.'],
    ['imageWidth', 'Ширина сцены'], ['imageHeight', 'Высота сцены'],
    ['portraitWidth', 'Ширина портрета'], ['portraitHeight', 'Высота портрета'],
  ] },
  { title: 'Лимиты статов за ход (0–100)', items: [
    ['statLimitScene', 'Пропуск времени'], ['statLimitPreset', 'Выбор кнопкой'], ['statLimitCustom', 'Своё действие'],
  ] },
  { title: 'Длина ответов ИИ (токены)', items: [
    ['tokensScene', 'Сцена'], ['tokensOutcome', 'Итог выбора'], ['tokensGm', 'Гейм-мастер'],
    ['tokensBookkeeper', 'Бухгалтер'], ['tokensSummary', 'Сжатие памяти'], ['tokensEpitaph', 'Эпитафия'],
  ] },
  { title: 'Поведение', items: [
    ['bookkeeperOn', 'Бухгалтер после хода', 'Обновляет панель «Сейчас» и имущество. Выключи — будет быстрее.'],
    ['prefetchOn', 'Готовить сцену заранее'],
    ['eventChance', 'Шанс готового события', 'От 0 до 1. 0 — ИИ всё придумывает сам.'],
    ['recentScenes', 'Сцен в памяти дословно'],
    ['maxThreads', 'Максимум нитей жизни'],
    ['albumMax', 'Фото в альбоме'],
  ] },
  { title: 'Кнопки', items: [
    ['skips', 'Промотка времени', 'Через запятую.'],
    ['fallbackChoices', 'Запасные варианты', 'Через запятую. Если ИИ не дал своих.'],
    ['actions', 'Меню «Действия»', 'Строка: «Раздел: идея; идея; идея».'],
  ] },
];

const KEY = 'lifesim:settings';
let cache: Settings | null = null;

/** Текущие настройки: стандартные + то, что игрок поменял */
export function cfg(): Settings {
  if (cache) return cache;
  let saved: Partial<Settings> = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) ?? '{}'); } catch { /* пусто */ }
  const out = { ...DEFAULTS };
  for (const k of Object.keys(DEFAULTS) as (keyof Settings)[]) {
    if (typeof saved[k] === typeof DEFAULTS[k]) (out as Record<string, unknown>)[k] = saved[k];
  }
  return (cache = out);
}

/** Сохранить только то, что отличается от стандартного */
export function saveSettings(s: Settings) {
  const diff: Partial<Settings> = {};
  for (const k of Object.keys(DEFAULTS) as (keyof Settings)[]) if (s[k] !== DEFAULTS[k]) (diff as Record<string, unknown>)[k] = s[k];
  try { localStorage.setItem(KEY, JSON.stringify(diff)); } catch { /* нет места */ }
  cache = null;
}

export function resetSettings() {
  try { localStorage.removeItem(KEY); } catch { /* ignore */ }
  cache = null;
}

// ── помощники ──
export const list = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean);
export function actionsMap(s: string): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  for (const line of s.split('\n')) {
    const i = line.indexOf(':');
    if (i < 1) continue;
    const items = line.slice(i + 1).split(';').map((x) => x.trim()).filter(Boolean);
    if (items.length) out[line.slice(0, i).trim()] = items;
  }
  return out;
}
