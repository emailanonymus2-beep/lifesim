import type { GameEvent } from '../engine/types';

// memory: {м.р.|ж.р.} выбирается по полу героя, {npc} — имя человека
export const events: GameEvent[] = [
  {
    id: 'child_first_friend', age: [4, 8], intensity: 1, tags: ['детство', 'дружба'], once: true,
    npc: { relation: 'друг из песочницы', ageDiff: [-1, 1] },
    base: 'В песочнице к тебе подошёл ребёнок по имени {npc} и предложил играть вместе.',
    aiHint: 'Тёплая сцена, детали двора и погоды.',
    choices: [
      { id: 'yes', label: 'Согласиться', memory: '{Подружился|Подружилась} в песочнице. Друг детства — {npc}',
        effects: { stats: { happiness: 5 }, setFlags: { hasFriend: true } } },
      { id: 'no', label: 'Отвернуться', memory: '{Отказался|Отказалась} дружить, когда {npc} позвал играть',
        effects: { stats: { happiness: -3 } } },
    ],
  },
  {
    id: 'teen_bad_crowd', age: [14, 17], intensity: 3, tags: ['подростки', 'риск'],
    npc: { relation: 'старший парень со двора', ageDiff: [2, 4], gender: 'm' },
    base: '{npc} и другие старшие ребята зовут тебя ночью на заброшку. Говорят, там будет «интересно».',
    aiHint: 'Напряжение, риск. Учитывай черты героя и его прошлое.',
    choices: [
      { id: 'go', label: 'Пойти', memory: '{Полез|Полезла} ночью на заброшку со старшими. Заводила — {npc}',
        effects: { stats: { karma: -5, happiness: 3 }, setFlags: { badCrowd: true } } },
      { id: 'stay', label: 'Остаться дома', memory: '{Отказался|Отказалась} идти на заброшку, куда звал {npc}',
        effects: { stats: { karma: 2 } } },
    ],
  },
];
