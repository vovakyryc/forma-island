import test from 'node:test'; import a from 'node:assert/strict';
import * as S from '../js/store.js'; import { PACKS, SHOP, DISHES, PROGRAMS } from '../js/data.js';
const D = '2026-12-30', at = (h = 12) => new Date(2026, 11, 30, h), mk = f => { const s = S.fresh(D); f?.(s); return S.refresh(s, D); };
const set = (e, w = 0, r = 10) => ({ e, w, r }), xp = s => S.totalXP(s);

test('дні: перехід через рік, літній час, високосний', () => {
  a.equal(S.addDays('2026-12-31', 1), '2027-01-01'); a.equal(S.addDays('2028-02-28', 1), '2028-02-29'); a.equal(S.addDays('2027-03-28', 1), '2027-03-29'); a.equal(S.addDays('2027-10-31', -1), '2027-10-30'); a.equal(S.weekday(D), 3);
});
test('рівні', () => { a.deepEqual([0, 99, 100, 299, 300].map(x => S.levelOf(x).level), [1, 1, 2, 2, 3]); a.deepEqual(S.levelOf(150), { level: 2, into: 50, span: 200 }); });
test('множина', () => { a.deepEqual([1, 2, 5, 11, 21, 112].map(n => S.plural(n, 'слово', 'слова', 'слів')), ['слово', 'слова', 'слів', 'слів', 'слово', 'слів']); });
test('тренування дає 40 лише від трьох підходів і не двічі', () => {
  const s = mk(s => s.sessions.push({ d: D, title: 'x', sets: [set('a'), set('a')] })); a.equal(xp(s), 0); s.sessions[0].sets.push(set('a')); S.refresh(s, D); S.refresh(s, D); a.equal(xp(s), 40); s.sessions = []; S.refresh(s, D); a.equal(xp(s), 0);
});
test('їжа, вода', () => {
  const s = mk(s => { s.meals.push({ id: '1', d: D, type: 'lunch', name: 'Борщ', kcal: 1, p: 0, f: 0, c: 0 }, { id: '2', d: D, type: 'lunch', name: 'Хліб', kcal: 1, p: 0, f: 0, c: 0 }, { id: '3', d: D, type: 'snack', name: 'Банан', kcal: 1, p: 0, f: 0, c: 0 }); s.water[D] = 2000; }); a.equal(xp(s), 15);
  s.water[D] = 1750; S.refresh(s, D); a.equal(xp(s), 5);
});
test('година навчання: 5 за предмет і 10 за всю, назад забирає', () => {
  const s = mk(s => { s.studyLog[D] = [...s.study.subjects]; }); a.equal(xp(s), 30); s.studyLog[D] = ['Історія']; S.refresh(s, D); a.equal(xp(s), 5);
});
test('домашнє: не більше п’яти на день, видалене зроблене бал лишає, повернуте — забирає', () => {
  const s = mk(s => { for (let i = 0; i < 7; i++) s.homework.push({ id: 'h' + i, subject: '', text: 'x', due: D, doneOn: D }); }); a.equal(xp(s), 75);
  s.homework.shift(); S.refresh(s, D); a.equal(xp(s), 75); const x = s.homework.find(h => S.hasXP(s, `homework|${D}|${h.id}`)); x.doneOn = null; S.refresh(s, D); a.equal(xp(s), 75, 'звільнене місце займає шосте'); for (const h of s.homework) h.doneOn = null; S.refresh(s, D); a.equal(xp(s), 15);
});
test('квести: день відпочинку без тренування, вимкнений розділ зникає', () => {
  const s = mk(); a.ok(S.quests(s, D).some(q => q.id === 'workout')); a.ok(!S.quests(s, S.addDays(D, 1)).some(q => q.id === 'workout')); s.sections.food = false; s.sections.gym = false; a.deepEqual(S.quests(s, D).map(q => q.id), ['study']);
});
test('скриня: лише коли все зроблено, один раз', () => {
  const s = mk(s => { s.sections = { gym: false, school: true, food: false, words: false }; }); a.equal(S.chestState(s, D), 'closed'); a.equal(S.openChest(s, D), false); s.studyLog[D] = [...s.study.subjects]; S.refresh(s, D); a.equal(S.chestState(s, D), 'ready'); a.ok(S.openChest(s, D)); a.ok(!S.openChest(s, D)); a.equal(xp(s), 55); a.equal(S.chestState(s, D), 'opened');
});
test('без квестів скриня не відкривається', () => { const s = mk(s => { s.sections = { gym: false, school: false, food: false, words: false }; }); a.equal(S.chestState(s, D), 'closed'); });
test('магазин: монети, рівень, повторна покупка', () => {
  const s = mk(); a.equal(S.coins(s), 60); a.deepEqual(S.buy(s, 'tent', D), { ok: false, why: 'coins', missing: 10 }); a.ok(S.buy(s, 'campfire', D).ok); a.equal(S.coins(s), 20); a.equal(S.buy(s, 'campfire', D).why, 'owned'); a.deepEqual(S.buy(s, 'dragon', D), { ok: false, why: 'level', level: 7 }); a.equal(S.buy(s, 'нема', D).ok, false);
  a.ok(S.inUse(s, 'campfire')); S.use(s, 'campfire', false); a.ok(!S.inUse(s, 'campfire')); a.deepEqual(S.islandState(s, at()).items, []); S.use(s, 'crown', true); a.equal(s.island.head, null);
});
test('покупка не знижує рівень', () => { const s = mk(s => { s.xp.push({ k: 'a', p: 320, d: D }); }); S.buy(s, 'autumn', D); a.equal(S.levelOf(xp(s)).level, 3); a.equal(S.activeLook(s), 'autumn'); S.use(s, 'auto', true); a.equal(S.activeLook(s), 'auto'); });
test('серія днів', () => { const s = mk(s => { for (const n of [0, -1, -2, -4]) s.xp.push({ k: 'x' + n, p: 1, d: S.addDays(D, n) }); }); a.equal(S.streak(s, D), 3); a.equal(S.streak(s, S.addDays(D, 1)), 3); a.equal(S.streak(s, S.addDays(D, 2)), 0); });
test('слова: набір ділиться на порції по 10, повтор за інтервалом, бали коли все', () => {
  const s = mk(); a.equal(S.addPack(s, 'travel', D), 20); a.equal(S.addPack(s, 'travel', D), 0); a.equal(S.dueCards(s, D).length, 10); const q = S.dueCards(s, D); S.review(s, q[0].id, false, D); a.equal(S.dueCards(s, D).length, 10);
  for (const c of S.dueCards(s, D)) S.review(s, c.id, true, D); a.equal(S.dueCards(s, D).length, 0); a.ok(S.hasXP(s, 'cards|' + D)); a.equal(q[0].due, S.addDays(D, 1)); a.equal(S.dueCards(s, S.addDays(D, 1)).length, 20); a.equal(S.decks(s)[0].known, 10); S.review(s, q[0].id, true, S.addDays(D, 1)); a.equal(q[0].due, S.addDays(D, 4));
});
test('пари слів із тексту', () => a.deepEqual(S.parsePairs('cat — кіт\npush-up - віджимання\n\nбез перекладу\ndog=пес'), [['cat', 'кіт'], ['push-up', 'віджимання'], ['dog', 'пес']]));
test('гра: правильна відповідь є завжди, хибні не повторюють її', () => {
  for (const p of PACKS) { const q = S.makeQuiz(p.words.map(([front, back]) => ({ front, back }))); a.equal(q.length, 10); for (const x of q) { a.equal(new Set(x.options).size, 4); const w = p.words.find(z => z[0] === x.word); a.equal(x.options[x.answer], x.rev ? w[0] : w[1]); } } a.deepEqual(S.makeQuiz([{ front: 'a', back: 'б' }]), []);
});
test('бали за гру: вісім з десяти, раз на день', () => { const s = mk(); a.ok(!S.finishQuiz(s, 7, 10, D)); a.ok(S.finishQuiz(s, 8, 10, D)); a.ok(!S.finishQuiz(s, 10, 10, D)); });
test('поживність', () => a.deepEqual(S.macros(DISHES[0], 350), { kcal: 172, p: 3.9, f: 7.7, c: 21 }));
test('справи: щоденні, разові, перенесені, межа балів', () => {
  const y = S.addDays(D, -1), s = mk(s => { s.tasks.push({ id: 'a', text: 'щодня', daily: true, d: y, done: [y] }, { id: 'b', text: 'разова вчора зроблена', daily: false, d: y, done: [y] }, { id: 'c', text: 'разова лишилась', daily: false, d: y, done: [] }); }); a.deepEqual(S.tasksOn(s, D).map(t => t.id), ['a', 'c']); a.equal(xp(s), 20);
  for (let i = 0; i < 8; i++) s.tasks.push({ id: 't' + i, text: 'x', daily: false, d: D, done: [D] }); S.refresh(s, D); a.equal(s.xp.filter(e => e.d === D).length, 5);
});
test('розклад тренувань', () => { const s = mk(); a.equal(S.workoutFor(s, D).title, PROGRAMS.home[1].title); s.gym.weekdays = [1, 2, 3, 4, 5]; a.equal(S.workoutFor(s, S.addDays(D, 1)).index, 0); s.gym.weekdays = []; a.equal(S.nextWorkout(s, D), null); });
test('стан острова: пора доби, сад, ліс', () => {
  const s = mk(s => { s.sessions.push({ d: D, title: '', sets: [set('a'), set('a'), set('a')] }); s.meals.push({ id: '1', d: D, type: 'lunch', name: 'x', kcal: 1, p: 0, f: 0, c: 0 }); }); const i = S.islandState(s, at()); a.equal(i.hour, 'day'); a.equal(i.trees, 1); a.equal(i.crops, 5); a.ok(i.trained); a.equal(S.islandState(s, at(18)).hour, 'evening'); a.equal(S.islandState(s, at(2)).hour, 'night'); a.equal(S.islandState(s, at(), true).hour, 'night');
});
test('чужий або зіпсований файл не ламає дані', () => {
  for (const bad of [null, 5, 'x', [], {}, { xp: 'ні', meals: [{ d: 1 }, null], cards: [{}], gym: null, island: [], goals: { water: 'a' }, tasks: [3], water: { x: 1 }, sessions: [null], active: { d: 'x' }, homework: [{ text: 5 }], study: { subjects: [1, 'Фізика'] } }]) { const s = S.normalize(bad, D); S.refresh(s, D); S.quests(s, D); S.islandState(s, at()); a.equal(s.goals.water, 2000); a.ok(s.gym.program.length === 3); }
  const s = mk(s => { s.name = 'Тест'; s.ready = true; s.gym.place = 'gym'; s.gym.program = structuredClone(PROGRAMS.gym); s.lessons = { 1: ['Алгебра'] }; s.active = { d: D, title: 'x', emoji: '💪', list: [{ name: 'Планка', sets: 3, reps: 30, unit: 'с' }], sets: [set('Планка', 0, 30)], start: 1, at: 0 }; S.addPack(s, 'food', D); S.buy(s, 'cap', D); }); a.deepEqual(S.normalize(JSON.parse(JSON.stringify(s)), D), s);
});
test('дані з рідного застосунку на місці', () => { a.equal(PACKS.length, 10); a.ok(PACKS.every(p => p.words.length === 20)); a.equal(DISHES.length, 42); a.equal(SHOP.length, 27); });

