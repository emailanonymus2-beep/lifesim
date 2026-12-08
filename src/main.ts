import { getImageProvider, getTextProvider } from './ai';
import { YEAR, ageText, currentYear, eventVars, fill, parseDuration, passTime, personAge, pickEvent } from './engine/engine';
import { BUILD, EYES, HAIR, PARENTS, STYLE, TRAITS, WEALTH, createHero, describeSetup, lookText, randomLook, randomName, randomSetup, traitLabel, type HeroSetup } from './engine/hero';
import { buildImageRequest, buildPortraitRequest } from './engine/imagePrompt';
import { addFact, applyAiBlock, applyRefresh, applySummary, needsSummary, pushRecent } from './engine/memory';
import { refreshState, summarizeLife, translateLook, writeEpitaph, writeGm, writeImagePrompt, writeNext, writeOutcome } from './engine/narrate';
import { emptyBlock } from './engine/aiBlock';
import { addPhoto, loadAlbum } from './engine/album';
import { LIMITS } from './engine/rules';
import { DEFAULTS, SETTINGS_UI, actionsMap, cfg, list as cfgList, resetSettings, saveSettings, type Settings } from './config';
import { deleteHero, exportHero, importHero, lastHeroId, listHeroes, loadHero, normalize, saveHero } from './engine/save';
import { STAT_KEYS, STAT_LABELS, type Character, type GameEvent } from './engine/types';
import { COUNTRIES, CULTURES, countryByName } from './engine/world';
import { events } from './events';
import { CSS, FONT_URL } from './style';

// ---------- запуск ----------
const font = document.createElement('link');
font.rel = 'stylesheet'; font.href = FONT_URL;
document.head.appendChild(font);
const style = document.createElement('style');
style.textContent = CSS;
document.head.appendChild(style);

const text = getTextProvider();
const image = getImageProvider();
const debug = new URLSearchParams(location.search).has('debug');
const app = document.getElementById('app')!;
let hero: Character | null = null;

// ---------- помощники ----------
const esc = (s: string) => s.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]!);
const paras = (s: string) => s.split(/\n+/).map((p) => p.trim()).filter(Boolean).map((p) => `<p>${esc(p)}</p>`).join('');
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const debugBox = (title: string, raw?: string) => (debug ? `<details class="muted"><summary>${title}</summary><pre style="white-space:pre-wrap">${esc(raw || '(пусто)')}</pre></details>` : '');
const years = (n: number) => { const a = n % 10, b = n % 100; return a === 1 && b !== 11 ? 'год' : a >= 2 && a <= 4 && (b < 12 || b > 14) ? 'года' : 'лет'; };
const money = (n: number) => {
  const a = Math.abs(n), sign = n < 0 ? '−' : '';
  const short = a >= 1e12 ? `${+(a / 1e12).toFixed(2)} трлн` : a >= 1e9 ? `${+(a / 1e9).toFixed(2)} млрд` : a >= 1e7 ? `${+(a / 1e6).toFixed(1)} млн` : a.toLocaleString('ru-RU');
  return `${sign}$${short}`;
};
const barColor = (v: number) => (v >= 66 ? 'var(--good)' : v >= 33 ? 'var(--mid)' : 'var(--bad)');
const city = (c: Character) => c.city || c.country;
const relWord = (r: number) => (r >= 70 ? 'тёплые' : r >= 40 ? 'ровные' : r >= 20 ? 'натянутые' : 'вражда');
const firstName = (c: Character) => c.name.split(' ')[0];
const SVG = {
  back: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>',
  close: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  dice: '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8.5" cy="8.5" r="1.2"/><circle cx="15.5" cy="15.5" r="1.2"/><circle cx="15.5" cy="8.5" r="1.2"/><circle cx="8.5" cy="15.5" r="1.2"/></svg>',
  pic: '<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 15l5-5 4 4 3-3 6 6"/><circle cx="16" cy="9" r="1.5"/></svg>',
  person: '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
  mark: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8a8a96" stroke-width="1.8" aria-hidden="true" style="flex:none;margin-top:2px"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',
};
const LOADING = '<div class="loading"><span class="dots"><i></i><i></i><i></i></span><span id="loadtxt">…</span></div>';

/** номер версии героя: растёт при каждом сохранении (по нему видно, что заготовка устарела) */
let version = 0;
function persist(c: Character) { hero = c; version++; saveHero(c); }

// горячие клавиши: 1–9 выбор, Enter/пробел дальше, Esc закрыть, / своё действие
let hotkeys: ((e: KeyboardEvent) => boolean) | null = null;
document.addEventListener('keydown', (e) => {
  const ov = document.querySelector('.overlay');
  if (e.key === 'Escape' && ov) { ov.remove(); return; }
  const t = e.target as HTMLElement;
  if (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || ov) return;
  if (e.key === '/' && $('own')) { e.preventDefault(); $('own').focus(); return; }
  if (hotkeys?.(e)) e.preventDefault();
});

// ---------- шапка ----------
function header(c: Character, before?: Character, ageBadge = false) {
  const stats = STAT_KEYS.map((k) => {
    const d = before ? c.stats[k] - before.stats[k] : 0;
    const cls = d > 0 ? 'up' : d < 0 ? 'down' : '';
    return `<div class="stat"><span>${STAT_LABELS[k]} <b class="${cls}">${c.stats[k]}${d > 0 ? ' ↑' : d < 0 ? ' ↓' : ''}</b></span><div class="bar"><i style="width:${c.stats[k]}%;background:${barColor(c.stats[k])}"></i></div></div>`;
  }).join('');
  return `<header class="hdr" id="hdr"><div class="wrap">
    <div class="who"><b>${esc(c.name)}</b><span class="${ageBadge ? 'age-badge' : ''}">${ageText(c.days)} · ${currentYear(c)}</span></div>
    <div class="stats">${stats}<div class="stat"><span>деньги</span><span class="money">${money(c.money)}</span></div></div>
    <div class="hdr-btns"><button class="btn sm" id="gmBtn" title="Гейм-мастер: правь мир напрямую">ГМ</button><button class="btn sm" id="lifeBtn">Жизнь</button><button class="btn sm" id="setBtn2" title="Настройки">⚙</button><button class="btn sm" id="menuBtn">Меню</button></div>
  </div></header>`;
}
function bindHeader() {
  $('menuBtn')?.addEventListener('click', showMenu);
  $('lifeBtn')?.addEventListener('click', () => showLife());
  $('gmBtn')?.addEventListener('click', () => showGm());
  $('setBtn2')?.addEventListener('click', () => showSettings());
}
function refreshHeader(c: Character, before?: Character) { $('hdr').outerHTML = header(c, before); bindHeader(); }

