// Дані й правила. Без екрана: усе тут перевіряється тестами в tests/store.test.mjs.
import { PACKS, DISHES, SHOP, STUDY_BANK, STUDY_ANY, PROGRAMS } from './data.js';

export const RULES = { task: 10, maxTasks: 5, workout: 40, minSets: 3, homework: 15, maxHomework: 5, meal: 5, water: 10, cards: 10, quiz: 5, study: 5, studyAll: 10, chest: 25, welcome: 60 };
export const MEALS = [['breakfast', 'Сніданок', '🍳'], ['lunch', 'Обід', '🍲'], ['dinner', 'Вечеря', '🍽️'], ['snack', 'Перекус', '🍎']];
export const SECTIONS = { gym: 'Зал', school: 'Школа', food: 'Їжа', words: 'Мова' };
export const INTERVALS = [0, 1, 3, 7, 16, 35];
export const WEEK = ['Нд', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];

// ---------- Дні у вигляді «2026-12-30» за місцевим часом
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const toDate = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (k, n) => { const d = toDate(k); d.setDate(d.getDate() + n); return dayKey(d); };
export const weekday = k => toDate(k).getDay();
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
export const plural = (n, one, few, many) => { const a = Math.abs(n) % 100, b = a % 10; return a > 10 && a < 20 ? many : b === 1 ? one : b > 1 && b < 5 ? few : many; };
const num = k => { const [y, m, d] = k.split('-').map(Number); return y * 372 + m * 31 + d; };

export const fresh = today => ({
  v: 1, name: '', since: today, ready: false, sections: { gym: true, school: true, food: true, words: true },
  xp: [], purchases: [], island: { look: 'auto', hidden: [], head: null, body: null },
  goals: { kcal: 2200, p: 100, f: 75, c: 280, water: 2000 },
  gym: { place: 'home', weekdays: [1, 3, 5], program: structuredClone(PROGRAMS.home) }, sessions: [], active: null,
  study: { on: true, subjects: ['Математика', 'Англійська мова', 'Історія', 'Українська мова'], minutes: 15 }, studyLog: {}, homework: [], lessons: {},
  meals: [], water: {}, cards: [], tasks: [], timer: null, theme: 'auto', backup: null
});

