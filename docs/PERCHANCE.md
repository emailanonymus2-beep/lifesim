# Perchance: что известно (на ноябрь 2026)
- **Официального API нет.** Плагины (`ai-text-plugin`, `text-to-image-plugin`) работают внутри браузера, на страницах perchance.org.
- Сторонние «API» — платные обёртки (Apify) или автоматизация браузера. Хрупко, может нарушать правила сайта.
- Лимиты и цензура зависят от Perchance и могут поменяться.

## Три пути
1. **~~Мост через iframe~~ — НЕ РАБОТАЕТ (проверено 13.11.2026).** Свой генератор на perchance.org: импортирует оба плагина, слушает `postMessage`. Наше приложение вставляет его в скрытый iframe. Код-заглушка: `src/ai/perchanceBridge.ts`. НЕ проверено, нужен тест (CORS/iframe-ограничения).
2. **Игра целиком на Perchance.** Всё пишется как генератор на perchance.org. Плагины работают нативно, но кода меньше свободы.
3. **Запасной план: свои модели.** Текст — Ollama / LM Studio / OpenRouter. Картинки — Automatic1111 (на Mac уже есть `stable-diffusion-webui` и `.diffusionbee`). Полностью под контролем, без чужой цензуры.

Провайдеры взаимозаменяемы, так что можно начать с п.3 и добавить Perchance потом.

## Учебники
- https://perchance.org/learn-perchance-plugins-text-to-image
- https://perchance.org/text-to-image-plugin
- https://perchance.org/ai-text-plugin

## Результат теста моста (13.11.2026)
- Страницы `perchance.org/<имя>` отдают `x-frame-options: sameorigin`: чужой сайт их не встроит.
- Сам код генератора грузится на поддомене `<hash>.perchance.org` и его можно встроить, но плагин ИИ внутри открывает бэкенд (`text-generation.perchance.org`) с `frame-ancestors 'self' https://*.perchance.org https://perchance.org`. Если выше по цепочке есть не-Perchance сайт (наш localhost), бэкенд блокируется.
- Вывод: плагины Perchance работают только когда ВСЯ цепочка страниц это perchance.org. Из нашего приложения их не вызвать. Это сделано намеренно, обходить не будем.
- Всплывающее окно тоже не помогает: код генератора сидит во вложенном iframe и не достаёт до `window.opener`.

## Что осталось
- Путь 2: игра целиком как генератор на perchance.org (плагины нативно).
- Путь 3: свои модели (Ollama/LM Studio/OpenRouter + A1111).

## ВЫБРАНО: relay + userscript (13.11.2026)
Игра -> `relay/server.mjs` (localhost:8787) -> userscript (Tampermonkey) -> страница `perchance/` на perchance.org -> плагины ИИ.
- Проверено: `root.ai` и `root.t2i` на странице Perchance есть и вызываются как функции. Сервер relay проверен имитацией userscript.
- ПРОВЕРЕНО пользователем 13.11.2026: полный круг (relay + Tampermonkey + страница hzfvdkepx5) отдаёт и текст, и картинку через http://127.0.0.1:8787/test.
- Страница-почтальон: https://perchance.org/hzfvdkepx5 (пароль редактирования хранит пользователь, не писать в проект).
- Запуск: start-relay.command (нужен Node.js), потом открыть вкладку Perchance.
- Perchance показывает проверку «я не бот» (verification). Её проходит человек. Не обходить.
- Страница Perchance не может ходить на localhost сама (заголовок permissions-policy), поэтому нужен userscript.
- Вкладка Perchance должна быть открыта, пока играешь.
