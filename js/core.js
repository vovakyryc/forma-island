// Основа екрана: збереження, малювання без миготіння, аркуші, підказки, конфеті.
import * as S from './store.js';

const KEY = 'forma.v1', $ = s => document.querySelector(s);
export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- Значки
const svg = (d, o = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${o}>${d}</svg>`;
export const icon = {
  check: svg('<path d="M5 12.5l4.6 4.6L19 7.5" stroke-width="3.4"/>'), close: svg('<path d="M6 6l12 12M18 6L6 18" stroke-width="3"/>'), plus: svg('<path d="M12 5v14M5 12h14" stroke-width="3.2"/>'), minus: svg('<path d="M5 12h14" stroke-width="3.2"/>'), back: svg('<path d="M14.5 5l-7 7 7 7" stroke-width="3"/>'),
  pen: svg('<path d="M4 20l1-4.2L16.2 4.6a2 2 0 0 1 2.8 0l.4.4a2 2 0 0 1 0 2.8L8.2 19 4 20z"/>'), bin: svg('<path d="M5 7h14M10 7V4.5h4V7M7 7l1 12.5h8L17 7"/>'), sound: svg('<path d="M4 9.5v5h3.5L12 18.5v-13L7.500 9.500zM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>'), play: svg('<path d="M8 5.500v13l11-6.500z" fill="currentColor"/>'),
  share: svg('<path d="M12 15V3.500M8 7l4-4 4 4M7 10.500H5.500v10h13v-10H17"/>'), plusbox: svg('<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M12 8.500v7M8.500 12h7"/>'), dots: svg('<circle cx="5" cy="12" r="1.300" fill="currentColor"/><circle cx="12" cy="12" r="1.300" fill="currentColor"/><circle cx="19" cy="12" r="1.300" fill="currentColor"/>'), star: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 1.800l3 6.500 7.100.900-5.200 4.900 1.300 7-6.200-3.400-6.200 3.400 1.300-7L1.900 9.200 9 8.300z" stroke="currentColor" stroke-width="1.500" stroke-linejoin="round"/></svg>',
  coin: '<svg class="coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="13" r="10" fill="#d9980f"/><circle cx="12" cy="11.500" r="10" fill="#ffc93c"/><circle cx="12" cy="11.500" r="6.800" fill="#ffdd7a"/><path d="M12 7.200l1.350 2.750 3 .420-2.180 2.130.52 3L12 14.080 9.310 15.500l.52-3-2.180-2.130 3-.420z" fill="#d9980f"/></svg>',
  home: svg('<path d="M12.500 20c-.600-4-.300-7.500 1-10.500"/><path d="M13.500 9.500C11 6 7.500 5.600 5 8c2.800-.500 6 0 8.500 1.500zM13.500 9.500c-1-3 .500-5.500 3-6.500-.300 2.200-.900 5-3 6.500zM13.500 9.500c2.500-1.500 5-.800 6.500 1.500-2.200-.700-4.500-1-6.500-1.500z" fill="currentColor"/><path d="M3.500 20.500c3-2.600 14-2.600 17 0" stroke-width="3"/>'),
  gym: svg('<path d="M7 7v10M17 7v10M3.500 9.500v5M20.500 9.500v5M7 12h10" stroke-width="3.200"/>'), school: svg('<path d="M12 5L2.500 9.500 12 14l9.500-4.500z" fill="currentColor"/><path d="M6.500 12.500V17c2.800 2.200 8.200 2.200 11 0v-4.500M21 10v5"/>'),
  food: svg('<path d="M12 8c-2.500-2-7.500-1.300-7.500 4 0 4.500 3 8.500 5.300 8.500 1 0 1.400-.500 2.200-.500s1.200.500 2.200.500c2.300 0 5.300-4 5.300-8.500 0-5.300-5-6-7.500-4z" fill="currentColor"/><path d="M12 7.500c0-2.300 1.300-4 3.500-4.300"/>'), words: svg('<path d="M4 6.500A2.500 2.500 0 0 1 6.500 4h11A2.500 2.500 0 0 1 20 6.500v7a2.500 2.500 0 0 1-2.500 2.500H12l-4.500 4v-4h-1A2.500 2.500 0 0 1 4 13.500z" fill="currentColor"/>')
};

// ---------- Дані
let store; try { store = window.localStorage; store.getItem(KEY); } catch { store = null; }
export const db = { today: S.dayKey(), s: null, tab: 'home', preview: null, isle: null, canSave: !!store };
export function load() { let raw = null; try { raw = JSON.parse(store?.getItem(KEY) || 'null'); } catch { /* зіпсований запис лишаємо поруч, щоб його можна було врятувати */ try { store.setItem(KEY + '.bad', store.getItem(KEY)); } catch { } } db.s = S.refresh(S.normalize(raw, db.today), db.today); }
export function save() { try { store.setItem(KEY, JSON.stringify(db.s)); db.canSave = true; } catch { if (db.canSave) toast('Не вдалося зберегти: на телефоні мало місця'); db.canSave = false; } }

// Кожна зміна: рахуємо бали, зберігаємо, показуємо, що прибуло, й оновлюємо острів.
export function commit(f, { quiet = false } = {}) {
  const s = db.s, xp = S.totalXP(s), lv = S.levelOf(xp).level, ch = S.chestState(s, db.today); const out = f?.(s); S.refresh(s, db.today); save(); const now = S.totalXP(s), l2 = S.levelOf(now).level;
  if (now > xp && !quiet) toast(`+${now - xp} ${icon.coin}`, 'gain'); render();
  if (l2 > lv) setTimeout(() => { boom(); toast(`🎉 Рівень ${l2}!`, 'gain'); db.isle?.hop(); }, 500); else if (ch === 'closed' && S.chestState(s, db.today) === 'ready') setTimeout(() => { boom(); toast('🎁 Усі квести зроблено! Скриня чекає'); }, 600);
  return out;
}

// ---------- Малювання. Змінюється лише те, що справді змінилося: поля не гублять курсор, а смужки рухаються плавно.
function patch(a, b) {
  if (a.nodeType === 3) { if (a.data !== b.data) a.data = b.data; return; }
  for (const { name } of [...a.attributes]) if (!b.hasAttribute(name) && name !== 'data-keep') a.removeAttribute(name);
  for (const { name, value } of [...b.attributes]) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
  if (a.dataset.keep !== undefined || a.nodeName === 'TEXTAREA') return; kids(a, b);
}
function kids(a, b) {
  const old = [...a.childNodes], byKey = new Map(old.filter(n => n.dataset?.k).map(n => [n.dataset.k, n])); let at = a.firstChild;
  for (const n of [...b.childNodes]) {
    const k = n.dataset?.k; let m = k ? byKey.get(k) : at; if (!k) while (m && m.dataset?.k) m = m.nextSibling;
    if (m && m.nodeType === n.nodeType && m.nodeName === n.nodeName && (m.dataset?.k || '') === (k || '')) { if (m !== at) a.insertBefore(m, at); patch(m, n); at = m.nextSibling; } else a.insertBefore(n, at);
  }
  while (at) { const n = at.nextSibling; at.remove(); at = n; }
}
export function put(el, html) { const t = document.createElement('template'); t.innerHTML = html; kids(el, t.content); }
export const hooks = { render() { } }; export const render = () => hooks.render();

// ---------- Аркуші
export const sheets = []; let pushed = false;
export function open(view, { full = false, see = false, tall = false, tab = db.tab, close = null, locked = false, label = '' } = {}, data = {}) {
  const el = document.createElement('div'); el.className = `sheet${full ? ' full' : ''}${see ? ' see' : ''}${tall ? ' tall' : ''}`; el.dataset.tab = tab; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); if (label) el.setAttribute('aria-label', label);
  el.innerHTML = `<div class="scrim"${locked ? '' : ' data-act="close"'}></div><div class="body" tabindex="-1"></div>`; const x = { el, view, close, locked, full, see, from: document.activeElement, ...data }; sheets.push(x); $('#layer').append(el); draw(x); el.lastChild.focus({ preventScroll: true }); $('#app').inert = true; for (const y of sheets.slice(0, -1)) y.el.inert = true;
  if (!pushed) { pushed = true; try { history.pushState({ sheet: 1 }, ''); } catch { } } hooks.camera?.(); return x;
}
const draw = x => put(x.el.lastChild, x.view());
export const drawSheets = () => { sheets.forEach(draw); hooks.resized?.(); };
export function close(x = sheets.at(-1)) {
  const i = sheets.indexOf(x); if (i < 0) return; sheets.splice(i, 1); x.el.inert = true; x.el.style.pointerEvents = 'none'; const b = x.el.lastChild, done = () => x.el.remove(); x.el.firstChild.style.cssText = 'opacity:0;transition:opacity .25s';
  if (calm()) done(); else b.animate([{ transform: getComputedStyle(b).transform }, { transform: 'translateY(105%)' }], { duration: 260, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'forwards' }).onfinish = done;
  if (sheets.length) sheets.at(-1).el.inert = false; else $('#app').inert = false; x.close?.(); x.from?.isConnected && x.from.focus?.({ preventScroll: true }); render(); hooks.camera?.();
}
export const closeAll = () => { while (sheets.length) close(); };
addEventListener('popstate', () => { pushed = false; const x = sheets.at(-1); if (x && !x.locked) close(x); if (sheets.length) { pushed = true; history.pushState({ sheet: 1 }, ''); } });
export const head = (t, extra = '') => `<div class="head"><h2 class="grow">${t}</h2>${extra}<button class="round" data-act="close" aria-label="Закрити">${icon.close}</button></div>`;
export function ask(title, text, yes, act, bad = true) { const x = open(() => `${head(esc(title))}<div class="in"><p>${esc(text)}</p></div><div class="foot"><button class="btn wide${bad ? ' plain bad' : ''}" data-act="yes">${esc(yes)}</button><button class="btn wide" data-act="close">Ні, лишити</button></div>`, { label: title }); x.yes = act; }

// ---------- Дії: data-act="назва" data-x="що саме"
export const on = { close: () => close(), yes: () => { const x = sheets.at(-1); close(x); x.yes?.(); } };
addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b || b.disabled) return; const f = on[b.dataset.act]; if (f) f(b.dataset.x, b, e); });
addEventListener('submit', e => { e.preventDefault(); const f = on[e.target.dataset.do]; if (f) f(Object.fromEntries(new FormData(e.target)), e.target); });
addEventListener('input', e => { const f = on[e.target.dataset.type]; if (f) f(e.target.value, e.target); });
addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches?.('[data-blur]')) { e.preventDefault(); e.target.blur(); return; } const x = sheets.at(-1); if (e.key === 'Escape' && x && !x.locked) close(x); });

// ---------- Підказки й конфеті
export function toast(html, kind = '', act) {
  const t = document.createElement('div'); t.className = kind; t.innerHTML = html; if (act) { const b = document.createElement('button'); b.textContent = act[0]; b.onclick = () => { t.remove(); act[1](); }; t.append(b); }
  const box = $('#toast'); while (box.children.length > 1) box.firstChild.remove(); box.append(t); setTimeout(() => { t.classList.add('bye'); setTimeout(() => t.remove(), 320); }, act ? 5000 : 2300);
}
export function boom() {
  if (calm()) return; const box = $('#boom'), c = ['#ffc93c', '#ff7a59', '#5b4cf0', '#22c07a', '#3aa8ee', '#ff8ab8'], W = innerWidth, H = innerHeight;
  for (let i = 0; i < 46; i++) { const p = document.createElement('i'), a = Math.random() * Math.PI * 2, r = (.2 + Math.random() * .8) * Math.min(W, 520) * .6, x = W / 2 + Math.cos(a) * r, y = H * .36 + Math.sin(a) * r * .8; p.style.background = c[i % 6]; p.style.left = p.style.top = 0; box.append(p); p.animate([{ transform: `translate(${W / 2}px,${H * .36}px) scale(.3)` }, { transform: `translate(${x}px,${y}px) rotate(${a * 200}deg)`, offset: .35, easing: 'ease-in' }, { transform: `translate(${x + Math.cos(a) * 30}px,${y + H * .55}px) rotate(${a * 500}deg)`, opacity: .2 }], { duration: 1500 + Math.random() * 900, easing: 'cubic-bezier(.1,.8,.3,1)' }).onfinish = () => p.remove(); }
}

// ---------- Вимова
let voice; const voices = () => { const v = speechSynthesis.getVoices().filter(x => x.lang.startsWith('en')); voice = v.find(x => /Samantha|Google US|Ava|Allison/.test(x.name)) || v.find(x => x.lang === 'en-US') || v[0]; };
export const canSay = 'speechSynthesis' in window; if (canSay) { voices(); speechSynthesis.addEventListener?.('voiceschanged', voices); }
export function say(t) { if (!canSay) return; speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'en-US'; if (voice) u.voice = voice; u.rate = .92; speechSynthesis.speak(u); }
