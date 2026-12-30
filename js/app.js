// Запуск: острів, вкладки, дотики, оновлення.
import * as S from './store.js'; import { Island } from './island.js'; import { panels, thumbs } from './panels.js'; import { shelfPics, welcome } from './sheets.js';
import { db, hooks, load, put, render, drawSheets, sheets, commit, on, icon, esc, toast, closeAll } from './core.js';
const $ = s => document.querySelector(s), scroll = $('#scroll'), canvas = $('#isle'), scheme = matchMedia('(prefers-color-scheme: dark)');
db.standalone = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches;
const TABS = { home: 'Острів', ...S.SECTIONS }, PIN = { gym: 'gym', school: 'school', food: 'food', lake: 'food', words: 'words' };
let W = 1, H = 1, topPart = .1, pinEls = {};

const dark = () => db.s.theme === 'dark' || (db.s.theme === 'auto' && scheme.matches);
function island() {
  const st = S.islandState(db.s, new Date(), dark()), i = db.preview && S.item(db.preview);
  if (i?.kind === 'wear') st[i.slot] = i.id; else if (i && i.kind !== 'look') st.items = [...st.items, i.id]; else if (db.preview) { st.look = db.preview; st.hour = 'day'; } return st;
}
const gap = () => db.tab === 'home' ? .56 : .4;
hooks.view = () => sheets.some(x => x.see) ? { free: Math.max(.26, 1.02 - sheets.find(x => x.see).el.lastChild.offsetHeight / H), top: topPart * .75 } : { free: gap(), top: topPart * .9 };
hooks.camera = () => { const see = sheets.findLast?.(x => x.see) || [...sheets].reverse().find(x => x.see); $('#app').classList.toggle('peek', !!see); cover(); if (sheets.length && !see) return; const k = see?.kind; db.isle?.go(see ? (k === 'wear' ? 'hero' : see.el.dataset.tab) : db.tab, hooks.view()); if (see && 'kind' in see) shelfPics(); };
// Вікно стало вищим чи нижчим — камера підлаштовується.
hooks.resized = () => { const x = sheets.find(q => q.see), h = x?.el.lastChild.offsetHeight; if (x && x.h !== h) { if (x.h) db.isle?.go(db.isle.place, hooks.view()); x.h = h; } };
hooks.tab = t => { if (!TABS[t]) return; if (t !== 'home' && !db.s.sections[t]) return toast(`Розділ «${TABS[t]}» вимкнено`, '', ['Увімкнути', () => { on.section(t); hooks.tab(t); }]); const same = t === db.tab; db.tab = t; scroll.scrollTo({ top: 0, behavior: same ? 'smooth' : 'instant' }); render(); hooks.camera(); };
on.tab = hooks.tab;
on.shop0 = on.shop; on.shop = () => { on.shop0(); hooks.camera(); shelfPics(); };

