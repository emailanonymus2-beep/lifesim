# Архитектура
```
menu ─► playTurn: ageUp ─► pickEvent ─► ensureNpc ─► writeScene (ИИ) ─► scene сохраняется
                                                     └► картинка (параллельно)
выбор/своё действие ─► applyEffects(choice) ─► writeOutcome (ИИ + блок)
   ─► applyAiBlock (проверка, лимиты) ─► addFact(choice.memory) ─► pushRecent ─► save
   └► раз в ~10 лет: summarizeLife (ИИ) ─► applySummary
```
- `src/engine/types.ts` — данные. `engine.ts` — правила. `memory.ts` — память и проверка блока ИИ.
- `aiBlock.ts` — разбор служебного блока. `narrate.ts` — все промпты. `save.ts` — сохранения.
- `TextProvider` / `ImageProvider` (`src/ai/types.ts`) — единственный контракт с ИИ.
- Если ИИ упал — базовый текст события, игра не ломается.

## Известные ограничения
- Нет пола героя: шаблоны памяти в мужском роде. Решится в шаге «создание героя».
- Событий всего 2.