// ---------- меню ----------
function showMenu() {
  hotkeys = null;
  document.querySelector('.overlay')?.remove();
  window.scrollTo({ top: 0 });
  const list = listHeroes();
  const last = list.find((h) => h.id === lastHeroId()) ?? list[0];

  const lastCard = last ? (() => {
    const blurb = last.dead ? (String(last.flags.epitaph ?? '') || `Жизнь окончена в ${last.age} ${years(last.age)}.`)
      : last.memory.recent.at(-1)?.outcome || last.memory.summary || 'Жизнь только началась.';
    const bars = STAT_KEYS.map((k) => `<div class="stat"><span>${STAT_LABELS[k]} · ${last.stats[k]}</span><div class="bar"><i style="width:${last.stats[k]}%;background:${barColor(last.stats[k])}"></i></div></div>`).join('');
    return `<section class="last fade">
      <p class="muted" style="margin:0;font-size:13px">Последняя жизнь</p>
      <div style="display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:8px"><h2>${esc(last.name)}</h2><span class="muted" style="font-size:18px">${last.dead ? `умер${last.gender === 'f' ? 'ла' : ''} в ${last.age}` : `${last.age} ${years(last.age)}`} · ${esc(city(last))}</span></div>
      <p style="margin:0;font-size:17px;line-height:1.6;color:var(--dim);max-width:640px">${esc(blurb.length > 260 ? blurb.slice(0, 260) + '…' : blurb)}</p>
      <div class="stats">${bars}<div class="stat"><span>деньги</span><span class="money" style="font-size:18px">${money(last.money)}</span></div></div>
      <button class="btn go" id="cont" style="align-self:flex-start;padding:14px 28px;font-size:16px">${last.dead ? 'Посмотреть итог' : 'Продолжить жизнь →'}</button>
    </section>`;
  })() : `<section class="empty fade" style="flex:999 1 560px"><h2 style="margin:0;font-size:28px">Пока ни одной жизни</h2><p class="muted" style="margin:0">Создай героя и проживи его жизнь — от первого шага до последнего.</p><button class="btn primary big" id="newBig">Начать первую жизнь</button></section>`;

  const lives = list.map((h) => `<div class="life">
    <div class="l"><div style="${h.dead ? 'color:var(--muted)' : ''}">${esc(h.name)}</div><div>${h.dead ? `умер${h.gender === 'f' ? 'ла' : ''} в ${h.age}` : `${h.age} ${years(h.age)} · ${esc(city(h))}`}</div></div>
    <div class="acts"><button class="btn sm" data-load="${h.id}">Играть</button><button class="btn sm ghost" data-export="${h.id}" title="Сохранить в файл">В файл</button><button class="btn sm ghost" data-del="${h.id}" title="Удалить">Удалить</button></div>
  </div>`).join('');

  app.innerHTML = `<div class="wrap menu">
    <div class="menu-top"><div><p class="caps" style="font-size:13px;letter-spacing:.14em">симулятор жизни</p><h1>Lifesim</h1></div>
      <div style="display:flex;gap:12px"><button class="btn" id="setBtn">Настройки</button><button class="btn" id="impBtn">Загрузить из файла</button><button class="btn primary" id="newBtn">Новая жизнь</button></div></div>
    <div class="menu-row">${lastCard}
      ${list.length ? `<section class="lives"><h3 class="caps" style="margin-bottom:6px">Мои жизни</h3>${lives}</section>` : ''}</div>
    <input type="file" id="imp" accept=".json,application/json" hidden>
  </div>`;

  if (last) $('cont').onclick = () => start(last);
  $('newBtn').onclick = () => showCreate();
  $('setBtn').onclick = () => showSettings();
  $('newBig')?.addEventListener('click', () => showCreate());
  $('impBtn').onclick = () => $('imp').click();
  $<HTMLInputElement>('imp').onchange = async (e) => {
    const f = (e.target as HTMLInputElement).files?.[0];
    if (!f) return;
    try { start(await importHero(f)); } catch (err) { alert(String((err as Error).message ?? err)); }
  };
  app.querySelectorAll<HTMLButtonElement>('[data-load]').forEach((b) => (b.onclick = () => { const c = loadHero(b.dataset.load!); if (c) start(c); }));
  app.querySelectorAll<HTMLButtonElement>('[data-export]').forEach((b) => (b.onclick = () => { const c = loadHero(b.dataset.export!); if (c) exportHero(c); }));
  app.querySelectorAll<HTMLButtonElement>('[data-del]').forEach((b) => (b.onclick = () => {
    if (confirm('Удалить эту жизнь насовсем?')) { deleteHero(b.dataset.del!); showMenu(); }
  }));
  hotkeys = (e) => (e.key === 'Enter' && last ? (start(last), true) : false);
}

// ---------- создание героя ----------
const OTHER = '__other';
const opts = (list: string[], cur: string) => list.map((v) => `<option ${v === cur ? 'selected' : ''}>${esc(v)}</option>`).join('');

/** Уменьшить картинку до маленького jpeg, чтобы хранить в сохранении */
function shrink(src: string, w = 240, h = 360): Promise<string | undefined> {
  return new Promise((ok) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const cv = document.createElement('canvas');
        cv.width = w; cv.height = h;
        cv.getContext('2d')!.drawImage(img, 0, 0, w, h);
        ok(cv.toDataURL('image/jpeg', 0.82));
      } catch { ok(src.length < 150_000 ? src : undefined); }
    };
    img.onerror = () => ok(src.length < 150_000 ? src : undefined);
    img.src = src;
  });
}