hooks.render = () => {
  const s = db.s, root = document.documentElement, x = S.totalXP(s), l = S.levelOf(x), n = S.streak(s, db.today), q = S.quests(s, db.today), left = q.filter(z => !z.ok).length;
  if (db.tab !== 'home' && !s.sections[db.tab]) db.tab = 'home';
  root.dataset.theme = dark() ? 'dark' : 'light'; $('#app').dataset.tab = db.tab; $('#app').style.setProperty('--gap', gap() * 100 + '%');
  put($('#top'), `<button class="badge" data-act="me" aria-label="Профіль, рівень ${l.level}"><span class="ring num" style="--v:${l.into / l.span}">${l.level}</span><span style="min-width:0"><b class="cut">${s.name ? `Привіт, ${esc(s.name)}!` : 'Привіт!'}</b><small>${n > 1 ? `🔥 ${n} ${S.plural(n, 'день', 'дні', 'днів')} поспіль` : left ? `Сьогодні ${left} ${S.plural(left, 'квест', 'квести', 'квестів')}` : 'Усе зроблено'}</small></span></button><button class="purse num" data-act="shop" aria-label="Магазин, ${S.coins(s)} монет">${icon.coin}${S.coins(s)}</button>`);
  put($('#panel'), panels[db.tab]());
  put($('#tabs'), Object.entries(TABS).filter(([k]) => k === 'home' || s.sections[k]).map(([k, t]) => `<button data-k="${k}" data-act="tab" data-x="${k}" data-tab="${k}" ${k === db.tab ? 'aria-current="page"' : ''}>${icon[k]}<span>${t}</span></button>`).join(''));
  const by = id => q.find(z => z.id === id), v = (...ids) => { const a = ids.map(by).filter(Boolean); return a.length ? a.reduce((m, z) => m + Math.min(1, z.done / z.goal), 0) / a.length : null; };
  const pins = { gym: ['💪', v('workout'), '#e4532f'], school: ['📚', v('study', 'homework'), '#5b4cf0'], food: ['🥕', v('meals'), '#12935a'], lake: ['💧', v('water'), '#1e86d0'], words: ['💬', v('cards'), '#d62f72'] };
  put($('#pins'), Object.entries(pins).filter(([k, p]) => p[1] !== null && s.sections[PIN[k]]).map(([k, p]) => `<div class="pin ${p[1] >= 1 ? 'ok' : ''}" data-k="${k}" data-keep style="--v:${p[1]};--c:${p[2]}"><i>${p[1] >= 1 ? '✓' : p[0]}</i></div>`).join(''));
  for (const [k, p] of Object.entries(pins)) { const el = $(`.pin[data-k=${k}]`); if (el) { el.style.setProperty('--v', p[1]); el.innerHTML = `<i>${p[1] >= 1 ? '✓' : p[0]}</i>`; } } pinEls = Object.fromEntries([...document.querySelectorAll('.pin')].map(e => [e.dataset.k, e]));
  if (db.isle) { const st = island(); db.isle.apply(st); const m = db.isle.sky.dark ? '#0a1030' : '#6cc4f0'; $('#bar').content = m; } drawSheets();
};

// ---------- Розмір і цикл малювання
function size() { const r = $('#app').getBoundingClientRect(); W = r.width; H = r.height; topPart = Math.min(.16, ($('#top').getBoundingClientRect().height + 8) / H); if (db.isle) { db.isle.view = hooks.view(); db.isle.size(W, H, Math.min(quality, devicePixelRatio || 1)); } }
let quality = 2, last = 0, slow = 0, frames = 0;
function visible() { if (sheets.length) { const t = sheets.at(-1); return sheets.some(x => x.see) && (t.see || !t.full) ? Math.min(1, 1.05 - sheets.find(x => x.see).el.lastChild.offsetHeight / H) : t.full || document.hidden ? 0 : -1; } return Math.max(0, gap() - scroll.scrollTop / H + 34 / H); }
function loop(t) {
  requestAnimationFrame(loop); const w = db.isle; if (!w || document.hidden) { last = t; return; } const clip = visible(); if (clip < .06) { last = t; return; }
  const dt = t - last; if (dt < (w.busy ? 12 : 30)) return; last = t; w.clip = Math.min(1, clip); w.step1(Math.min(.05, dt / 1000)); w.draw();
  // Слабкий телефон: менше точок, зате плавно.
  if (w.busy && dt < 400) { frames++; slow += dt > 38 ? 1 : 0; if (frames > 70) { if (slow > 35 && quality > 1) { quality = quality > 1.5 ? 1.5 : 1; w.r.shadowMap(1024); size(); } frames = slow = 0; } }
  const show = db.tab === 'home' && !sheets.length && w.place === 'home'; $('#pins').style.opacity = show ? 1 : 0; if (show) for (const [k, x, y] of w.pins()) if (pinEls[k]) pinEls[k].style.transform = `translate(${x * W}px,${y * H}px)`;
}

const cover = () => $('#top').classList.toggle('solid', !sheets.some(x => x.see) && scroll.scrollTop > (gap() - topPart) * H - 14);
scroll.addEventListener('scroll', cover, { passive: true });