test('підроблена копія не проносить код сторінки', () => {
  const X = '"><img src=x onerror=1>', d = '2026-12-30', set = { e: 'Присідання', w: X, r: X };
  const s = S.normalize({ v: 1, xp: [], meals: [{ id: X, d, type: 'lunch', name: 'Борщ', emoji: X, kcal: X }], cards: [{ id: X, deck: 'a', front: 'a', back: 'b', emoji: X }], homework: [{ id: X, text: 'a' }], tasks: [{ id: X, text: 'a' }],
    gym: { program: [{ title: 'День', emoji: X, list: [{ name: 'a', sets: X, reps: 5 }, { name: 'б', sets: 3, reps: 5, unit: X }] }] }, sessions: [{ d, title: 'a', min: 5, sets: [set, { e: 'a', w: 10, r: 5 }] }],
    active: { d, title: 'a', emoji: X, at: 99, list: [{ name: 'a', sets: 3, reps: X }, { name: 'б', sets: 3, reps: 8 }], sets: [set] } }, d);
  const bad = []; (function walk(o, path) { for (const k in o) { const v = o[k]; if (typeof v === 'string' && /[<>"]/.test(v)) bad.push(path + k); else if (v && typeof v === 'object') walk(v, path + k + '.'); } })(s, '');
  a.deepEqual(bad, []); a.equal(s.sessions[0].sets.length, 1); a.equal(s.active.sets.length, 0); a.equal(s.active.list.length, 1); a.equal(s.active.at, 0); a.equal(s.gym.program[0].list.length, 1);
});
test('звичайна копія після читання не змінюється', () => {
  const s = S.fresh('2026-12-30'); s.meals.push({ id: S.uid(), d: '2026-12-30', type: 'lunch', name: 'Борщ', emoji: '🍲', grams: 350, kcal: 172, p: 6, f: 7, c: 20 }); s.sessions.push({ d: '2026-12-30', title: 'Ноги', min: 20, sets: [{ e: 'Присідання', w: 0, r: 12 }] });
  a.deepEqual(S.normalize(JSON.parse(JSON.stringify(s)), '2026-12-30'), s);
});