// Приводить збережене чи імпортоване до правильного вигляду: чужий або зіпсований файл не ламає застосунок.
export function normalize(raw, today) {
  const a = fresh(today); if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return a;
  const pick = (d, r) => { for (const k in d) { const v = r?.[k]; if (v === undefined || v === null) continue; if (Array.isArray(d[k])) { if (Array.isArray(v)) d[k] = v; } else if (d[k] !== null && typeof d[k] === 'object') { if (typeof v === 'object' && !Array.isArray(v)) d[k] = Object.keys(d[k]).length ? pick(d[k], v) : v; } else if (d[k] === null || typeof v === typeof d[k]) d[k] = v; } return d; };
  pick(a, raw); const isDay = d => /^\d{4}-\d\d-\d\d$/.test(d), str = v => typeof v === 'string', n = v => Number.isFinite(v);
  a.name = a.name.slice(0, 40); if (!isDay(a.since)) a.since = today;
  a.xp = a.xp.filter(e => e && str(e.k) && n(e.p) && isDay(e.d)); a.purchases = a.purchases.filter(p => p && SHOP.some(i => i.id === p.id) && n(p.price));
  a.meals = a.meals.filter(m => m && isDay(m.d) && str(m.name) && MEALS.some(t => t[0] === m.type)).map(m => ({ ...m, id: String(m.id || uid()), kcal: +m.kcal || 0, p: +m.p || 0, f: +m.f || 0, c: +m.c || 0, grams: +m.grams || 0, emoji: str(m.emoji) ? m.emoji : '🍽️' }));
  a.cards = a.cards.filter(c => c && str(c.front) && str(c.back) && str(c.deck)).map(c => ({ ...c, id: String(c.id || uid()), box: Math.min(5, Math.max(0, c.box | 0)), due: isDay(c.due) ? c.due : today }));
  a.homework = a.homework.filter(h => h && str(h.text)).map(h => ({ ...h, id: String(h.id || uid()), subject: str(h.subject) ? h.subject : '', due: isDay(h.due) ? h.due : today, doneOn: isDay(h.doneOn) ? h.doneOn : null }));
  a.tasks = a.tasks.filter(t => t && str(t.text)).map(t => ({ id: String(t.id || uid()), text: t.text, daily: !!t.daily, d: isDay(t.d) ? t.d : today, done: Array.isArray(t.done) ? t.done.filter(isDay) : [] }));
  const exOk = e => e && str(e.name) && n(e.sets) && n(e.reps), plan = a.gym.program.filter(d => d && str(d.title) && Array.isArray(d.list)).map(d => ({ title: d.title, emoji: str(d.emoji) ? d.emoji : '💪', list: d.list.filter(exOk) }));
  a.gym.program = plan.length ? plan : structuredClone(PROGRAMS.home); a.gym.weekdays = [...new Set(a.gym.weekdays.filter(w => Number.isInteger(w) && w >= 0 && w < 7))].sort((x, y) => (x || 7) - (y || 7));
  a.sessions = a.sessions.filter(s => s && isDay(s.d) && Array.isArray(s.sets)); a.active = raw.active && typeof raw.active === 'object' ? raw.active : null; if (a.active && !(isDay(a.active.d) && Array.isArray(a.active.sets) && Array.isArray(a.active.list))) a.active = null;
  if (a.timer && !(str(a.timer.subject) && n(a.timer.end))) a.timer = null; if (!['auto', 'light', 'dark'].includes(a.theme)) a.theme = 'auto'; if (!isDay(a.backup)) a.backup = null;
  a.study.subjects = a.study.subjects.filter(str); for (const k in a.water) if (!isDay(k) || !n(a.water[k])) delete a.water[k]; for (const k in a.studyLog) if (!isDay(k) || !Array.isArray(a.studyLog[k])) delete a.studyLog[k];
  for (const k in a.lessons) if (!Array.isArray(a.lessons[k])) delete a.lessons[k]; else a.lessons[k] = a.lessons[k].filter(str);
  // Файл копії могла змінити чужа людина: у номерах записів і значках не лишаємо нічого, що може стати кодом сторінки.
  const setOk = q => q && str(q.e) && n(q.w) && n(q.r), clean = l => l.filter(setOk).map(q => ({ ...q, w: +q.w, r: +q.r }));
  a.sessions = a.sessions.map(s => ({ ...s, sets: clean(s.sets) })); if (a.active) { a.active.sets = clean(a.active.sets); a.active.list = a.active.list.filter(exOk); if (!a.active.list.length) a.active = null; else a.active.at = Math.min(a.active.list.length - 1, Math.max(0, a.active.at | 0)); }
  const scrub = (o, deep = 0) => { if (!o || typeof o !== 'object' || deep > 8) return; for (const k in o) { const v = o[k]; if (k === 'id' && v != null && !/^[\w-]{1,40}$/.test(v)) o[k] = uid(); else if ((k === 'emoji' || k === 'unit') && v != null) o[k] = str(v) ? v.replace(/[<>&"'`]/g, '').slice(0, 16) : ''; else scrub(v, deep + 1); } }; scrub(a);
  return a;
}

// ---------- Рівень і монети
export const need = l => 50 * l * (l - 1);
export const totalXP = s => s.xp.reduce((a, e) => a + e.p, 0);
export function levelOf(xp) { let l = 1; while (need(l + 1) <= Math.max(0, xp)) l++; return { level: l, into: Math.max(0, xp) - need(l), span: need(l + 1) - need(l) }; }
export const coins = s => Math.max(0, RULES.welcome + totalXP(s) - s.purchases.reduce((a, p) => a + p.price, 0));
export const hasXP = (s, k) => s.xp.some(e => e.k === k);
const reward = (s, k, on, p, d) => { const i = s.xp.findIndex(e => e.k === k); if (on && i < 0) s.xp.push({ k, p, d }); if (!on && i >= 0) s.xp.splice(i, 1); };
export function streak(s, today) { const days = new Set(s.xp.map(e => e.d)); let d = days.has(today) ? today : addDays(today, -1), n = 0; while (days.has(d)) { n++; d = addDays(d, -1); } return n; }

// Бали завжди відповідають записам: зроблене додає, скасоване забирає, двічі не нараховується.
export function refresh(s, today) {
  for (const d of [addDays(today, -1), today]) {
    reward(s, 'workout|' + d, s.sessions.some(x => x.d === d && x.sets.length >= RULES.minSets), RULES.workout, d);
    const eaten = new Set(s.meals.filter(m => m.d === d).map(m => m.type)); for (const [t] of MEALS.slice(0, 3)) reward(s, `meal|${d}|${t}`, eaten.has(t), RULES.meal, d);
    reward(s, 'water|' + d, s.goals.water > 0 && (s.water[d] || 0) >= s.goals.water, RULES.water, d);
    const did = s.studyLog[d] || []; for (const x of new Set([...did, ...s.xp.filter(e => e.k.startsWith('study|' + d)).map(e => e.k.split('|')[2])])) reward(s, `study|${d}|${x}`, did.includes(x), RULES.study, d);
    reward(s, 'studyall|' + d, s.study.subjects.length > 0 && s.study.subjects.every(x => did.includes(x)), RULES.studyAll, d);
    capped(s, 'task', d, s.tasks.filter(t => t.done.includes(d)).map(t => t.id), RULES.task, RULES.maxTasks);
    capped(s, 'homework', d, s.homework.filter(h => h.doneOn === d).map(h => h.id), RULES.homework, RULES.maxHomework);
  }
  return s;
}
function capped(s, kind, d, ids, points, limit) {
  const pre = `${kind}|${d}|`; for (const e of [...s.xp]) if (e.k.startsWith(pre) && !ids.includes(e.k.slice(pre.length))) { const id = e.k.slice(pre.length), gone = !(kind === 'task' ? s.tasks : s.homework).some(x => x.id === id); if (!gone) reward(s, e.k, false, 0, d); }
  for (const id of ids) if (s.xp.filter(e => e.k.startsWith(pre)).length < limit) reward(s, pre + id, true, points, d);
}

// ---------- Квести дня
export const workoutFor = (s, d) => { const i = s.gym.weekdays.indexOf(weekday(d)); return i < 0 || !s.gym.program.length ? null : { index: i % s.gym.program.length, ...s.gym.program[i % s.gym.program.length] }; };
export const nextWorkout = (s, d) => { for (let i = 0; i < 8; i++) { const k = addDays(d, i), w = workoutFor(s, k); if (w && !(i === 0 && hasXP(s, 'workout|' + k))) return { ...w, d: k, days: i }; } return null; };
export const homeworkToday = (s, d) => { const lim = addDays(d, 1), open = s.homework.filter(h => !h.doneOn && h.due <= lim).length, done = s.homework.filter(h => h.doneOn === d).length; return { done, goal: open + done }; };
export const dueCards = (s, d) => s.cards.filter(c => c.due <= d).sort((a, b) => a.due < b.due ? -1 : a.due > b.due ? 1 : 0);
export const tasksOn = (s, d) => s.tasks.filter(t => t.daily ? t.d <= d : t.d === d || (t.d < d && (!t.done.length || t.done.includes(d))));
export function quests(s, d) {
  const q = [], on = s.sections, w = workoutFor(s, d), trained = hasXP(s, 'workout|' + d);
  if (on.gym && (w || trained)) q.push({ id: 'workout', tab: 'gym', icon: '🏋️', title: w ? w.title : 'Тренування', done: trained ? 1 : 0, goal: 1, points: RULES.workout });
  if (on.school) {
    if (s.study.on && s.study.subjects.length) q.push({ id: 'study', tab: 'school', icon: '⏱️', title: 'Година навчання', done: s.study.subjects.filter(x => (s.studyLog[d] || []).includes(x)).length, goal: s.study.subjects.length, points: s.study.subjects.length * RULES.study + RULES.studyAll });
    const h = homeworkToday(s, d); if (h.goal) q.push({ id: 'homework', tab: 'school', icon: '📚', title: 'Домашнє завдання', ...h, points: Math.min(h.goal, RULES.maxHomework) * RULES.homework });
  }
  if (on.words) { const due = dueCards(s, d).length, got = hasXP(s, 'cards|' + d); if (due || got) q.push({ id: 'cards', tab: 'words', icon: '🗣️', title: 'Повторити слова', done: due ? 0 : 1, goal: 1, left: due, points: RULES.cards }); }
  if (on.food) {
    const eaten = new Set(s.meals.filter(m => m.d === d).map(m => m.type)); q.push({ id: 'meals', tab: 'food', icon: '🥗', title: 'Записати їжу', done: MEALS.slice(0, 3).filter(([t]) => eaten.has(t)).length, goal: 3, points: RULES.meal * 3 });
    if (s.goals.water > 0) q.push({ id: 'water', tab: 'food', icon: '💧', title: 'Випити воду', done: Math.min(s.goals.water, s.water[d] || 0), goal: s.goals.water, unit: 'мл', points: RULES.water });
  }
  const t = tasksOn(s, d); if (t.length) q.push({ id: 'tasks', tab: 'home', icon: '✅', title: 'Мої справи', done: t.filter(x => x.done.includes(d)).length, goal: t.length, points: Math.min(t.length, RULES.maxTasks) * RULES.task });
  return q.map(x => ({ ...x, ok: x.done >= x.goal }));
}
export const chestState = (s, d) => { if (hasXP(s, 'chest|' + d)) return 'opened'; const q = quests(s, d); return q.length && q.every(x => x.ok) ? 'ready' : 'closed'; };
export function openChest(s, d) { if (chestState(s, d) !== 'ready') return false; reward(s, 'chest|' + d, true, RULES.chest, d); return true; }

// ---------- Магазин
export const LOOKS = ['auto', 'summer'];
export const item = id => SHOP.find(i => i.id === id);
export const owns = (s, id) => LOOKS.includes(id) || s.purchases.some(p => p.id === id);
export const activeLook = s => owns(s, s.island.look) ? s.island.look : 'auto';
export function inUse(s, id) { if (LOOKS.includes(id)) return activeLook(s) === id; const i = item(id); if (!i || !owns(s, id)) return false; return i.kind === 'wear' ? s.island[i.slot] === id : i.kind === 'look' ? s.island.look === id : !s.island.hidden.includes(id); }
export function use(s, id, on) {
  if (!owns(s, id)) return; if (LOOKS.includes(id)) { s.island.look = id; return; } const i = item(id);
  if (i.kind === 'wear') s.island[i.slot] = on ? id : null; else if (i.kind === 'look') s.island.look = on ? id : 'auto'; else { s.island.hidden = s.island.hidden.filter(x => x !== id); if (!on) s.island.hidden.push(id); }
}
export function buy(s, id, d) {
  const i = item(id); if (!i || owns(s, id)) return { ok: false, why: 'owned' }; const l = levelOf(totalXP(s)).level; if (l < i.level) return { ok: false, why: 'level', level: i.level };
  if (coins(s) < i.price) return { ok: false, why: 'coins', missing: i.price - coins(s) }; s.purchases.push({ id, price: i.price, d }); use(s, id, true); return { ok: true };
}

// ---------- Слова
export const isKnown = c => !!c.learnedOn || c.box > 0;
export const decks = s => { const m = new Map(); for (const c of s.cards) { if (!m.has(c.deck)) m.set(c.deck, []); m.get(c.deck).push(c); } return [...m].map(([title, cards]) => ({ title, cards, known: cards.filter(isKnown).length, pack: PACKS.find(p => p.title === title) })); };
export function addCards(s, deck, pairs, d) {
  const norm = x => x.trim().toLowerCase(), have = new Set(s.cards.filter(c => c.deck === deck).map(c => norm(c.front))); let n = 0;
  for (const [front, back] of pairs) { if (!front?.trim() || !back?.trim() || have.has(norm(front))) continue; have.add(norm(front)); s.cards.push({ id: uid(), deck, front: front.trim().slice(0, 120), back: back.trim().slice(0, 200), box: 0, due: d, learnedOn: null }); n++; } return n;
}
export const parsePairs = text => text.split('\n').map(l => { const m = l.trim().match(/^(.+?)\s*(?:\s[—–-]\s|\t|=|:|;)\s*(.+)$/); return m ? [m[1].trim(), m[2].trim()] : null; }).filter(Boolean);
// Порція на день: повторення всі, а нових слів — небагато, щоб набір не лякав.
export const NEW_PER_DAY = 10;
export function review(s, id, knew, d) {
  const c = s.cards.find(x => x.id === id); if (!c) return; c.box = knew ? Math.min(c.box + 1, INTERVALS.length - 1) : 0; if (knew && !c.learnedOn) c.learnedOn = d; c.due = knew ? addDays(d, INTERVALS[c.box]) : d;
  if (!dueCards(s, d).length) reward(s, 'cards|' + d, true, RULES.cards, d);
}
export function addPack(s, id, d) { const p = PACKS.find(x => x.id === id); if (!p) return 0; const n = addCards(s, p.title, p.words, d), mine = s.cards.filter(c => c.deck === p.title && !isKnown(c) && c.due === d); mine.forEach((c, i) => { c.due = addDays(d, Math.floor(i / NEW_PER_DAY)); }); return n; }
export const wordOfDay = d => { const i = num(d) * 37, pack = PACKS[i % PACKS.length], w = pack.words[Math.floor(i / PACKS.length) % pack.words.length]; return { front: w[0], back: w[1], pack }; };
export const shuffle = (a, rnd = Math.random) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export function makeQuiz(cards, count = 10, rnd = Math.random) {
  const backs = [...new Set(cards.map(c => c.back))], fronts = [...new Set(cards.map(c => c.front))]; if (Math.min(backs.length, fronts.length) < 4) return [];
  return shuffle(cards, rnd).slice(0, count).map((c, i) => {
    const rev = i % 3 === 2, right = rev ? c.front : c.back, prompt = rev ? c.back : c.front, same = new Set(cards.filter(x => (rev ? x.back : x.front) === prompt).map(x => rev ? x.front : x.back));
    const options = shuffle([right, ...shuffle((rev ? fronts : backs).filter(x => !same.has(x)), rnd).slice(0, 3)], rnd); return { word: c.front, prompt, options, answer: options.indexOf(right), rev };
  });
}
export function finishQuiz(s, right, total, d) { const k = 'quiz|' + d; if (total < 4 || right * 10 < total * 8 || hasXP(s, k)) return false; reward(s, k, true, RULES.quiz, d); return true; }

// ---------- Їжа
export const macros = (dish, grams) => { const k = Math.max(0, grams) / 100, r = v => Math.round(v * k * 10) / 10; return { kcal: Math.round(dish.kcal * k), p: r(dish.p), f: r(dish.f), c: r(dish.c) }; };
export const eatenOn = (s, d) => s.meals.filter(m => m.d === d).reduce((a, m) => ({ kcal: a.kcal + m.kcal, p: a.p + m.p, f: a.f + m.f, c: a.c + m.c }), { kcal: 0, p: 0, f: 0, c: 0 });
export function recentDishes(s) { const seen = new Set(), out = []; for (let i = s.meals.length - 1; i >= 0 && out.length < 8; i--) { const m = s.meals[i]; if (seen.has(m.name)) continue; seen.add(m.name); out.push(m); } return out; }
export const findDishes = q => { q = q.trim().toLowerCase(); return q ? DISHES.filter(d => d.name.toLowerCase().includes(q)) : DISHES; };

// ---------- Навчання
export function studyTask(subject, d) { const k = subject.toLowerCase(), e = Object.entries(STUDY_BANK).find(([n]) => k.includes(n)), list = e ? e[1] : STUDY_ANY; return list[num(d) % list.length]; }

// ---------- Зал
export const lastSets = (s, name) => { for (let i = s.sessions.length - 1; i >= 0; i--) { const x = s.sessions[i].sets.filter(q => q.e === name); if (x.length) return x; } return []; };
export const best = (s, name) => s.sessions.flatMap(x => x.sets).filter(q => q.e === name && q.w > 0).reduce((a, q) => Math.max(a, q.w), 0);

// ---------- Що зараз на острові
export function islandState(s, now = new Date(), dark = false, forceHour = null) {
  const d = dayKey(now), h = now.getHours(), eaten = s.meals.filter(m => m.d === d).length, due = dueCards(s, d).length, did = s.studyLog[d] || [], hw = homeworkToday(s, d);
  const parts = []; if (s.study.on && s.study.subjects.length) parts.push(s.study.subjects.filter(x => did.includes(x)).length / s.study.subjects.length); if (hw.goal) parts.push(hw.done / hw.goal);
  return {
    look: activeLook(s), month: now.getMonth() + 1, hour: forceHour || (dark ? 'night' : h >= 6 && h < 17 ? 'day' : h >= 17 && h < 21 ? 'evening' : 'night'),
    trained: hasXP(s, 'workout|' + d), flag: parts.length ? parts.reduce((a, b) => a + b, 0) / parts.length : 0, crops: Math.min(20, eaten * 5), water: s.goals.water > 0 ? Math.min(1, (s.water[d] || 0) / s.goals.water) : 0,
    trees: s.sessions.length, flowers: Object.values(s.studyLog).filter(x => x.length).length + s.homework.filter(x => x.doneOn).length + s.xp.filter(e => e.k.startsWith('cards|')).length,
    chest: chestState(s, d), items: s.purchases.map(p => p.id).filter(id => ['decor', 'pet'].includes(item(id).kind) && inUse(s, id)), head: s.island.head && owns(s, s.island.head) ? s.island.head : null, body: s.island.body && owns(s, s.island.body) ? s.island.body : null,
    kiosk: s.sections.words ? { emoji: '💬', color: 0xf0619a, done: !s.cards.length ? 0 : due ? Math.min(.8, s.cards.filter(c => c.due > d).length / s.cards.length) : 1 } : null
  };
}
