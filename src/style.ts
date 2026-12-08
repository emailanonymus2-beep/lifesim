/** Стиль A «тёмный минимализм». Все стили тут — сборка для Perchance это один скрипт. */
export const FONT_URL = 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap';

export const CSS = `
:root { --bg:#0f0f12; --card:#18181d; --card2:#131317; --line:#2a2a33; --line2:#3a3a46; --text:#e9e9ee; --soft:#c9c9d2; --dim:#b9b9c4; --muted:#8a8a96; --faint:#6e6e7a;
  --accent:#7fb2ff; --blue:#1a2538; --blueline:#34507a; --sel:#5b8bd6; --good:#6fd08c; --mid:#e3c069; --bad:#ef7a7a; }
* { box-sizing:border-box; }
html, body { margin:0; background:var(--bg); color:var(--text); font-family:Inter,system-ui,-apple-system,sans-serif; line-height:1.5; text-align:left; }
#app { text-align:left; }
button, input, select { font:inherit; color:inherit; }
button { cursor:pointer; }
button:disabled { opacity:.5; cursor:default; }
a { color:var(--accent); }
.wrap { max-width:1180px; margin:0 auto; padding:0 40px; }
.muted { color:var(--muted); } .faint { color:var(--faint); }
.caps { font-size:12px; font-weight:600; letter-spacing:.12em; text-transform:uppercase; color:var(--muted); margin:0; }
.fade { animation:fade .4s ease both; }
@keyframes fade { from { opacity:0; transform:translateY(6px) } to { opacity:1; transform:none } }

/* кнопки */
.btn { display:inline-flex; align-items:center; justify-content:center; gap:8px; padding:12px 20px; border-radius:12px; border:1px solid var(--line); background:var(--card); font-size:15px; text-decoration:none; transition:background .15s,border-color .15s; }
.btn:hover:not(:disabled) { background:#202028; border-color:var(--line2); }
.btn.primary { background:var(--text); color:var(--bg); border-color:var(--text); font-weight:700; }
.btn.primary:hover:not(:disabled) { background:#fff; }
.btn.go { background:var(--blue); border-color:var(--blueline); font-weight:600; }
.btn.go:hover:not(:disabled) { background:#22314a; }
.btn.ghost { background:none; border-color:transparent; color:var(--muted); }
.btn.sm { padding:8px 14px; font-size:14px; border-radius:10px; }
.btn.icon { width:44px; height:44px; padding:0; }
.btn.big { padding:15px 30px; font-size:17px; }

/* шапка игры */
.hdr { position:sticky; top:0; z-index:5; background:var(--bg); border-bottom:1px solid var(--line); }
.hdr .wrap { display:flex; align-items:center; gap:28px; padding-top:14px; padding-bottom:14px; flex-wrap:wrap; }
.who { display:flex; align-items:baseline; gap:10px; flex:0 1 auto; min-width:0; white-space:nowrap; }
.who b { font-size:20px; overflow:hidden; text-overflow:ellipsis; max-width:260px; } .who span { font-size:15px; color:var(--muted); flex:none; }
.age-badge { color:var(--text)!important; background:var(--blue); border:1px solid var(--blueline); padding:2px 8px; border-radius:6px; }
.stats { min-width:0; display:grid; grid-template-columns:repeat(auto-fit,minmax(92px,1fr)); gap:10px 16px; font-size:12px; color:var(--muted); }
.hdr .stats { flex:1 1 560px; }
.stat { display:flex; flex-direction:column; gap:5px; min-width:0; }
.stat > span:first-child { display:flex; justify-content:space-between; gap:6px; white-space:nowrap; overflow:hidden; }
.stat .money { white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.stat b { color:var(--text); font-weight:500; } .stat b.up { color:var(--good); font-weight:600; } .stat b.down { color:var(--bad); font-weight:600; }
.bar { height:5px; background:#26262e; border-radius:3px; overflow:hidden; }
.bar i { display:block; height:100%; border-radius:3px; transition:width .5s ease; }
.stat .money { font-size:15px; color:var(--text); }
.hdr-btns { display:flex; gap:8px; flex:none; margin-left:auto; }
.click { cursor:pointer; border-radius:10px; transition:background .12s; } .click:hover { background:var(--card2); }
.kv { display:flex; gap:12px; font-size:14px; line-height:1.45; } .kv .k { flex:0 0 auto; max-width:45%; color:var(--muted); overflow-wrap:anywhere; } .kv .v { flex:1; min-width:0; color:var(--soft); overflow-wrap:anywhere; }

/* раскладка хода */
.cols { display:flex; flex-wrap:wrap; gap:40px; align-items:flex-start; padding-top:32px; padding-bottom:48px; }
.main { flex:999 1 640px; min-width:0; display:flex; flex-direction:column; gap:20px; }
.side { flex:1 1 280px; min-width:0; display:flex; flex-direction:column; gap:28px; }
.img { width:100%; aspect-ratio:3/2; border-radius:16px; background:#1c1c22; border:1px solid var(--line); display:flex; flex-direction:column; align-items:center; justify-content:center; gap:8px; color:var(--muted); font-size:13px; overflow:hidden; }
.img img { width:100%; height:100%; object-fit:cover; animation:fade .6s ease both; }
.shim { background:linear-gradient(100deg,#17171c 30%,#22222b 50%,#17171c 70%); background-size:300% 100%; animation:sh 1.6s infinite linear; border:none; }
@keyframes sh { from { background-position:100% 0 } to { background-position:0 0 } }
.tags { display:flex; gap:8px; flex-wrap:wrap; }
.tag { padding:4px 10px; border-radius:999px; background:#1e1e25; font-size:12px; color:var(--dim); }
.tag.dark { background:#2a1d10; color:#e3a069; }
.story { font-size:18px; line-height:1.7; color:#e3e3e9; display:flex; flex-direction:column; gap:14px; }
.story p { margin:0; } .story.dim { opacity:.6; font-size:16px; }
.choices { display:flex; flex-direction:column; gap:10px; }
.choice { display:flex; align-items:center; gap:14px; width:100%; padding:15px 18px; background:var(--card); border:1px solid var(--line); border-radius:12px; font-size:16px; text-align:left; transition:background .15s,border-color .15s; }
.choice:hover { background:#1e1e25; border-color:var(--sel); }
.choice .num { flex:none; width:26px; height:26px; border-radius:7px; background:#26262e; color:var(--dim); font-size:13px; display:flex; align-items:center; justify-content:center; }
.choice:hover .num { background:var(--sel); color:var(--bg); }
.own { display:flex; gap:8px; margin-top:4px; }
.own input { flex:1; min-width:0; padding:14px 16px; background:var(--card2); border:1px dashed var(--line2); border-radius:12px; font-size:15px; }
.own textarea { flex:1; min-width:0; padding:14px 16px; background:var(--card2); border:1px dashed var(--line2); border-radius:12px; font:inherit; font-size:15px; color:inherit; resize:none; line-height:1.45; overflow:auto; }
.own textarea:focus { outline:none; border-color:var(--accent); border-style:solid; }
.own .btn { align-self:flex-end; }
.gm-ask { width:100%; padding:14px 16px; background:var(--card2); border:1px solid var(--line2); border-radius:12px; font:inherit; font-size:15px; color:inherit; resize:vertical; line-height:1.5; }
.gm-ask:focus { outline:none; border-color:var(--accent); }
.gm-row { display:flex; justify-content:space-between; gap:12px; align-items:center; padding:8px 0; border-bottom:1px solid var(--line); font-size:15px; }
.album { display:grid; grid-template-columns:repeat(auto-fill,minmax(200px,1fr)); gap:14px; }
.album figure { margin:0; display:flex; flex-direction:column; gap:6px; }
.album img { width:100%; aspect-ratio:3/2; object-fit:cover; border-radius:10px; border:1px solid var(--line); }
.album figcaption { font-size:13px; color:var(--muted); }
.own input:focus { outline:none; border-color:var(--accent); border-style:solid; }
.hint { margin:2px 0 0; font-size:12px; color:var(--faint); }
.chosen { margin:4px 0 0; font-size:17px; color:var(--accent); font-weight:500; }
.deltas { display:flex; gap:8px; flex-wrap:wrap; }
.delta { padding:6px 12px; border-radius:999px; font-size:14px; background:#1e1e25; color:var(--dim); }
.delta.up { background:#15281c; color:#7fdc9a; } .delta.down { background:#2a1719; color:#ef9a9a; }
.note { background:var(--card); border:1px solid var(--line); border-radius:12px; padding:14px 16px; display:flex; gap:12px; align-items:flex-start; }
.note .txt { display:flex; flex-direction:column; gap:4px; font-size:15px; color:var(--soft); }
.err { background:#1d1518; border:1px solid #5a2e36; border-radius:12px; padding:14px 16px; display:flex; flex-wrap:wrap; gap:12px; align-items:center; justify-content:space-between; }
.err span { color:#f0b3bd; font-size:14px; }
.loading { display:flex; align-items:center; gap:12px; font-size:14px; color:var(--muted); }
.dots { display:flex; gap:5px; } .dots i { width:7px; height:7px; border-radius:50%; background:var(--muted); animation:dot 1s infinite ease-in-out; }
.dots i:nth-child(2) { animation-delay:.15s } .dots i:nth-child(3) { animation-delay:.3s }
@keyframes dot { 0%,80%,100% { opacity:.25 } 40% { opacity:1 } }
.year { display:flex; flex-direction:column; gap:6px; } .year h1 { margin:0; font-size:44px; font-weight:700; letter-spacing:-.02em; }
.line { height:16px; border-radius:6px; }

/* правая панель */
.person { display:flex; align-items:center; gap:12px; }
.ava { flex:none; width:36px; height:36px; border-radius:50%; background:#2a2a33; display:flex; align-items:center; justify-content:center; font-size:14px; }
.ava.on { background:var(--blue); border:1px solid var(--sel); }
.person .nm { font-size:15px; } .person .sub { font-size:12px; color:var(--muted); }
.recent { display:flex; gap:12px; font-size:14px; line-height:1.45; } .recent .a { flex:none; min-width:24px; color:var(--muted); } .recent .t { color:var(--soft); min-width:0; overflow-wrap:anywhere; }

/* меню */
.menu { padding:64px 0; display:flex; flex-direction:column; gap:48px; }
.menu-top { display:flex; justify-content:space-between; align-items:flex-end; flex-wrap:wrap; gap:16px; }
.menu-top h1 { margin:6px 0 0; font-size:64px; font-weight:700; letter-spacing:-.03em; line-height:1; }
.menu-row { display:flex; flex-wrap:wrap; gap:24px; align-items:flex-start; }
.last { flex:999 1 560px; min-width:0; background:var(--card); border:1px solid var(--line); border-radius:20px; padding:32px; display:flex; flex-direction:column; gap:22px; }
.last h2 { margin:0; font-size:36px; font-weight:700; letter-spacing:-.01em; }
.last .stats { min-width:0; grid-template-columns:repeat(3,minmax(0,1fr)); gap:14px 28px; font-size:13px; }
.last .bar { height:6px; }
.lives { flex:1 1 320px; min-width:300px; display:flex; flex-direction:column; }
.life { display:flex; align-items:center; gap:10px; padding:14px 0; border-bottom:1px solid var(--line); }
.life .l { flex:1; min-width:0; } .life .l div { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; } .life .l div:first-child { font-size:16px; } .life .l div:last-child { font-size:13px; color:var(--muted); }
.life .acts { display:flex; gap:4px; opacity:.55; transition:opacity .15s; } .life:hover .acts { opacity:1; }
.empty { background:var(--card); border:1px dashed var(--line2); border-radius:20px; padding:48px; text-align:center; display:flex; flex-direction:column; gap:16px; align-items:center; }

/* создание героя */
.create { padding:40px 0 56px; display:flex; flex-direction:column; gap:32px; }
.create-top { display:flex; align-items:center; gap:16px; } .create-top h1 { margin:0; font-size:32px; font-weight:700; }
.form { flex:999 1 560px; min-width:0; display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:24px; }
.field { display:flex; flex-direction:column; gap:8px; } .field.wide { grid-column:1 / -1; }
.field > label, .field > .lbl { font-size:13px; color:var(--muted); display:flex; justify-content:space-between; }
.field textarea { padding:13px 14px; background:var(--card); border:1px solid var(--line); border-radius:12px; font-size:15px; width:100%; resize:vertical; font:inherit; color:inherit; line-height:1.5; }
.field textarea:focus { outline:none; border-color:var(--accent); }
.sheet textarea, .sheet input[type=number] { padding:12px 14px; background:var(--card2); border:1px solid var(--line2); border-radius:12px; font:inherit; font-size:15px; color:var(--text); line-height:1.5; width:100%; box-sizing:border-box; resize:vertical; }
.sheet input[type=number] { width:160px; }
.sheet textarea:focus, .sheet input[type=number]:focus { outline:none; border-color:var(--accent); }
.sheet input[type=checkbox] { width:18px; height:18px; accent-color:var(--accent); }
.looks { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)); gap:12px; }
.looks .field > label { font-size:12px; }
.field input, .field select { padding:13px 14px; background:var(--card); border:1px solid var(--line); border-radius:12px; font-size:16px; width:100%; }
.field input:focus, .field select:focus { outline:none; border-color:var(--accent); }
.row { display:flex; gap:8px; } .row input { flex:1; min-width:0; }
.seg { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:4px; padding:4px; background:var(--card); border:1px solid var(--line); border-radius:12px; }
.seg button { padding:10px; border:none; border-radius:9px; background:transparent; color:var(--muted); font-size:15px; }
.seg button.on { background:var(--line); color:var(--text); font-weight:600; }
.opts { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:10px; } .opts.four { grid-template-columns:repeat(4,minmax(0,1fr)); }
.opt { padding:12px 10px; border-radius:12px; background:var(--card); color:var(--dim); border:1px solid var(--line); font-size:15px; text-align:center; }
.opt b { display:block; font-size:16px; font-weight:600; color:var(--text); } .opt small { display:block; margin-top:4px; font-size:13px; color:#9a9aa6; }
.opt.on { background:var(--blue); color:var(--text); border-color:var(--sel); }
.chips { display:flex; flex-wrap:wrap; gap:8px; }
.chip { padding:9px 16px; border-radius:999px; font-size:14px; background:transparent; color:var(--dim); border:1px solid var(--line2); }
.chip.on { background:var(--text); color:var(--bg); border-color:var(--text); }
.hero-card { flex:1 1 320px; min-width:0; background:var(--card); border:1px solid var(--line); border-radius:20px; padding:24px; display:flex; flex-direction:column; gap:16px; }
.portrait img { width:100%; height:100%; object-fit:cover; border-radius:12px; display:block; }
.portrait:has(img) { padding:0; border-style:solid; }
.side-portrait { width:100%; max-width:200px; aspect-ratio:2/3; object-fit:cover; border-radius:14px; border:1px solid var(--line); }
.nextrow { display:flex; flex-wrap:wrap; gap:10px; align-items:center; }
.portrait { aspect-ratio:2/3; border-radius:14px; background:#202028; border:1px dashed var(--line2); display:flex; flex-direction:column; align-items:center; justify-content:center; gap:8px; color:var(--muted); font-size:13px; text-align:center; padding:16px; }

/* панель «Жизнь» */
.overlay { position:fixed; inset:0; z-index:20; background:rgba(8,8,10,.82); overflow:auto; padding:48px 24px; animation:fade .2s ease both; }
.sheet { max-width:980px; margin:0 auto; background:var(--card); border:1px solid var(--line); border-radius:20px; padding:28px 32px 32px; display:flex; flex-direction:column; gap:22px; }
.sheet h1 { margin:0; font-size:30px; font-weight:700; }
.tabs { display:flex; gap:4px; padding:4px; background:var(--bg); border-radius:12px; align-self:flex-start; }
.tabs button { padding:9px 16px; border:none; border-radius:9px; background:transparent; color:var(--muted); font-size:15px; }
.tabs button.on { background:var(--line); color:var(--text); font-weight:600; }
.chron { display:grid; grid-template-columns:56px minmax(0,1fr); gap:12px 16px; font-size:15px; line-height:1.5; }
.summary { background:var(--card2); border-radius:12px; padding:16px 18px; } .summary p:last-child { margin:6px 0 0; font-size:16px; line-height:1.6; color:var(--soft); }
.pgrid { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px; }
.pcard { display:flex; flex-direction:column; gap:6px; padding:14px 16px; border-radius:12px; background:var(--card2); border:1px solid var(--line); }
.pcard.gone { opacity:.55; } .pcard .top { display:flex; justify-content:space-between; align-items:baseline; } .pcard .top b { font-size:17px; }
.facts2 { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:12px 32px; font-size:14px; color:var(--dim); }

/* конец */
.death { padding:64px 0; display:flex; flex-wrap:wrap; gap:48px; }
.death h1 { margin:0; font-size:56px; font-weight:700; letter-spacing:-.02em; line-height:1.05; }
.cards4 { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:14px; }
.cards4 div { background:#17171c; border-radius:12px; padding:14px; } .cards4 small { font-size:12px; color:var(--muted); } .cards4 b { display:block; font-size:26px; margin-top:4px; }

@media (max-width: 760px) {
  .looks { grid-template-columns:repeat(2,minmax(0,1fr)); }
  .wrap { padding:0 16px; } .stats { min-width:0; grid-template-columns:repeat(3,minmax(0,1fr)); }
  .form, .pgrid, .facts2 { grid-template-columns:1fr; } .menu-top h1 { font-size:44px; } .opts.four { grid-template-columns:repeat(2,minmax(0,1fr)); }
}
`;
