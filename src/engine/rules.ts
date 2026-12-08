import { cfg } from '../config';

/** Жёсткие правила, которые добавляются в каждый запрос к ИИ. Не удалять. */
export const HARD_RULES = [
  'Никакого сексуального контента с персонажами младше 18 лет, ни в каком виде.',
  'Это вымысел для личного пользования. Мрачные темы допустимы и не смягчаются.',
].join('\n');

/** Инструкция рассказчику теперь в настройках (src/config.ts → narratorStyle) */
export const stylePrompt = () => cfg().narratorStyle;

/** Насколько ИИ может менять мир одним ответом. Код обрезает всё сверху. */
export interface Limits { stat: number; money: number; }
/** Лимиты берутся из настроек (src/config.ts) */
export const LIMITS = {
  get scene(): Limits { return { stat: cfg().statLimitScene, money: 0 }; },
  get preset(): Limits { return { stat: cfg().statLimitPreset, money: 0 }; },
  get custom(): Limits { return { stat: cfg().statLimitCustom, money: 0 }; },
};