// ---------- Дотики до острова
let p = null; const g = $('#gap');
g.addEventListener('pointerdown', e => { p = { x: e.clientX, y: e.clientY, last: e.clientX, id: e.pointerId, moved: false }; });
g.addEventListener('pointermove', e => { if (!p || e.pointerId !== p.id) return; if (!p.moved && Math.abs(e.clientX - p.x) > 7) { p.moved = true; try { g.setPointerCapture(p.id); } catch { } } if (p.moved && db.isle) { db.isle.held = true; db.isle.turn(e.clientX - p.last); } p.last = e.clientX; });
const up = e => { if (db.isle) db.isle.held = false; const q = p; p = null; if (!q || q.moved || e.type !== 'pointerup' || Math.abs(e.clientY - q.y) > 9 || !db.isle) return; tap(e); };
g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
function tap(e) {
  const r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) / W, y = (e.clientY - r.top) / H; let k = null;
  if (db.tab === 'home') for (const [id, a, b] of db.isle.pins()) if (pinEls[id] && Math.hypot((a - x) * W, b * H - 29 - y * H) < 28) k = id; k ||= db.isle.pick(x, y);
  if (k === 'chest') return db.tab === 'home' ? on.chest() : hooks.tab('home'); if (k === 'hero') { db.isle.hop(); const s = db.s, n = S.quests(s, db.today).filter(q => !q.ok).length; return toast(n ? ['Ходімо робити квести!', 'Сьогодні все вийде!', 'Я тебе чекаю!'][Math.floor(Math.random() * 3)] : 'Ми сьогодні молодці!'); } if (PIN[k] && PIN[k] !== db.tab) hooks.tab(PIN[k]); else if (db.tab !== 'home' && !k) hooks.tab('home');
}

// ---------- Запуск
function start3D() { try { db.isle = new Island(canvas, island()); $('#nogl').hidden = true; size(); for (const [k, id] of [['closed', 'closed'], ['open', 'open']]) thumbs[k] = db.isle.thumb(id, 'chest', 168); db.isle.go(sheets.length ? sheets.at(-1).el.dataset.tab : db.tab, hooks.view(), { now: true }); db.isle.draw(); } catch (e) { console.warn(e); db.isle = null; $('#nogl').hidden = false; } }
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); db.isle = null; }); canvas.addEventListener('webglcontextrestored', () => { start3D(); render(); });
function tickDay() { const d = S.dayKey(); if (d !== db.today) { db.today = d; db.lessonDay = undefined; commit(null, { quiet: true }); } else render(); }
load(); start3D(); render(); size(); hooks.camera(); requestAnimationFrame(loop); if (!db.s.ready) welcome();
new ResizeObserver(size).observe($('#app')); scheme.addEventListener('change', render); addEventListener('visibilitychange', () => { if (!document.hidden) tickDay(); }); setInterval(() => { if (!document.hidden) tickDay(); }, 60000);
// Дві відкриті вкладки не затирають записи одна одної.
addEventListener('storage', e => { if (e.key === 'forma.v1' && e.newValue) { load(); render(); } });

if ('serviceWorker' in navigator && isSecureContext && !new URLSearchParams(location.search).has('dev')) navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => {
  // Нова версія, що чекала з минулого разу, вмикається одразу під час запуску; знайдена посеред роботи — питає.
  const swap = w => { navigator.serviceWorker.addEventListener('controllerchange', () => location.reload(), { once: true }); w.postMessage('go'); };
  const ready = w => { if (navigator.serviceWorker.controller) toast('Є нова версія FORMA', '', ['Оновити', () => swap(w)]); };
  if (r.waiting) { if (performance.now() < 9000 && !sessionStorage.swapped) { sessionStorage.swapped = 1; swap(r.waiting); } else ready(r.waiting); } r.addEventListener('updatefound', () => { const w = r.installing; w?.addEventListener('statechange', () => { if (w.state === 'installed') ready(w); }); }); addEventListener('visibilitychange', () => { if (!document.hidden) r.update().catch(() => { }); });
}).catch(console.warn);