function showCreate(setup: HeroSetup = { ...randomSetup(), name: '', traits: [] }) {
  hotkeys = null;
  window.scrollTo({ top: 0 });
  const s = setup;
  let drawing = false;
  let portraitErr = '';
  let customCountry = !countryByName(s.country);
  let customCity = !countryByName(s.country)?.cities.includes(s.city);

  /** считать всё, что игрок ввёл, в s */
  const sync = () => {
    const v = (id: string) => $<HTMLInputElement>(id)?.value;
    if (v('hname') !== undefined) s.name = v('hname')!;
    if (customCountry && v('hcountryx') !== undefined) s.country = v('hcountryx')!;
    if (customCity && v('hcityx') !== undefined) s.city = v('hcityx')!;
    const y = Number(v('hyear'));
    if (Number.isFinite(y) && y > -5000 && y < 5000) s.birthYear = Math.round(y);
    const ex = v('hextra');
    if (ex !== undefined && ex !== s.look.extra) { s.look = { ...s.look, extra: ex, extraEn: '' }; }
    if (v('hbio') !== undefined) s.bio = $<HTMLTextAreaElement>('hbio').value;
  };
  const sel = (id: string, label: string, map: Record<string, string>, cur: string) =>
    `<div class="field"><label for="${id}">${label}</label><select id="${id}">${opts(Object.keys(map), cur)}</select></div>`;

  const render = () => {
    const ct = countryByName(s.country);
    app.innerHTML = `<div class="wrap create">
      <div class="create-top"><button class="btn icon" id="back" aria-label="Назад">${SVG.back}</button><h1>Новый герой</h1></div>
      <div style="display:flex;flex-wrap:wrap;gap:32px;align-items:flex-start">
        <div class="form">
          <div class="field"><label for="hname">Имя</label><div class="row"><input id="hname" maxlength="60" placeholder="Имя и фамилия" value="${esc(s.name)}"><button class="btn icon" id="dname" aria-label="Случайное имя" title="Имя по культуре">${SVG.dice}</button></div></div>
          <div class="field"><span class="lbl">Пол</span><div class="seg">
            <button data-g="m" class="${s.gender === 'm' ? 'on' : ''}">Мужской</button><button data-g="f" class="${s.gender === 'f' ? 'on' : ''}">Женский</button></div></div>

          <div class="field"><label for="hcountry">Страна</label>
            <select id="hcountry">${opts(COUNTRIES.map((c) => c.name), customCountry ? '' : s.country)}<option value="${OTHER}" ${customCountry ? 'selected' : ''}>Другая…</option></select>
            ${customCountry ? `<input id="hcountryx" maxlength="60" placeholder="Любая страна, даже выдуманная" value="${esc(s.country)}">` : ''}</div>
          <div class="field"><label for="hcity">Город</label>
            ${ct && !customCountry ? `<select id="hcity">${opts(ct.cities, customCity ? '' : s.city)}<option value="${OTHER}" ${customCity ? 'selected' : ''}>Другой…</option></select>` : ''}
            ${customCity || customCountry || !ct ? `<input id="hcityx" maxlength="60" placeholder="Город или место" value="${esc(s.city)}">` : ''}</div>
          <div class="field"><label for="hculture">Культура имён <span class="faint">для имён людей</span></label><select id="hculture">${CULTURES.map((c) => `<option value="${c.id}" ${c.id === s.culture ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}</select></div>
          <div class="field"><label for="hyear">Год рождения</label><input id="hyear" type="number" min="-4999" max="4999" value="${s.birthYear}"></div>

          <div class="field wide"><span class="lbl"><span>Внешность <span class="faint">видна на всех картинках</span></span><button class="btn ghost sm" id="dlook" style="padding:0;color:var(--accent)">случайная</button></span>
            <div class="looks">${sel('lhair', 'Волосы', HAIR, s.look.hair)}${sel('lstyle', 'Причёска', STYLE, s.look.style)}${sel('leyes', 'Глаза', EYES, s.look.eyes)}${sel('lbuild', 'Телосложение', BUILD, s.look.build)}</div>
            <input id="hextra" maxlength="200" placeholder="Особые приметы: веснушки, шрам над бровью, очки…" value="${esc(s.look.extra)}"></div>

          <div class="field wide"><span class="lbl">Семья</span>
            <div class="opts">${Object.entries(WEALTH).map(([id, w]) => `<button class="opt ${s.wealth === id ? 'on' : ''}" data-w="${id}"><b>${w.label}</b><small>${w.hint}</small></button>`).join('')}</div>
            <div class="opts four">${Object.entries(PARENTS).map(([id, p]) => `<button class="opt ${s.parents === id ? 'on' : ''}" data-p="${id}">${p.label}</button>`).join('')}</div></div>
          <div class="field wide"><span class="lbl"><span>Характер</span><span>${s.traits.length} из 3</span></span>
            <div class="chips">${Object.keys(TRAITS).map((t) => `<button class="chip ${s.traits.includes(t) ? 'on' : ''}" data-t="${t}">${traitLabel(t, s.gender)}</button>`).join('')}</div></div>
          <div class="field wide"><label for="hbio">О герое <span class="faint">необязательно · ИИ примет это как правду мира</span></label>
            <textarea id="hbio" rows="4" maxlength="1500" placeholder="Например: с детства слышит чужие мысли. Или: мир, где магия запрещена законом. Или просто: мечтает стать пилотом.">${esc(s.bio)}</textarea></div>
        </div>
        <aside class="hero-card">
          <div class="portrait ${drawing ? 'shim' : ''}" id="portrait">${s.look.portrait && !drawing ? `<img src="${s.look.portrait}" alt="Портрет героя">` : `${SVG.person}<span>${drawing ? 'рисую…' : portraitErr || esc(lookText(s.look))}</span>`}</div>
          <button class="btn" id="drawP" ${drawing ? 'disabled' : ''}>${s.look.portrait ? 'Перерисовать внешность' : 'Нарисовать внешность'}</button>
          <div><div style="font-size:22px;font-weight:700">${esc(s.name || 'Безымянный герой')}</div><div style="margin-top:4px;font-size:14px;line-height:1.5;color:var(--dim)">${esc(describeSetup(s))}</div></div>
          <button class="btn" id="rnd">Случайный герой</button>
          <button class="btn primary big" id="born">Родиться</button>
        </aside>
      </div></div>`;

    const re = () => { sync(); render(); };
    $('back').onclick = showMenu;
    $('dname').onclick = () => { sync(); s.name = randomName(s); render(); };
    $('dlook').onclick = () => { sync(); s.look = { ...randomLook(s.culture, s.gender), extra: s.look.extra, extraEn: s.look.extraEn }; render(); };
    $<HTMLInputElement>('hname').oninput = (e) => { s.name = (e.target as HTMLInputElement).value; };
    $<HTMLSelectElement>('hcountry').onchange = (e) => {
      sync();
      const v = (e.target as HTMLSelectElement).value;
      if (v === OTHER) { customCountry = true; customCity = true; s.country = ''; s.city = ''; }
      else {
        const c = countryByName(v)!;
        customCountry = false; customCity = false;
        s.country = v; s.city = c.cities[Math.floor(Math.random() * c.cities.length)]; s.culture = c.culture;
      }
      render();
    };
    $<HTMLSelectElement>('hcity')?.addEventListener('change', (e) => {
      sync();
      const v = (e.target as HTMLSelectElement).value;
      if (v === OTHER) { customCity = true; s.city = ''; } else { customCity = false; s.city = v; }
      render();
    });
    $<HTMLSelectElement>('hculture').onchange = (e) => { sync(); s.culture = (e.target as HTMLSelectElement).value; render(); };
    for (const [id, key] of [['lhair', 'hair'], ['lstyle', 'style'], ['leyes', 'eyes'], ['lbuild', 'build']] as const) {
      $<HTMLSelectElement>(id).onchange = (e) => { sync(); s.look = { ...s.look, [key]: (e.target as HTMLSelectElement).value }; render(); };
    }
    $<HTMLInputElement>('hextra').onchange = re;
    $<HTMLInputElement>('hyear').onchange = re;
    app.querySelectorAll<HTMLButtonElement>('[data-g]').forEach((b) => (b.onclick = () => { sync(); s.gender = b.dataset.g as HeroSetup['gender']; render(); }));
    app.querySelectorAll<HTMLButtonElement>('[data-w]').forEach((b) => (b.onclick = () => { sync(); s.wealth = b.dataset.w as HeroSetup['wealth']; render(); }));
    app.querySelectorAll<HTMLButtonElement>('[data-p]').forEach((b) => (b.onclick = () => { sync(); s.parents = b.dataset.p as HeroSetup['parents']; render(); }));
    app.querySelectorAll<HTMLButtonElement>('[data-t]').forEach((b) => (b.onclick = () => {
      sync();
      const t = b.dataset.t!;
      s.traits = s.traits.includes(t) ? s.traits.filter((x) => x !== t) : s.traits.length < 3 ? [...s.traits, t] : s.traits;
      render();
    }));
    $('rnd').onclick = () => {
      const r = randomSetup();
      Object.assign(s, r);
      customCountry = false; customCity = false;
      render();
    };
    $('drawP').onclick = async () => {
      sync();
      drawing = true; portraitErr = ''; render();
      try {
        if (s.look.extra.trim() && !s.look.extraEn) s.look.extraEn = await translateLook(text, s.look.extra);
        const src = await image.generate(buildPortraitRequest(s.look, s.culture, s.gender));
        s.look.portrait = await shrink(src);
        if (!s.look.portrait) portraitErr = 'не вышло сохранить портрет';
      } catch (e) {
        console.warn('portrait failed', e);
        portraitErr = 'портрет не вышел, попробуй ещё';
      }
      drawing = false;
      if (document.body.contains($('portrait'))) render();
    };
    $('born').onclick = async () => {
      sync();
      if (!s.name.trim()) s.name = randomName(s);
      if (!s.country.trim()) s.country = 'Где-то';
      const btn = $<HTMLButtonElement>('born');
      btn.disabled = true; btn.textContent = 'Готовлю…';
      if (s.look.extra.trim() && !s.look.extraEn) { try { s.look.extraEn = await translateLook(text, s.look.extra); } catch { /* не страшно */ } }
      start(createHero(s));
    };
  };
  render();
}

function start(c: Character) { persist(c); void playTurn(); }

// ---------- ход ----------
// кнопки промотки и запасные варианты — в настройках (src/config.ts)
const SKIPS = () => cfgList(cfg().skips);
const FALLBACK_CHOICES = () => cfgList(cfg().fallbackChoices);

function showWaiting(c: Character, label: string) {
  app.innerHTML = header(c, undefined, true) + `<div class="wrap cols"><main class="main">
    <div class="year fade"><p class="caps">${esc(label)}</p><h1>Тебе ${ageText(c.days)}</h1></div>
    <div class="img shim">рисую сцену…</div>
    <div style="display:flex;flex-direction:column;gap:12px"><div class="line shim" style="width:96%"></div><div class="line shim" style="width:88%"></div><div class="line shim" style="width:92%"></div><div class="line shim" style="width:54%"></div></div>
    ${LOADING}</main></div>`;
  bindHeader();
  $('loadtxt').textContent = 'ИИ решает, сколько прошло времени и что случилось · обычно 5–20 секунд';
}

/** Старые герои: перевести приметы на английский один раз */
async function ensureLookEn(c: Character): Promise<Character> {
  if (!c.look.extra.trim() || c.look.extraEn) return c;
  try {
    const en = await translateLook(text, c.look.extra);
    if (en) { const n = { ...c, look: { ...c.look, extraEn: en } }; persist(n); return n; }
  } catch { /* потом */ }
  return c;
}

// ---------- следующий момент (с подготовкой заранее) ----------
interface NextRes { r: Awaited<ReturnType<typeof writeNext>>; seedEv: GameEvent | null; first: boolean; }
/** Следующая сцена, заготовленная, пока игрок читает итог хода */
let pre: { version: number; heroId: string; p: Promise<NextRes> } | null = null;
/** Картинки, которые уже начали рисовать заранее: описание кадра → промис */
const imgCache = new Map<string, Promise<string>>();

async function computeNext(c: Character, skip?: string, rewrite?: string): Promise<NextRes> {
  const first = !rewrite && c.days === 0 && !c.memory.recent.length && !c.flags.scenes;
  const seedEv = !first && !skip && !rewrite && Math.random() < cfg().eventChance ? pickEvent(c, events) : null;
  const seed = seedEv ? fill(seedEv.base, eventVars(c)) + (seedEv.aiHint ? ' ' + seedEv.aiHint : '') : undefined;
  const r = await writeNext(text, c, { first, skip, seed, rewrite });
  return { r, seedEv, first };
}

/** Применить сцену к герою: время, изменения, сама сцена */
function applyNext(c: Character, res: NextRes, skip?: string, rewrite?: string): Character {
  const { r, seedEv, first } = res;
  const days = first || rewrite ? 0 : parseDuration(r.block.passed ?? '') ?? (skip ? parseDuration(skip) : null) ?? 30;
  let n = passTime(c, days);
  n = applyAiBlock(n, r.block, LIMITS.scene, days / YEAR);
  if (seedEv) n = { ...n, flags: { ...n.flags, [`seen:${seedEv.id}`]: true } };
  const gap = first ? 'Рождение' : rewrite ? (c.scene?.gap ?? 'Тот же момент') : `Прошло: ${r.block.passed || ageText(days)}`;
  return { ...n, scene: { text: r.story, choices: n.dead ? [] : r.block.choices.length ? r.block.choices : FALLBACK_CHOICES(), gap, eventId: seedEv?.id, raw: r.block.raw, image: r.block.image, skip } };
}

function startPrefetch(c: Character) {
  if (c.dead || c.scene || !cfg().prefetchOn) return;
  const v = version;
  const p = computeNext(c).then((res) => {
    if (cfg().imagesOn && !res.r.failed && res.r.block.image && !imgCache.has(res.r.block.image)) {
      const st = applyNext(c, res);
      const req = buildImageRequest(res.r.block.image, st);
      const ip = image.generate(req);
      ip.catch(() => imgCache.delete(res.r.block.image!));
      imgCache.set(res.r.block.image, ip);
    }
    return res;
  });
  p.catch(() => {});
  pre = { version: v, heroId: c.id, p };
}

const stripBack = (c: Character): Character => ({ ...c, back: undefined });

async function playTurn(skip?: string, rewrite?: string) {
  hotkeys = null;
  window.scrollTo({ top: 0 });
  let c = hero!;
  if (c.scene && !rewrite) return renderScene(c);
  if (c.dead && !rewrite) return showDeath(c);

  showWaiting(c, c.days === 0 && !c.flags.scenes ? 'Начало' : rewrite ? 'Переписываю момент' : skip ? `Мотаю время: ${skip}` : 'Время идёт…');
  let res: NextRes;
  if (!skip && !rewrite && pre && pre.version === version && pre.heroId === c.id) {
    res = await pre.p.catch(() => ({ r: { story: '', block: emptyBlock(), failed: true }, seedEv: null, first: false }));
  } else {
    c = await ensureLookEn(c);
    res = await computeNext(c, skip, rewrite);
  }
  pre = null;
  if (res.r.failed) {
    $('loadtxt').parentElement!.outerHTML = `<div class="err"><span>Perchance не ответил. Так бывает — попробуй ещё раз.</span><button class="btn sm" id="retry">Ещё раз</button></div>`;
    $('retry').onclick = () => void playTurn(skip, rewrite);
    return;
  }
  const before = c;
  const next = applyNext(c, res, skip, rewrite);
  persist({ ...next, back: rewrite ? c.back : { kind: 'scene', state: stripBack(before), skip } });
  renderScene(hero!, before);
}

function bindSide() {
  $('allLife')?.addEventListener('click', () => showLife());
  document.querySelectorAll<HTMLElement>('.side [data-person]').forEach((el) => (el.onclick = () => showPerson(el.dataset.person!)));
}
/** Перерисовать правую панель (после «бухгалтера») */
function refreshSide() {
  const side = document.querySelector('.side');
  if (!side || !hero) return;
  side.outerHTML = sidePanel(hero);
  bindSide();
}

function sidePanel(c: Character) {
  const order = ['мама', 'папа'];
  const alive = c.people.filter((p) => p.alive)
    .sort((a, b) => (order.indexOf(b.relation) - order.indexOf(a.relation)) || b.rel - a.rel)
    .slice(0, 6);
  const people = alive.map((p) => `<div class="person click" data-person="${p.id}" title="Что-то сделать с ${esc(p.name)}"><span class="ava">${esc(p.name[0] ?? '?')}</span><div>
    <div class="nm">${esc(p.name)} <span class="muted">· ${esc(p.relation)}, ${personAge(c, p)}</span></div>
    <div class="sub">${esc(p.notes.at(-1) ?? `отношения: ${relWord(p.rel)}`)}</div></div></div>`).join('');
  const status = Object.entries(c.status).map(([k, v]) => `<div class="kv"><span class="k">${esc(k)}</span><span class="v">${esc(v)}</span></div>`).join('');
  const threads = c.threads.filter((t) => t.open).slice(-5).map((t) => `<div class="recent"><span class="a">${t.since}</span><span class="t" style="overflow-wrap:anywhere">${esc(t.text)}</span></div>`).join('');
  const recent = c.memory.facts.slice(-4).reverse().map((f) => `<div class="recent"><span class="a">${f.age}</span><span class="t">${esc(f.text)}</span></div>`).join('');
  return `<aside class="side">
    ${c.look.portrait ? `<img class="side-portrait" src="${c.look.portrait}" alt="">` : ''}
    ${status ? `<section style="display:flex;flex-direction:column;gap:10px"><h2 class="caps">Сейчас</h2>${status}</section>` : ''}
    ${threads ? `<section style="display:flex;flex-direction:column;gap:10px"><h2 class="caps">Нити жизни</h2>${threads}</section>` : ''}
    ${c.assets.length ? `<section style="display:flex;flex-direction:column;gap:8px"><h2 class="caps">Имущество</h2>${c.assets.slice(0, 6).map((a) => `<div class="kv"><span class="v">${esc(a)}</span></div>`).join('')}${c.assets.length > 6 ? `<span class="muted" style="font-size:13px">и ещё ${c.assets.length - 6}…</span>` : ''}</section>` : ''}
    <section style="display:flex;flex-direction:column;gap:10px"><h2 class="caps">Люди рядом <span class="faint" style="text-transform:none;letter-spacing:0">· нажми на человека</span></h2>${people || '<span class="muted" style="font-size:14px">Пока никого.</span>'}</section>
    <section style="display:flex;flex-direction:column;gap:10px"><h2 class="caps">Недавно</h2>${recent || '<span class="muted" style="font-size:14px">Жизнь только началась.</span>'}
      <button class="btn ghost sm" id="allLife" style="align-self:flex-start;padding-left:0;color:var(--accent)">Вся жизнь →</button></section>
  </aside>`;
}

/** Фишки «что изменилось» между двумя состояниями героя */
function deltaChips(before: Character, c: Character, took?: string): string {
  const chips: string[] = [];
  if (took) chips.push(`<span class="delta">заняло: ${esc(took)}</span>`);
  for (const k of STAT_KEYS) { const d = c.stats[k] - before.stats[k]; if (d) chips.push(`<span class="delta ${d > 0 ? 'up' : 'down'}">${STAT_LABELS[k]} ${d > 0 ? '+' : '−'}${Math.abs(d)}</span>`); }
  const dm = c.money - before.money;
  if (dm) chips.push(`<span class="delta ${dm > 0 ? 'up' : 'down'}">деньги ${dm > 0 ? '+' : '−'}${money(Math.abs(dm))}</span>`);
  for (const p of c.people) {
    const old = before.people.find((x) => x.id === p.id);
    if (!old) chips.push(`<span class="delta">новый человек: ${esc(p.name)}</span>`);
    else if (old.alive && !p.alive) chips.push(`<span class="delta down">${esc(p.name)} умер${p.gender === 'f' ? 'ла' : ''}</span>`);
    else if (!old.alive && p.alive) chips.push(`<span class="delta up">${esc(p.name)} снова жив</span>`);
    else {
      if (p.rel !== old.rel) chips.push(`<span class="delta ${p.rel > old.rel ? 'up' : 'down'}">${esc(p.name)}: ${p.rel > old.rel ? 'лучше' : 'хуже'}</span>`);
      if (p.notes.length && p.notes.at(-1) !== old.notes.at(-1)) chips.push(`<span class="delta">${esc(p.name)}: ${esc(p.notes.at(-1)!)}</span>`);
    }
  }
  for (const [k, v] of Object.entries(c.status)) if (before.status[k] !== v) chips.push(`<span class="delta">${esc(k)}: ${esc(v)}</span>`);
  for (const k of Object.keys(before.status)) if (!(k in c.status)) chips.push(`<span class="delta">${esc(k)}: —</span>`);
  if (c.city !== before.city) chips.push(`<span class="delta">переезд: ${esc(c.city)}</span>`);
  for (const t of c.threads) {
    const old = before.threads.find((x) => x.text === t.text);
    if (!old && t.open) chips.push(`<span class="delta">новая нить: ${esc(t.text)}</span>`);
    else if (old?.open && !t.open) chips.push(`<span class="delta">нить закрыта: ${esc(t.text)}</span>`);
  }
  for (const r of c.rules) if (!before.rules.includes(r)) chips.push(`<span class="delta">правило: ${esc(r)}</span>`);
  if (c.age !== before.age && Math.abs(c.days - before.days) < 1 && false) chips.push('');
  return chips.length ? `<div class="deltas fade">${chips.join('')}</div>` : '';
}

function renderScene(c: Character, before?: Character) {
  const sc = c.scene!;
  app.innerHTML = header(c, before) + `<div class="wrap cols"><main class="main">
    <div class="year fade"><p class="caps">${esc(sc.gap ?? '')}</p><h1>${c.days < 1 ? 'Ты родил' + (c.gender === 'f' ? 'ась' : 'ся') : `Тебе ${ageText(c.days)}`}</h1><p class="muted" style="margin:0">${currentYear(c)} год · ${esc(city(c))}</p></div>
    <div class="img shim" id="imgbox">рисую сцену…</div>
    <div class="story fade" id="story">${paras(sc.text)}</div>${debugBox('блок ИИ (сцена)', sc.raw)}
    ${before ? deltaChips(before, c) : ''}
    ${c.dead ? `<div class="err"><span>Смерть: ${esc(c.deathCause ?? '')}</span></div><div class="nextrow"><button class="btn go big" id="end">Конец →</button><button class="btn" id="gmDead">Гейм-мастер: отменить смерть…</button></div>` : `
    <div class="choices" id="choices"></div>
    <div class="own" id="custom"><textarea id="own" rows="1" placeholder="Или сделать что-то своё — что угодно… (клавиша /)" maxlength="3000" aria-label="Своё действие"></textarea><button class="btn" id="actBtn" title="Готовые идеи действий">Действия</button><button class="btn primary" id="ownBtn">Сделать</button></div>
    <p class="hint" id="hint">1–${sc.choices.length} — выбрать · / — своё действие · Enter — отправить, Shift+Enter — новая строка</p>`}
    <div class="nextrow" id="sceneTools">${c.back?.kind === 'scene' ? '<button class="btn sm ghost" id="reroll">↻ Другая сцена</button>' : ''}<button class="btn sm ghost" id="gmHere">Гейм-мастер</button></div>
    <div id="result" style="display:flex;flex-direction:column;gap:20px"></div>
  </main>${sidePanel(c)}</div>`;
  bindHeader();
  bindSide();
  $('gmHere').onclick = () => showGm();
  $('reroll')?.addEventListener('click', () => {
    const b = hero?.back;
    if (!b || b.kind !== 'scene') return;
    const st = normalize(b.state);
    if (!st) return;
    persist(st);
    void playTurn(b.skip);
  });
  drawImage(c);
  if (c.dead) {
    const end = () => { persist({ ...hero!, scene: undefined }); showDeath(hero!); };
    $('end').onclick = end;
    $('gmDead').onclick = () => showGm('Герой не умер. ');
    hotkeys = (e) => (e.key === 'Enter' || e.key === ' ' ? (end(), true) : false);
    return;
  }
  const box = $('choices');
  sc.choices.forEach((ch, i) => {
    const b = document.createElement('button');
    b.className = 'choice';
    b.innerHTML = `<span class="num">${i + 1}</span>${esc(ch)}`;
    b.onclick = () => void choose(ch, false);
    box.appendChild(b);
  });
  $('actBtn').onclick = () => showActions();
  const own = () => { const v = $<HTMLTextAreaElement>('own').value.trim(); if (v) void choose(v, true); };
  $('ownBtn').onclick = own;
  autoGrow($<HTMLTextAreaElement>('own'), own);
  hotkeys = (e) => {
    const n = Number(e.key);
    if (n >= 1 && n <= sc.choices.length) { void choose(sc.choices[n - 1], false); return true; }
    return false;
  };
}

/** textarea растёт по тексту; Enter — отправить, Shift+Enter — новая строка */
function autoGrow(t: HTMLTextAreaElement, send: () => void) {
  const fit = () => { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 320) + 'px'; };
  t.oninput = fit;
  t.onkeydown = (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } };
}

function drawImage(c: Character) {
  const sc = c.scene!;
  const imgbox = $('imgbox');
  if (!cfg().imagesOn) { imgbox?.remove(); return; }
  void (async () => {
    try {
      let desc = sc.image;
      if (!desc) {
        desc = await writeImagePrompt(text, c, sc.text);
        if (hero?.scene && hero.scene.text === sc.text) persist({ ...hero, scene: { ...hero.scene, image: desc } });
      }
      const req = buildImageRequest(desc, c);
      if (debug) imgbox.insertAdjacentHTML('afterend', debugBox(`картинка${req.minorSafe ? ' (детский режим)' : ''}`, `${req.prompt}\n\nNEG: ${req.negative ?? ''}`));
      const cached = imgCache.get(desc);
      imgCache.delete(desc);
      const src = await (cached ?? image.generate(req));
      void shrink(src, 360, 240).then((small) => { if (small) addPhoto(c.id, { days: c.days, label: sc.gap ?? '', key: desc!.slice(0, 120), src: small }); });
      if (!document.body.contains(imgbox)) return;
      imgbox.className = 'img';
      imgbox.innerHTML = '';
      const img = document.createElement('img');
      img.src = src; img.alt = '';
      imgbox.appendChild(img);
    } catch (e) {
      if (!document.body.contains(imgbox)) return;
      imgbox.className = 'img';
      imgbox.innerHTML = `${SVG.pic}<span>картинка не вышла</span><button class="btn sm" id="redraw">Перерисовать</button>`;
      $('redraw').onclick = () => { imgbox.className = 'img shim'; imgbox.textContent = 'рисую сцену…'; drawImage(hero!); };
      console.warn('image failed', e);
    }
  })();
}

async function choose(label: string, custom: boolean) {
  hotkeys = null;
  const before = hero!;
  const sc = before.scene!;
  $('choices')?.remove(); $('custom')?.remove(); $('hint')?.remove(); $('sceneTools')?.remove();
  $('story').classList.add('dim');
  const result = $('result');
  result.innerHTML = `<p class="chosen">→ ${esc(label)}</p>${LOADING}`;
  $('loadtxt').textContent = 'ИИ пишет, что было дальше…';
  result.scrollIntoView({ behavior: 'smooth', block: 'center' });

  const { story, block, failed } = await writeOutcome(text, before, sc.text, label, custom);
  if (failed) {
    result.innerHTML = `<p class="chosen">→ ${esc(label)}</p><div class="err"><span>Perchance не ответил.</span><button class="btn sm" id="again">Ещё раз</button></div>`;
    $('again').onclick = () => void choose(label, custom);
    return;
  }
  const days = parseDuration(block.passed ?? '') ?? 1 / 24;
  let c = passTime(before, days);
  c = applyAiBlock(c, block, custom ? LIMITS.custom : LIMITS.preset, days / YEAR);
  if (custom && !block.remember.length) c = addFact(c, c.age, `${c.gender === 'f' ? 'Сама решила' : 'Сам решил'}: ${label.slice(0, 150)}`);
  c = pushRecent(c, { age: c.age, scene: sc.text, choice: label, outcome: story });
  c = { ...c, flags: { ...c.flags, scenes: Number(c.flags.scenes ?? 0) + 1 }, scene: undefined, back: { kind: 'choice', state: stripBack(before) } };
  persist(c);

  const remembered = block.remember[0] || (custom ? c.memory.facts.at(-1)?.text : '') || '';
  result.innerHTML = `<p class="chosen">→ ${esc(label)}</p>
    <div class="story fade">${paras(story)}</div>
    ${deltaChips(before, c, block.passed)}
    ${remembered ? `<div class="note fade">${SVG.mark}<div class="txt"><span class="caps">Запомнено</span><span>${esc(remembered)}</span></div></div>` : ''}
    ${debugBox('блок ИИ (последствия)', block.raw)}
    ${c.dead ? `<div class="err"><span>Смерть: ${esc(c.deathCause ?? '')}</span></div><div class="nextrow"><button class="btn go big" id="next">Конец →</button><button class="btn" id="gmDead">Гейм-мастер: отменить смерть…</button><button class="btn sm ghost" id="undo">↶ Отменить ход</button></div>` : `
    <div class="nextrow"><button class="btn go big" id="next">Дальше →</button>
      <span class="muted" style="font-size:13px">или промотать:</span>${SKIPS().map((k) => `<button class="chip" data-skip="${k}">${k}</button>`).join('')}</div>
    <div class="own"><textarea id="skipTo" rows="1" placeholder="Промотать до… («до 18 лет», «пока не построю империю», что угодно)" maxlength="2000"></textarea><button class="btn" id="actBtn2" title="Готовые идеи">Действия</button><button class="btn" id="skipBtn">Мотать</button></div>
    <div class="nextrow"><button class="btn sm ghost" id="undo">↶ Отменить ход</button><button class="btn sm ghost" id="gmHere">Гейм-мастер</button><span class="hint">Enter или пробел — дальше (ИИ сам решит, сколько прошло)</span></div>`}`;
  refreshHeader(c, before);
  refreshSide();
  $('next').onclick = () => void playTurn();
  $('gmDead')?.addEventListener('click', () => showGm('Герой не умер. '));
  $('gmHere')?.addEventListener('click', () => showGm());
  $('undo').onclick = () => {
    const b = hero?.back;
    if (!b || b.kind !== 'choice') return;
    const st = normalize(b.state);
    if (!st) return;
    pre = null;
    persist(st);
    renderScene(st);
  };
  result.querySelectorAll<HTMLButtonElement>('[data-skip]').forEach((b) => (b.onclick = () => void playTurn(b.dataset.skip)));
  const skipTo = () => { const v = $<HTMLTextAreaElement>('skipTo').value.trim(); if (v) void playTurn(v); };
  $('skipBtn')?.addEventListener('click', skipTo);
  $('actBtn2')?.addEventListener('click', () => showActions());
  if ($('skipTo')) autoGrow($<HTMLTextAreaElement>('skipTo'), skipTo);
  hotkeys = (e) => (e.key === 'Enter' || e.key === ' ' ? (void playTurn(), true) : false);
  $('next').scrollIntoView({ behavior: 'smooth', block: 'nearest' });

  // в фоне: сжать память (раз в ~10 лет), потом заранее написать следующую сцену
  if (!c.dead) {
    const id = c.id;
    const v = version;
    const sum = needsSummary(c)
      ? summarizeLife(text, c).then((s) => { if (s && hero?.id === id && version === v) persist(applySummary(hero, s.text, s.upTo)); }).catch(() => {})
      : Promise.resolve();
    void sum.then(async () => {
      if (hero?.id !== id || hero.scene) return;
      const v2 = version;
      const b = cfg().bookkeeperOn ? await refreshState(text, hero, story).catch(() => null) : null;
      if (b && hero?.id === id && version === v2 && !hero.scene) {
        persist(applyRefresh(hero, b));
        if (document.querySelector('.side') && document.getElementById('next')) { refreshSide(); refreshHeader(hero, before); }
      }
      if (hero?.id === id && !hero.scene) startPrefetch(hero);
    });
  }
}

// ---------- гейм-мастер ----------
function showGm(prefill = '') {
  const c = hero;
  if (!c) return;
  document.querySelector('.overlay')?.remove();
  const ov = document.createElement('div');
  ov.className = 'overlay';
  const rules = c.rules.map((r, i) => `<div class="gm-row"><span>${esc(r)}</span><button class="btn sm ghost" data-rule="${i}">убрать</button></div>`).join('');
  const threads = c.threads.filter((t) => t.open).map((t) => `<div class="gm-row"><span>${esc(t.text)}</span><button class="btn sm ghost" data-thread="${esc(t.text)}">закрыть</button></div>`).join('');
  ov.innerHTML = `<div class="sheet">
    <div class="top" style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px"><div><h1>Гейм-мастер</h1>
      <p class="muted" style="margin:6px 0 0;font-size:15px">Правь мир напрямую. Это не действие героя — ИИ просто сделает, как ты скажешь.</p></div>
      <button class="btn icon" id="closeGm" aria-label="Закрыть">${SVG.close}</button></div>
    <textarea id="gmAsk" class="gm-ask" rows="4" maxlength="4000" placeholder="Например: «у меня должно быть 3 трлн долларов», «Дима жив», «мне 30 лет», «в этом мире есть магия», «пиши жёстче и подробнее»">${esc(prefill)}</textarea>
    <div class="nextrow"><button class="btn primary" id="gmGo">Применить</button>${c.scene ? '<label class="muted" style="display:flex;gap:6px;align-items:center;font-size:14px"><input type="checkbox" id="gmRewrite" checked> потом переписать текущую сцену</label>' : ''}</div>
    <div id="gmOut"></div>
    <section style="display:flex;flex-direction:column;gap:8px;margin-top:8px"><h2 class="caps">Правила мира</h2>${rules || '<span class="muted" style="font-size:14px">Пока нет. Правило — то, что ИИ будет соблюдать всегда.</span>'}</section>
    <section style="display:flex;flex-direction:column;gap:8px"><h2 class="caps">Нити жизни</h2>${threads || '<span class="muted" style="font-size:14px">Пока нет.</span>'}</section>
  </div>`;
  ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
  document.body.appendChild(ov);
  const ask = $<HTMLTextAreaElement>('gmAsk');
  ask.focus();
  $('closeGm').onclick = () => ov.remove();
  ov.querySelectorAll<HTMLButtonElement>('[data-rule]').forEach((b) => (b.onclick = () => {
    const h = hero!; persist({ ...h, rules: h.rules.filter((_, i) => i !== Number(b.dataset.rule)) }); pre = null; showGm(ask.value);
  }));
  ov.querySelectorAll<HTMLButtonElement>('[data-thread]').forEach((b) => (b.onclick = () => {
    const h = hero!; persist({ ...h, threads: h.threads.map((t) => (t.text === b.dataset.thread ? { ...t, open: false } : t)) }); pre = null; showGm(ask.value);
  }));
  const go = async () => {
    const q = ask.value.trim();
    if (!q) return;
    const btn = $<HTMLButtonElement>('gmGo');
    btn.disabled = true; btn.textContent = 'Применяю…';
    const rewrite = ($<HTMLInputElement>('gmRewrite')?.checked ?? false);
    const beforeGm = hero!;
    const r = await writeGm(text, beforeGm, q);
    if (r.failed) {
      btn.disabled = false; btn.textContent = 'Применить';
      $('gmOut').innerHTML = '<div class="err"><span>ИИ не понял или не ответил. Попробуй сказать иначе.</span></div>';
      return;
    }
    let c2 = applyAiBlock(beforeGm, r.block, LIMITS.custom, 0, true);
    c2 = addFact(c2, c2.age, `Гейм-мастер: ${q.slice(0, 150)}`);
    pre = null;
    persist(c2);
    $('gmOut').innerHTML = `<div class="story fade">${paras(r.story || 'Готово.')}</div>${deltaChips(beforeGm, c2)}${debugBox('блок ИИ (гейм-мастер)', r.block.raw)}`;
    btn.disabled = false; btn.textContent = 'Применить ещё';
    ask.value = '';
    // обновить экран под оверлеем
    const done = () => {
      ov.remove();
      const h = hero!;
      if (h.scene && rewrite) void playTurn(undefined, h.scene.text);
      else if (h.scene) renderScene(h, beforeGm);
      else if (h.dead) showDeath(h);
      else if (beforeGm.dead) void playTurn();
      else refreshHeader(h, beforeGm);
    };
    const closeBtn = document.createElement('button');
    closeBtn.className = 'btn go'; closeBtn.textContent = rewrite && hero!.scene ? 'Готово — переписать сцену →' : 'Готово →';
    closeBtn.onclick = done;
    $('gmOut').appendChild(closeBtn);
    $('closeGm').onclick = done;
  };
  $('gmGo').onclick = () => void go();
  autoGrow(ask, () => void go());
}

// ---------- панель «Жизнь» ----------
type LifeTab = 'chron' | 'people' | 'threads' | 'album' | 'self';
function showLife(tab: LifeTab = 'chron') {
  const c = hero;
  if (!c) return;
  document.querySelector('.overlay')?.remove();
  const chron = `${c.memory.summary ? `<div class="summary"><p class="caps">До ${c.memory.summarizedUpTo} лет — коротко</p><p>${esc(c.memory.summary)}</p></div>` : ''}
    <div class="chron">${c.memory.facts.slice().reverse().map((f) => `<span class="muted">${f.age}</span><span>${esc(f.text)}</span>`).join('') || '<span></span><span class="muted">Пока ничего.</span>'}</div>`;
  const people = `<div class="pgrid">${c.people.slice().sort((a, b) => Number(b.alive) - Number(a.alive) || b.rel - a.rel).map((p) => `<div class="pcard click ${p.alive ? '' : 'gone'}" data-person="${p.id}">
      <div class="top"><b>${esc(p.name)}</b><span class="muted" style="font-size:13px">${p.alive ? `${personAge(c, p)} ${years(personAge(c, p))}` : '†'}</span></div>
      <span style="font-size:14px;color:var(--dim)">${esc(p.relation)}</span>
      ${p.alive ? `<div class="bar"><i style="width:${p.rel}%;background:${barColor(p.rel)}"></i></div>` : ''}
      <span class="muted" style="font-size:13px">${esc(p.notes.at(-1) ?? (p.alive ? `отношения: ${relWord(p.rel)}` : 'умер'))}</span></div>`).join('') || '<span class="muted">Пока никого.</span>'}</div>`;
  const threads = `<div class="chron">${c.threads.slice().reverse().map((t) => `<span class="muted">${t.since}</span><span style="${t.open ? '' : 'color:var(--muted);text-decoration:line-through'}">${esc(t.text)}</span>`).join('') || '<span></span><span class="muted">Пока нет. Нити — цели, враги, тайны, долги, большие проекты. ИИ помнит их всегда.</span>'}</div>`;
  const photos = loadAlbum(c.id);
  const album = photos.length ? `<div class="album">${photos.slice().reverse().map((p) => `<figure><img src="${p.src}" alt=""><figcaption>${esc(ageText(p.days))}${p.label ? ' · ' + esc(p.label) : ''}</figcaption></figure>`).join('')}</div>` : '<span class="muted">Пока нет картинок. Каждая нарисованная сцена попадёт сюда.</span>';
  const self = `<div style="display:flex;flex-direction:column;gap:18px">
      <div class="chips">${c.traits.map((t) => `<span class="chip on">${esc(t)}</span>`).join('') || '<span class="muted">Черты не выбраны.</span>'}</div>
      ${c.look.portrait ? `<img class="side-portrait" style="max-width:220px" src="${c.look.portrait}" alt="">` : ''}
      ${c.bio ? `<p style="margin:0;color:var(--dim)">${esc(c.bio)}</p>` : ''}
      ${c.assets.length ? `<div class="summary"><p class="caps">Имущество</p>${c.assets.map((a) => `<p>${esc(a)}</p>`).join('')}</div>` : ''}
      ${c.rules.length ? `<div class="summary"><p class="caps">Правила мира</p>${c.rules.map((r) => `<p>${esc(r)}</p>`).join('')}</div>` : ''}
      <div class="facts2"><span>Внешность: ${esc(lookText(c.look))}${c.look.changes ? ` · ${esc(c.look.changes)}` : ''}</span><span>Место: ${esc(city(c))}, ${esc(c.country)}</span><span>Родил${c.gender === 'f' ? 'ась' : 'ся'}: ${c.birthYear}</span>
        ${Object.entries(c.status).map(([k, v]) => `<span>${esc(k)}: ${esc(v)}</span>`).join('')}
        <span>Семья при рождении: ${WEALTH[c.family.wealth].label.toLowerCase()}, ${PARENTS[c.family.parents].text}</span><span>Деньги: ${money(c.money)}</span>
        ${STAT_KEYS.map((k) => `<span>${STAT_LABELS[k]}: ${c.stats[k]}</span>`).join('')}</div></div>`;
  const body = { chron, people, threads, album, self }[tab];
  const tabBtn = (id: LifeTab, label: string) => `<button data-tab="${id}" class="${tab === id ? 'on' : ''}">${label}</button>`;
  const ov = document.createElement('div');
  ov.className = 'overlay';
  ov.innerHTML = `<div class="sheet">
    <div class="top" style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px"><div><h1>${esc(c.name)}</h1>
      <p class="muted" style="margin:6px 0 0;font-size:15px">${ageText(c.days)} · ${currentYear(c)} · ${esc(city(c))}${c.traits.length ? ' · ' + esc(c.traits.join(', ')) : ''}</p></div>
      <button class="btn icon" id="closeLife" aria-label="Закрыть">${SVG.close}</button></div>
    <div class="tabs">${tabBtn('chron', 'Хроника')}${tabBtn('people', 'Люди')}${tabBtn('threads', 'Нити')}${tabBtn('album', 'Альбом')}${tabBtn('self', `${c.gender === 'f' ? 'Сама' : 'Сам'} ${esc(firstName(c))}`)}</div>
    <div class="fade">${body}</div></div>`;
  ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
  document.body.appendChild(ov);
  $('closeLife').onclick = () => ov.remove();
  ov.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach((b) => (b.onclick = () => showLife(b.dataset.tab as LifeTab)));
  ov.querySelectorAll<HTMLElement>('[data-person]').forEach((el) => (el.onclick = () => showPerson(el.dataset.person!)));
}

// ---------- действия и люди ----------
// список идей — в настройках (src/config.ts → actions)
const ACTIONS = () => actionsMap(cfg().actions);

/** Положить текст в поле действия (сцена) или промотки (итог хода) — игрок может дописать */
function useAction(textToUse: string, send = false) {
  document.querySelector('.overlay')?.remove();
  const own = $<HTMLTextAreaElement>('own') ?? $<HTMLTextAreaElement>('skipTo');
  if (send) {
    if (hero?.scene && $('own')) void choose(textToUse, true);
    else void playTurn(textToUse);
    return;
  }
  if (!own) { void playTurn(textToUse); return; }
  own.value = textToUse;
  own.dispatchEvent(new Event('input'));
  own.focus();
  own.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function showActions() {
  document.querySelector('.overlay')?.remove();
  const ov = document.createElement('div');
  ov.className = 'overlay';
  ov.innerHTML = `<div class="sheet">
    <div class="top" style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px"><div><h1>Действия</h1>
      <p class="muted" style="margin:6px 0 0;font-size:15px">Выбери идею — она встанет в поле, и её можно дописать. Или сразу «Сделать».</p></div>
      <button class="btn icon" id="closeAct" aria-label="Закрыть">${SVG.close}</button></div>
    ${Object.entries(ACTIONS()).map(([cat, list]) => `<section style="display:flex;flex-direction:column;gap:8px"><h2 class="caps">${cat}</h2>
      <div class="chips">${list.map((a) => `<button class="chip" data-act="${esc(a)}">${esc(a)}</button>`).join('')}</div></section>`).join('')}
  </div>`;
  ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
  document.body.appendChild(ov);
  $('closeAct').onclick = () => ov.remove();
  ov.querySelectorAll<HTMLButtonElement>('[data-act]').forEach((b) => (b.onclick = () => useAction(b.dataset.act!)));
}

function showPerson(id: string) {
  const c = hero;
  const p = c?.people.find((x) => x.id === id);
  if (!c || !p) return;
  document.querySelector('.overlay')?.remove();
  const age = personAge(c, p);
  const adults = c.age >= 18 && age >= 18;
  const acts = p.alive
    ? ['Поговорить по душам', 'Провести время вместе', 'Помочь', 'Попросить о помощи', 'Попросить денег', 'Сделать подарок', 'Помириться', 'Поссориться', ...(adults ? ['Признаться в чувствах'] : []), 'Разорвать связь']
    : ['Вспомнить', 'Сходить на могилу'];
  const ov = document.createElement('div');
  ov.className = 'overlay';
  ov.innerHTML = `<div class="sheet" style="max-width:640px">
    <div class="top" style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px"><div><h1>${esc(p.name)}</h1>
      <p class="muted" style="margin:6px 0 0;font-size:15px">${esc(p.relation)} · ${p.alive ? `${age} ${years(age)}` : 'умер' + (p.gender === 'f' ? 'ла' : '')}</p></div>
      <button class="btn icon" id="closeP" aria-label="Закрыть">${SVG.close}</button></div>
    ${p.alive ? `<div class="stat"><span>отношения <b>${p.rel}/100 · ${relWord(p.rel)}</b></span><div class="bar"><i style="width:${p.rel}%;background:${barColor(p.rel)}"></i></div></div>` : ''}
    ${p.notes.length ? `<div class="summary">${p.notes.slice().reverse().map((n) => `<p>${esc(n)}</p>`).join('')}</div>` : ''}
    <div class="chips">${acts.map((a) => `<button class="chip" data-pact="${esc(a)}">${esc(a)}</button>`).join('')}</div>
    <div class="own"><textarea id="pOwn" rows="1" maxlength="2000" placeholder="Что-то своё с ${esc(p.name)}…"></textarea><button class="btn primary" id="pGo">Сделать</button></div>
    <p class="hint">${hero?.scene ? 'Это станет твоим действием в текущей сцене.' : 'Это станет следующим моментом жизни.'}</p>
  </div>`;
  ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
  document.body.appendChild(ov);
  $('closeP').onclick = () => ov.remove();
  const who = `${p.name} (${p.relation})`;
  ov.querySelectorAll<HTMLButtonElement>('[data-pact]').forEach((b) => (b.onclick = () => useAction(`${b.dataset.pact} — ${who}`, true)));
  const go = () => { const v = $<HTMLTextAreaElement>('pOwn').value.trim(); if (v) useAction(`${who}: ${v}`, true); };
  $('pGo').onclick = go;
  autoGrow($<HTMLTextAreaElement>('pOwn'), go);
}

// ---------- конец ----------
function showDeath(c: Character) {
  hotkeys = null;
  window.scrollTo({ top: 0 });
  const facts = c.memory.facts.slice(-8).map((f) => `<span class="muted">${f.age}</span><span>${esc(f.text)}</span>`).join('');
  const close = c.people.filter((p) => p.alive).length;
  const epitaph = String(c.flags.epitaph ?? '');
  app.innerHTML = `<div class="wrap death">
    <div style="flex:999 1 560px;min-width:0;display:flex;flex-direction:column;gap:24px">
      ${c.look.portrait ? `<img class="side-portrait" style="max-width:160px" src="${c.look.portrait}" alt="">` : ''}
      <p class="caps" style="font-size:13px;letter-spacing:.14em">Жизнь окончена</p>
      <h1 class="fade">${esc(c.name)}</h1>
      <p style="margin:0;font-size:20px;color:var(--dim)">${c.age} ${years(c.age)} · ${c.birthYear}–${currentYear(c)} · ${esc(city(c))}${c.deathCause ? ` · ${esc(c.deathCause)}` : ''}</p>
      <div class="story fade" id="epi">${epitaph ? paras(epitaph) : c.memory.summary ? paras(c.memory.summary) : LOADING}</div>
      <div style="display:flex;gap:12px;flex-wrap:wrap"><button class="btn primary big" id="newLife">Новая жизнь</button><button class="btn big" id="save">Сохранить в файл</button><button class="btn ghost" id="toMenu">В меню</button><button class="btn ghost" id="gmRevive" title="Гейм-мастер: например, вернуть героя к жизни">Гейм-мастер</button></div>
    </div>
    <aside style="flex:1 1 320px;min-width:0;display:flex;flex-direction:column;gap:28px">
      <section style="display:flex;flex-direction:column;gap:10px"><h2 class="caps">Главное за жизнь</h2><div class="chron" style="grid-template-columns:34px minmax(0,1fr)">${facts}</div></section>
      <section class="cards4"><div><small>Карма</small><b>${c.stats.karma}</b></div><div><small>Деньги</small><b>${money(c.money)}</b></div>
        <div><small>Близких рядом</small><b>${close}</b></div><div><small>Сцен прожито</small><b>${Number(c.flags.scenes ?? 0)}</b></div></section>
    </aside></div>`;
  $('newLife').onclick = () => showCreate();
  $('save').onclick = () => exportHero(c);
  $('toMenu').onclick = showMenu;
  $('gmRevive').onclick = () => showGm('Герой не умер. ');
  if (!epitaph) {
    if ($('loadtxt')) $('loadtxt').textContent = 'ИИ подводит итог жизни…';
    const id = c.id;
    void writeEpitaph(text, c).then((res) => {
      const t = res ?? `${c.gender === 'f' ? 'Прожила' : 'Прожил'} ${c.age} ${years(c.age)}.`;
      if (hero?.id !== id) return;
      persist({ ...hero!, flags: { ...hero!.flags, epitaph: t } });
      const box = $('epi'); if (box) box.innerHTML = paras(t);
    });
  }
}

showMenu();

// ---------- настройки ----------
function showSettings() {
  document.querySelector('.overlay')?.remove();
  const s = cfg();
  const field = (k: keyof Settings, label: string, hint?: string) => {
    const v = s[k];
    const changed = v !== DEFAULTS[k] ? ' <span class="muted" style="font-size:12px">· изменено</span>' : '';
    const h = hint ? `<span class="muted" style="font-size:13px">${esc(hint)}</span>` : '';
    if (typeof v === 'boolean') return `<label style="display:flex;align-items:center;gap:10px"><input type="checkbox" data-set="${k}" ${v ? 'checked' : ''}><span>${esc(label)}${changed}</span>${h}</label>`;
    if (typeof v === 'number') return `<label style="display:flex;flex-direction:column;gap:4px"><span>${esc(label)}${changed}</span>${h}<input type="number" step="any" data-set="${k}" value="${v}" style="max-width:160px"></label>`;
    const rows = Math.min(14, Math.max(2, String(v).split('\n').length + 1, Math.ceil(String(v).length / 90)));
    return `<label style="display:flex;flex-direction:column;gap:4px"><span>${esc(label)}${changed}</span>${h}<textarea data-set="${k}" rows="${rows}">${esc(String(v))}</textarea></label>`;
  };
  const ov = document.createElement('div');
  ov.className = 'overlay';
  ov.innerHTML = `<div class="sheet">
    <div class="top" style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px"><div><h1>Настройки</h1>
      <p class="muted" style="margin:6px 0 0;font-size:15px">Всё сохраняется в этом браузере. Защиту детей поменять нельзя — она зашита в код.</p></div>
      <button class="btn icon" id="closeSet" aria-label="Закрыть">${SVG.close}</button></div>
    ${SETTINGS_UI.map((g) => `<section style="display:flex;flex-direction:column;gap:12px"><h2 class="caps">${esc(g.title)}</h2>${g.items.map(([k, l, h]) => field(k, l, h)).join('')}</section>`).join('')}
    <div style="display:flex;gap:12px;flex-wrap:wrap"><button class="btn primary" id="saveSet">Сохранить</button><button class="btn ghost" id="resetSet">Сбросить к стандартным</button></div>
  </div>`;
  ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
  document.body.appendChild(ov);
  $('closeSet').onclick = () => ov.remove();
  $('saveSet').onclick = () => {
    const n = { ...s } as Record<string, unknown>;
    ov.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('[data-set]').forEach((el) => {
      const k = el.dataset.set as keyof Settings;
      const d = DEFAULTS[k];
      if (typeof d === 'boolean') n[k] = (el as HTMLInputElement).checked;
      else if (typeof d === 'number') { const x = Number(el.value); n[k] = el.value.trim() !== '' && Number.isFinite(x) ? x : d; }
      else n[k] = el.value.trim() || d;
    });
    saveSettings(n as unknown as Settings);
    ov.remove();
  };
  let sure = false;
  $('resetSet').onclick = () => {
    if (!sure) { sure = true; $('resetSet').textContent = 'Точно сбросить? Нажми ещё раз'; return; }
    resetSettings(); ov.remove(); showSettings();
  };
}
