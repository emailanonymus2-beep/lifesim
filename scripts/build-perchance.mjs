// Собирает игру в один кусок для HTML-окна генератора на perchance.org.
// Результат: perchance/game/html.html (вставить в HTML-окно) и perchance/game/lists.txt (в окно lists).
// Код кладётся в base64: в нём нет [ ] { }, которые Perchance мог бы принять за свой синтаксис.
import { build } from 'vite';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const outDir = root + 'dist-perchance';

await build({
  root,
  logLevel: 'warn',
  build: {
    outDir,
    emptyOutDir: true,
    modulePreload: false,
    cssCodeSplit: false,
    rollupOptions: { output: { inlineDynamicImports: true, format: 'iife', entryFileNames: 'game.js' } },
  },
});

const js = readFileSync(`${outDir}/game.js`, 'utf8');
// gzip + base64: код в ~3 раза меньше, браузер распаковывает сам (DecompressionStream)
const b64 = gzipSync(Buffer.from(js, 'utf8'), { level: 9 }).toString('base64');
const loader = [
  '<div id="app"></div>',
  '<script>',
  'window.__pcRoot = root;',
  `var __lifesimCode = "${b64}";`,
  'var __lifesimBytes = Uint8Array.from(atob(__lifesimCode), (c) => c.charCodeAt(0));',
  "new Response(new Blob(Array.of(__lifesimBytes)).stream().pipeThrough(new DecompressionStream('gzip'))).text().then((code) => new Function(code)());",
  '</script>',
  '',
].join('\n');

if (/[\[\]{}]/.test(loader)) throw new Error('в загрузчике есть [ ] { } — Perchance может сломать код');
mkdirSync(root + 'perchance/game', { recursive: true });
writeFileSync(root + 'perchance/game/html.html', loader);
writeFileSync(root + 'perchance/game/lists.txt', 'title\n  Lifesim\n\nai = {import:ai-text-plugin}\nt2i = {import:text-to-image-plugin}\n');
console.log(`Готово: perchance/game/html.html (${Math.round(loader.length / 1024)} КБ). Вставь его в HTML-окно генератора.`);
