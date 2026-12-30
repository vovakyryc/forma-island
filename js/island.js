// Острів: будує сцену зі стану, оживляє зміни, веде камеру й героя.
import { Node, Renderer, box, cone, tube, ball, ico, prism, torus, ribbon, slab, shore, coast, onGrass } from './gl.js';
import { Kit, SPOTS } from './models.js';
import { lookOf, skyOf } from './look.js';
const { sin, cos, PI, hypot, max, min } = Math, S2 = [-1, 1], FOV = 26 * PI / 180;
const ease = v => v < .5 ? 4 * v ** 3 : 1 - (2 - 2 * v) ** 3 / 2, clamp = (v, a = 0, b = 1) => max(a, min(b, v));

export const PLACES = {
  home: [0, 0], gym: [-2.7, -1.2], school: [2.2, -2.1], food: [2.65, 1.7], lake: [-2.1, 2.15], words: [4.45, -.35], chest: [-.75, 1], hero: [.35, 1.05]
};
const PIN_Y = { gym: 3.15, school: 3.35, food: 1.55, lake: 1.05, words: 2.55 };
const HIT = { gym: [1.1, 1.7], school: [1.2, 1.7], food: [.3, 1.5], lake: [.1, 1.5], words: [.9, 1], chest: [.2, .5], hero: [.4, .5] };
export const MAX = { crops: 20, trees: 34, flowers: 70 };

function seeded() { let s = 42; return (a, b) => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return a + (b - a) * s / 4294967296; }; }

export class Island {
  constructor(canvas, state) {
    this.r = new Renderer(canvas); this.canvas = canvas; this.state = state; this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.tweens = []; this.heroAt = [.35, 1.05]; this.place = 'home'; this.view = { free: 1, top: 0 }; this.spin = 0; this.T = 0; this.clip = 0;
    this.build(); this.cam = this.frame('home'); this.camTo = { ...this.cam };
  }

  // ---------- Рухи
  tween(ms, f, { delay = 0, done, e = ease } = {}) { if (this.reduced || ms <= 0) { f(1); done?.(); return; } this.tweens.push({ t: -delay / 1000, d: ms / 1000, f, done, e }); }
  pop(n, delay = 0) { n.visible = true; n.size(.001); this.tween(520, v => n.size(max(.001, v < .55 ? 1.14 * sin(v / .55 * PI / 2) : 1 + .14 * (1 - v) / .45 * cos((v - .55) / .45 * PI * 1.5))), { delay, e: v => v }); }

  // ---------- Побудова
  build() {
    const s = this.state, look = lookOf(s.look, s.month), sky = this.sky = skyOf(s.hour, look), k = this.k = new Kit(look, sky, false);
    this.root?.free(); this.tweens = []; const root = this.root = new Node(), g = new Node(0, 0, 0, 0, root); this.ground = g;
    this.items = {}; this.pets = {};
    this.land(g); this.gym(g); this.school(g); this.garden(g); this.lake(g); this.nature(g); this.mill(); this.clouds(); this.kiosk(); this.makeChest();
    // Усе нерухоме зливається в одну сітку.
    const flat = new Node(); for (const c of [...g.kids]) { c.bakeInto(flat); } for (const a of ['P', 'N', 'C']) for (const x of flat[a]) g[a].push(x); g.count = g.P.length / 3; g.kids = [];
    this.hero = new Node(this.heroAt[0], 0, this.heroAt[1], .35, root); k.lamp(0xffe2b8, .5, 2.6, new Node(.35, 0, 1, 0, this.hero), .95); this.dress(false);
    this.setTrained(false); this.setFlag(false); this.setCrops(false); this.setWater(false); this.setPlants(false); this.setChest(false); this.setItems(false); this.setKiosk();
  }
  land(g) {
    const L = this.k.look, k = this.k;
    g.add(slab(1.05, -1.3, -.52, .2, -.1), L.sand); g.add(slab(.965, -.7, -.16, .08), L.soil); g.add(slab(.975, -.32, 0, .15), L.grass);
    [[-3.4, 1, .8], [.9, 3.6, .7], [3.9, -1.2, .75], [-.9, -2.9, .9], [1.3, .2, .55], [-1.2, -.3, .5], [.2, 4.4, .5], [4, .7, .45], [-4.3, -.7, .55]].forEach(([x, z, r], i) => g.add(cone(r, r * .94, .012, 9), L.patch, x, 0, z, { rot: [0, i, 0], scale: [1.25, 1, .9] }));
    for (let i = 0; i < 16; i++) { const a = i * .93 + .2, r = coast(a, 1.05) - .12; k.rock(.32 + i % 4 * .13, i, g, cos(a) * r, -.52, -sin(a) * r); }
    for (const p of ['gym', 'school', 'food', 'lake', 'words']) {
      if (p === 'words' && !this.state.kiosk) continue;
      const [cx, cz] = PLACES[p], len = hypot(cx, cz), n = max(2, Math.floor(len / .4));
      for (let i = 1; i < n; i++) if (i / n * len > .62) g.add(cone(.18, .16, .04, 7), L.path, cx * i / n + sin(i * 2) * .07, 0, cz * i / n + cos(i * 3) * .07, { rot: [0, i, 0] });
    }
    const plaza = this.plaza = new Node(0, 0, 0, 0, this.root); plaza.add(cone(.72, .68, .045, 12), L.path);
    for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; plaza.add(cone(.1, .09, .02, 6), 0xffffff, cos(a) * .44, .045, sin(a) * .44); }
    const b = k.group(-.5, 0, -.85, .5, g); b.add(box(.7, .05, .22, .02), L.trunk, 0, .2, 0); b.add(box(.7, .05, .05, .02), L.trunk, 0, .36, -.1); for (const x of S2) b.add(box(.05, .2, .2), 0x2a2550, x * .27, .1, 0);
    // Піна й мілина.
    [[.9, 1.4, -1.1, .16, 0], [.9, 1.27, -1.08, .2, .016], [.9, 1.115, -1.06, .85, .012]].forEach(([a, c, y, o, breathe], i) => {
      const n = new Node(0, y, 0, 0, this.root); n.add(shore(a, c), this.sky.dark ? 0x9fb4ff : 0xffffff, 0, 0, 0, { f: 'glow' }); n.opacity = o * (this.sky.dark ? .5 : 1); n.blend = 'mix'; n.shadow = false;
      if (breathe) k.tick(n, t => n.scale = [1 + breathe * (.5 + .5 * sin(t * 1.25 - i)), 1, 1 + breathe * (.5 + .5 * sin(t * 1.25 - i))]);
    });
  }
  gym(g) {
    const [x, z] = PLACES.gym, k = this.k, h = k.group(x, 0, z, .32, g), live = k.group(x, 0, z, .32, this.root), snow = 0xf6fbff;
    h.add(box(2.9, .1, 2.2, .04), 0xdcd6cc, 0, .05, 0); h.add(box(2.3, 1.05, 1.5, .06), 0xfff2de, 0, .6, 0); h.add(box(2.34, .16, 1.54, .05), 0xe0604a, 0, .18, 0);
    h.add(prism([-.96, 0, .96, 0, 0, .62], 2.6), 0xff7a59, 0, 1.1, 0, { rot: [0, PI / 2, 0] });
    for (const s of S2) { h.add(box(2.7, .07, 1.2, .03), 0xe9654a, 0, 1.4, s * .49, { rot: [s * .573, 0, 0] }); if (k.look.snow) h.add(box(2.6, .08, 1, .04), snow, 0, 1.47, s * .45, { f: 'soft', rot: [s * .573, 0, 0] }); }
    h.add(box(.56, .78, .06, .02), 0x2a2550, 0, .47, .76); h.add(box(.03, .7, .03), 0xfff2de, 0, .47, .79); h.add(box(.9, .07, .36, .03), 0xffc93c, 0, .93, .88);
    for (const s of S2) { h.add(box(.56, .56, .03, .02), 0xffffff, s * .78, .66, .75); h.add(box(.1, .5, .1, .02), 0x2a2550, s * .62, 1.86, 0); }
    for (const [a, b, r, c] of [[-1.12, .92, .13, 0x5b4cf0], [-.84, .98, .1, 0xffc93c]]) { h.add(ball(r), c, a, .1 + r, b); h.add(torus(r * .55, r * .18, 18, 6), 0x2a2550, a, .12 + r * 2, b, { rot: [PI / 2, 0, 0] }); }
    for (const a of [.92, 1.16]) h.add(box(.05, .62, .05), 0x2a2550, a + .02, .4, .96);
    for (const y of [.24, .42, .6]) { h.add(tube(.02, .4, 8), 0xdcd6cc, 1.06, y, .98, { rot: [0, 0, PI / 2] }); for (const s of S2) h.add(tube(.065, .07, 14), 0xff7a59, 1.06 + s * .15, y, .98, { rot: [0, 0, PI / 2] }); }
    this.windows = k.group(0, 0, 0, 0, live);
    const bar = this.bar = k.group(0, 2.16, 0, 0, live); bar.add(tube(.045, 3), 0xdcd6cc, 0, 0, 0, { f: 'gloss', rot: [0, 0, PI / 2] });
    for (const s of S2) for (const [d, r, c, w] of [[1.02, .52, 0xff7a59, .17], [1.2, .42, 0xffc93c, .14], [1.34, .31, 0x5b4cf0, .1]]) bar.add(tube(r, w, 32), c, s * d, 0, 0, { f: 'gloss', rot: [0, 0, PI / 2] });
  }
  school(g) {
    const [x, z] = PLACES.school, k = this.k, dark = this.sky.dark, h = k.group(x, 0, z, -.42, g), live = k.group(x, 0, z, -.42, this.root), snow = 0xf6fbff;
    h.add(box(3.1, .1, 1.9, .04), 0xdcd6cc, 0, .05, 0); h.add(box(2.6, 1.2, 1.15, .05), 0xffe6ad, 0, .68, 0); h.add(box(2.76, .16, 1.32, .05), 0x5b4cf0, 0, 1.32, 0); h.add(box(.9, 2.02, 1.32, .05), 0xfff2de, 0, 1.08, .04);
    h.add(cone(.8, .02, .76, 4), 0x5b4cf0, 0, 2.08, .04, { rot: [0, PI / 4, 0] }); h.add(ball(.06), 0xffc93c, 0, 2.86, .04);
    if (k.look.snow) { h.add(box(2.66, .09, 1.22, .04), snow, 0, 1.43, 0, { f: 'soft' }); h.add(cone(.5, .02, .5, 4), snow, 0, 2.36, .04, { f: 'soft', rot: [0, PI / 4, 0] }); }
    for (const y of [.46, .94]) for (const a of [-1.05, -.68, .68, 1.05]) { h.add(box(.29, .34, .03, .01), 0xffffff, a, y, .575); h.add(box(.23, .28, .05, .01), dark ? 0xffd27a : 0x9fd6e8, a, y, .585, { f: dark ? 'glow' : 'gloss' }); }
    h.add(box(.4, .62, .06, .02), 0x5b4cf0, 0, .41, .71); h.add(ball(.025), 0xffc93c, .12, .4, .75); [.86, .66].forEach((w, i) => h.add(box(w, .06, .3 - i * .1, .02), 0xefe9df, 0, .12 + i * .05, .86 - i * .06));
    h.add(tube(.29, .05, 28), 0x2a2550, 0, 1.62, .7, { rot: [PI / 2, 0, 0] }); h.add(tube(.25, .06, 28), 0xffffff, 0, 1.62, .71, { rot: [PI / 2, 0, 0] });
    // Годинник показує справжній час.
    this.hands = [k.group(0, 1.62, .752, 0, live), k.group(0, 1.62, .757, 0, live)]; this.hands[0].add(box(.034, .13, .02), 0x2a2550, 0, .055, 0); this.hands[1].add(box(.024, .19, .02), 0xff7a59, 0, .085, 0);
    const b = k.group(1.12, .1, .78, .3, h); [0xff7a59, 0x22c07a, 0xffc93c].forEach((c, i) => b.add(box(.36, .08, .26, .015), c, 0, .05 + i * .085, 0, { rot: [0, i * .35, 0] }));
    h.add(tube(.032, 2.5, 10), 0xede8e0, -1.68, 1.25, .72); h.add(ball(.06), 0xffc93c, -1.68, 2.52, .72);
    const f = this.flag = k.group(-1.66, 1, .72, 0, live); for (const [y, c] of [[.12, 0x2f6fe0], [-.08, 0xffc93c]]) { const n = k.group(.02, y, 0, 0, f); n.add(ribbon(.7, .2), c); n.wave = this.reduced ? 0 : 1; }
    h.add(box(.2, .44, .2, .02), 0xd9896b, .95, 1.56, -.25);
    for (let i = 0; i < 4; i++) { const p = k.group(0, 0, 0, 0, live); p.add(ico(.11, 1), 0xffffff, 0, 0, 0, { f: 'soft' }); p.shadow = false; k.tick(p, t => { const v = (t / 4 + i / 4) % 1; p.pos = [.95 + .5 * v, 1.85 + 1.15 * v, -.25]; p.size(.5 + 1.2 * v); p.opacity = .75 * (1 - v); }); }
  }
  garden(g) {
    const [x, z] = PLACES.food, k = this.k, h = k.group(x, 0, z, .16, g), live = k.group(x, 0, z, .16, this.root), fence = k.look.id === 'neon' ? 0xff4fd8 : 0xffffff;
    h.add(box(2.6, .12, 2, .05), 0x96603f, 0, .03, 0); for (let i = 0; i < 4; i++) h.add(box(2.25, .13, .28, .06), 0x7f4d30, 0, .1, -.66 + i * .44);
    for (const s of S2) {
      for (let i = 0; i < 7; i++) if (!(s > 0 && i === 3)) h.add(box(.09, .44, .05, .02), fence, -1.32 + i * .44, .22, s * 1.08);
      if (s < 0) h.add(box(2.72, .06, .035), fence, 0, .3, -1.08); else for (const q of S2) h.add(box(1, .06, .035), fence, q * .86, .3, 1.08);
      for (let i = 0; i < 5; i++) h.add(box(.05, .44, .09, .02), fence, s * 1.36, .22, -.88 + i * .44); h.add(box(.035, .06, 2.1), fence, s * 1.36, .3, 0);
    }
    const s = k.group(1, .1, -.88, -.2, h); s.add(tube(.03, .95, 8), 0xa8714a, 0, .47, 0); s.add(tube(.025, .8, 8), 0xa8714a, 0, .66, 0, { rot: [0, 0, PI / 2] }); s.add(box(.32, .36, .14, .05), 0x5b4cf0, 0, .6, 0); s.add(ball(.14), 0xffe0a8, 0, .94, 0); s.add(tube(.23, .025), 0xe0a84a, 0, 1.03, 0); s.add(cone(.13, .06, .16, 12), 0xe0a84a, 0, 1.03, 0);
    this.crops = [17, 11, 7, 13, 3, 16, 9, 5, 18, 12, 1, 15, 6, 10, 19, 2, 14, 8, 0, 4].map((q, i) => {
      const p = k.group(-.9 + q % 5 * .45, .16, -.66 + Math.floor(q / 5) * .44, i, live);
      switch (i % 5) {
        case 0: for (const [d, r] of [[-.07, .15], [.07, .15], [0, .17]]) p.add(ball(r), 0xff8a34, d, .12, 0, { scale: [.8, .82, 1] }); p.add(cone(.03, .02, .11, 5), 0x3a9658, 0, .23, 0); break;
        case 1: p.add(ico(.19, 1, .25, i), 0x4fae5a, 0, .1, 0, { scale: [1.1, .8, 1.1] }); p.add(ico(.12, 1, .2, i), 0xb6e27e, 0, .17, 0); break;
        case 2: p.add(tube(.018, .56, 6), 0xc58a56, 0, .26, 0); p.add(ico(.15, 1, .2, i), 0x3a9658, 0, .42, 0); for (const [a, b, c] of [[.12, .26, .05], [-.11, .34, .08], [.02, .2, .12], [.08, .44, .11]]) p.add(ball(.062), 0xf0453a, a, b, c, { f: 'gloss' }); break;
        case 3: p.add(cone(.02, .085, .16, 10), 0xff8a34, 0, -.04, 0); for (let j = 0; j < 4; j++) p.add(cone(.03, .004, .28, 5), 0x4fae5a, 0, .12, 0, { rot: [.32 * cos(j * 1.57), 0, .32 * sin(j * 1.57)] }); break;
        default: p.add(tube(.022, .72, 6), 0x5fb04f, 0, .34, 0); for (const j of S2) p.add(ball(.07), 0x6cc364, j * .09, .3, 0, { scale: [1.4, .4, .8] }); p.add(tube(.15, .03, 14), 0xffc93c, 0, .74, .03, { rot: [1.2, 0, 0] }); p.add(tube(.075, .05, 14), 0x7a4a2c, 0, .745, .04, { rot: [1.2, 0, 0] });
      }
      p.visible = false; return p;
    });
  }
  lake(g) {
    const [x, z] = PLACES.lake, k = this.k, h = k.group(x, 0, z, 0, g), live = k.group(x, 0, z, 0, this.root);
    h.add(tube(1.36, .04, 40), 0xc9a877, 0, .012, 0); for (let i = 0; i < 21; i++) { const a = i / 21 * PI * 2; k.rock(.52 + i % 3 * .14, i, h, cos(a) * 1.4, 0, sin(a) * 1.4, k.look.snow ? 0xe6edf2 : 0xdcd6cc); }
    const pier = k.group(1.2, .2, .25, .2, h); for (let i = 0; i < 5; i++) pier.add(box(.17, .05, .46, .015), 0xc58a56, -i * .2, 0, 0); for (const a of [-.8, .05]) for (const b of [.2, -.2]) pier.add(tube(.035, .42, 8), 0x9a6a41, a, -.02, b);
    [2.2, 2.45, 2.7, 3.9, 4.1].forEach((a, i) => { h.add(cone(.02, .012, .5 + i % 2 * .14, 5), 0x5fa04f, cos(a) * 1.18, 0, sin(a) * 1.18); h.add(tube(.033, .14, 8), 0x7a4a2c, cos(a) * 1.18, .52 + i % 2 * .14, sin(a) * 1.18); });
    this.water = k.group(0, 0, 0, 0, live); this.water.add(tube(1.3, .1, 44), k.look.water, 0, 0, 0, { f: 'gloss' }); this.water.shadow = false;
    this.ripple = k.group(0, .1, 0, 0, live); this.ripple.add(torus(1.05, .035, 44, 6), 0xffffff, 0, 0, 0, { f: 'glow', scale: [1, .15, 1] }); this.ripple.opacity = 0; this.ripple.shadow = false;
    const o = this.duck = k.group(0, .05, 0, 0, live), d = this.duckIn = k.group(.6, 0, 0, PI, o);
    d.add(ball(.16), 0xffffff, 0, .09, 0, { scale: [.95, .78, 1.35] }); d.add(ball(.1), 0xffffff, 0, .28, .16); d.add(cone(.045, .01, .11, 8), 0xff9a2e, 0, .27, .24, { rot: [PI / 2, 0, 0] }); d.add(cone(.07, .01, .14, 6), 0xffffff, 0, .13, -.18, { rot: [-.9, 0, 0] }); for (const s of S2) d.add(ball(.015), 0x2a2550, s * .05, .31, .24);
    k.tick(o, t => { o.rot[1] = t / 21 * PI * 2; });
  }
  nature(g) {
    const k = this.k, id = k.look.id, m = k.group(-3.5, 0, -3.55, 0, g), stone = id === 'neon' ? 0x4b3aa8 : id === 'candy' ? 0xd9b8ff : 0xa9a6b4;
    m.add(ico(1, 2, .3, 11), stone, 0, .25, 0, { scale: [1.05, 1.55, .9] }); m.add(ico(.7, 2, .3, 5), stone, .75, .15, .2, { scale: [1, 1.25, .9] }); m.add(ico(.56, 2, .2, 11), 0xf6fbff, -.02, 1.52, .02, { f: 'soft', scale: [1.05, .8, .95] });
    [[-4.55, -1.5, 1], [-4.75, -.75, .8], [4.6, -1.5, .95], [1.15, -4.35, .95], [.5, -4.65, .75], [3.5, -3.75, .9], [4.15, -3, .75]].forEach((t, i) => k.pine(t[2] * 1.25, i, g, t[0], t[1]));
    [[4.45, 3, .85], [-4.15, 2.75, .85], [.3, -3.3, .8]].forEach((t, i) => k.tree(t[2] * 1.15, i, g, t[0], t[1]));
    [[-.95, -2.35, 1], [-3.45, .55, 1], [.95, -1.25, .8], [1.05, 1.15, .8], [4.35, 2.4, 1]].forEach((t, i) => k.bush(t[2], i, g, t[0], t[1]));
    // Місця для дерев від тренувань і квітів від навчання: сталі, тож кожне завжди на своєму місці.
    const rnd = seeded(), taken = [[0, 0, 1], [-2.7, -1.2, 1.75], [2.2, -2.1, 1.95], [2.65, 1.7, 1.75], [-2.1, 2.15, 1.75], [-.15, -3.95, .8], [-3.5, -3.55, 1.4], [-.2, 2.75, .75], [-1.15, 4.35, .5], [1.85, 3.95, .9], [-.15, -2.1, 1], [-.75, 1, .5], [.35, 1.05, .6], [-3.55, 3.2, .4], [4.45, -.35, .95], [4.65, .75, .7], [2.9, 3.35, 1.1], [-2.1, 4.1, .9], [.6, 2.4, .8], [.8, 3.7, .7], [1.85, -.5, .75], [-.2, 1.8, .5], [-1.7, .35, .5]];
    const scatter = (n, gap, edge) => { const out = []; for (let i = 0; i < 6000 && out.length < n; i++) { const x = rnd(-5.6, 5.6), z = rnd(-5.6, 5.6); if (!onGrass(x, z, edge) || taken.some(t => hypot(t[0] - x, t[1] - z) < t[2] + gap)) continue; out.push([x, z]); taken.push([x, z, gap]); } return out; };
    this.treeAt = scatter(MAX.trees, .2, .4); this.flowerAt = scatter(MAX.flowers, .07, .25); this.plants = new Node(0, 0, 0, 0, this.root); this.fresh = new Node(0, 0, 0, 0, this.root); this.planted = [0, 0];
  }
  mill() {
    const k = this.k, m = k.group(-.15, 0, -3.95, .25, this.ground); m.add(cone(.52, .32, 1.6, 8), 0xfff2de); m.add(cone(.45, .02, .56, 8), 0xff7a59, 0, 1.58, 0); if (k.look.snow) m.add(cone(.3, .01, .38, 8), 0xf6fbff, 0, 1.8, 0, { f: 'soft' }); m.add(box(.26, .46, .05, .02), 0xa8714a, 0, .24, .49, { rot: [-.12, 0, 0] });
    const live = k.group(-.15, 0, -3.95, .25, this.root), fan = k.group(0, 1.5, .5, 0, live); fan.add(ball(.08), 0xffc93c, 0, 0, .02);
    for (let i = 0; i < 4; i++) { const a = i * PI / 2 + .3, at = (x, y) => [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a)]; fan.add(box(.05, 1.05, .04), 0xc58a56, ...at(0, .54), 0, { rot: [0, 0, a] }); fan.add(box(.24, .74, .02, .01), 0xffffff, ...at(.13, .66), 0, { rot: [0, 0, a] }); }
    k.tick(fan, t => { fan.rot[2] = -t / 8 * PI * 2; });
  }
  clouds() {
    const k = this.k, col = this.sky.dark ? 0xb4bef0 : 0xffffff;
    [[-4.6, 4.1, -4.2, 1], [4.8, 4.6, -3.4, .85], [.9, 5.2, -6.4, .95], [-8.5, 4.4, -13, 1.9], [9.5, 5.2, -16, 2.2], [1, 6.4, -24, 2.6]].forEach(([x, y, z, s], i) => {
      const g = k.group(x, y, z, 0, this.root); g.shadow = false;
      for (const [a, b, c, r] of [[0, 0, 0, .52], [.52, -.09, .1, .38], [-.52, -.1, 0, .4], [.14, .22, -.08, .38], [.92, -.16, 0, .22], [-.9, -.17, .05, .24]]) g.add(ball(r * s), col, a * s, b * s, c * s, { f: 'soft', scale: [1, .74, 1] });
      k.tick(g, t => { g.pos[0] = x + .75 + .75 * sin(t / (13 + i * 3) * PI); });
    });
    for (let i = 0; i < 3; i++) {
      const o = k.group(0, 3.4 + i * .5, 0, i * 2, this.root), g = k.group(5.4 + i * .7, 0, 0, 0, o);
      for (const s of S2) { const w = k.group(0, 0, 0, 0, g); w.add(box(.3, .018, .1, .008), 0xffffff, s * .15, 0, 0, { f: 'soft' }); w.shadow = false; k.tick(w, t => { w.rot[2] = s * (.08 + .33 * sin(t * 11 + i * 2)); }); }
      k.tick(o, t => { o.rot[1] = i * 2 + t / (24 + i * 7) * PI * 2; });
    }
  }
  kiosk() {
    const q = this.state.kiosk; this.bulbs = this.sign = null; if (!q) return;
    const [x, z] = PLACES.words, k = this.k, g = k.group(x, 0, z, .2 + x * .03, this.ground), live = k.group(x, 0, z, .2 + x * .03, this.root);
    g.add(box(1.3, .08, 1, .03), 0xdcd6cc, 0, .04, 0); g.add(box(1.05, .44, .66, .04), 0xfff2de, 0, .3, 0); g.add(box(1.16, .07, .78, .03), 0xc58a56, 0, .55, 0); for (const a of S2) for (const b of S2) g.add(tube(.028, .72, 8), 0xc58a56, a * .5, .88, b * .3);
    for (let j = 0; j < 6; j++) { const a = -.525 + j * .21, c = j % 2 ? 0xffffff : q.color; g.add(box(.212, .06, .98, .02), c, a, 1.28, .04, { rot: [.3, 0, 0] }); g.add(box(.2, .13, .03, .012), c, a, 1.08, .51); }
    if (k.look.snow) g.add(box(1.2, .07, .8, .03), 0xf6fbff, 0, 1.36, -.02, { f: 'soft', rot: [.3, 0, 0] });
    const c = document.createElement('canvas'); c.width = c.height = 128; const d = c.getContext('2d'); d.font = '96px sans-serif'; d.textAlign = 'center'; d.textBaseline = 'middle'; d.fillText(q.emoji, 64, 70);
    const sign = this.sign = k.group(0, 1.86, .02, 0, live); sign.tex = this.r.texture(c); k.tick(sign, t => { sign.pos[1] = 1.9 + .035 * sin(t * 2.4); });
    this.bulbs = k.group(0, 0, 0, 0, live);
  }
  makeChest() {
    const [x, z] = PLACES.chest, k = this.k, m = k.chest(), c = this.chest = m.node; c.pos = [x, 0, z]; c.rot[1] = .35; this.root.append(c); this.lid = m.lid; this.glow = m.glow;
    k.tick(c, t => { if (this.state.chest !== 'ready') return c.pos[1] = 0; const v = t % 1.44; c.pos[1] = v < .34 ? .16 * sin(v / .34 * PI) : 0; });
  }

  // ---------- Оновлення
  apply(n) {
    const o = this.state; this.state = n; const key = s => [s.look, s.month, s.hour, s.kiosk?.emoji, s.kiosk?.color].join();
    if (key(o) !== key(n)) return this.build();
    if (o.trained !== n.trained) this.setTrained(true); if (o.flag !== n.flag) this.setFlag(true); if (o.crops !== n.crops) this.setCrops(true); if (o.water !== n.water) this.setWater(true);
    if (o.trees !== n.trees || o.flowers !== n.flowers) this.setPlants(true); if (o.chest !== n.chest) this.setChest(true); if (o.head !== n.head || o.body !== n.body) this.dress(true); if (o.items.join() !== n.items.join()) this.setItems(true); if (o.kiosk?.done !== n.kiosk?.done) this.setKiosk();
  }
  setTrained(live) {
    const on = this.state.trained, w = this.windows, lit = on || this.sky.dark; w.clear(); for (const s of S2) w.add(box(.44, .44, .05, .02), on ? 0xffd97a : lit ? 0x8a7a5c : 0x9fd6e8, s * .78, .66, .765, { f: lit ? 'glow' : 'gloss' });
    if (live && on) this.tween(1800, v => { const i = Math.floor(min(3.999, v * 4)), p = v * 4 - i; this.bar.pos[1] = 2.16 + (v >= 1 ? 0 : (.55 - i * .12) * sin(p * PI)); }, { e: v => v });
  }
  setFlag(live) { const a = this.flag.pos[1], b = .95 + this.state.flag * 1.1; this.tween(live ? 1100 : 0, v => this.flag.pos[1] = a + (b - a) * v); }
  setCrops(live) { let q = 0; this.crops.forEach((c, i) => { const on = i < this.state.crops; if (on === c.visible) return; if (on && live) this.pop(c, q++ * 90); else { c.visible = on; c.size(1); } }); }
  setWater(live) {
    const l = this.state.water, s0 = this.water.scale[0], s1 = .45 + l * .55, y0 = this.water.pos[1], y1 = -.01 + l * .13;
    this.tween(live ? 1000 : 0, v => { const s = s0 + (s1 - s0) * v, y = y0 + (y1 - y0) * v; this.water.scale = [s, 1, s]; this.water.pos[1] = y; this.duck.pos[1] = y + .06; }); this.duckIn.pos[0] = .3 + l * .45;
    if (live) this.tween(1200, v => { this.ripple.pos[1] = y1 + .06; this.ripple.size(.15 + v * .85 * s1); this.ripple.opacity = v >= 1 ? 0 : .9 * (1 - v); }, { e: v => 1 - (1 - v) ** 2 });
  }
  // Те, що вже виросло, — одна сітка; щойно посаджене виростає окремо й тоді вливається до неї.
  setPlants(live) {
    const t = min(this.state.trees, this.treeAt.length), f = min(this.state.flowers, this.flowerAt.length), [t0, f0] = live ? [min(t, this.planted[0]), min(f, this.planted[1])] : [t, f];
    const tree = (i, p) => { const h = new Node(this.treeAt[i][0], 0, this.treeAt[i][1], 0, p), s = .62 + i % 4 * .09; i % 3 === 2 ? this.k.pine(s, i, h, 0, 0) : this.k.tree(s, i, h, 0, 0); return h; }, flower = (i, p) => this.k.flower(i, p, ...this.flowerAt[i]);
    const bake = (a, b) => { const tmp = new Node(); for (let i = 0; i < a; i++) tree(i, tmp); for (let i = 0; i < b; i++) flower(i, tmp); this.plants.clear(); tmp.bakeInto(this.plants); };
    bake(t0, f0); this.planted = [t, f]; for (const n of [...this.fresh.kids]) n.remove(); if (t === t0 && f === f0) return;
    let q = 0; for (let i = t0; i < t; i++) this.pop(tree(i, this.fresh), 200 + q++ * 120); for (let i = f0; i < f; i++) this.pop(flower(i, this.fresh), 200 + q++ * 120);
  }
  setChest(live) {
    const c = this.state.chest, a = this.lid.rot[0], b = c === 'opened' ? -1.9 : 0; this.glow.visible = c !== 'closed'; this.tween(live ? 500 : 0, v => this.lid.rot[0] = a + (b - a) * v);
    if (live && c === 'opened') for (let i = 0; i < 16; i++) { const n = new Node(0, .35, 0, 0, this.chest), t = i / 16 * PI * 2, r = .4 + i % 3 * .18; n.add(tube(.075, .026, 16), 0xffc93c, 0, 0, 0, { f: 'gloss' }); n.visible = false; this.tween(1300, v => { n.visible = v > 0; const u = min(1, v / .72); n.pos = [cos(t) * r * u, .35 + 3.6 * u - 3.92 * u * u, sin(t) * r * u]; n.rot = [6 * u + 1, 3 * u, 0]; n.opacity = v < .75 ? 1 : (1 - v) * 4; }, { delay: 250 + i * 30, e: v => v, done: () => n.remove() }); }
  }
  dress(live) { this.body?.remove(); this.body = this.k.person(this.state.head, this.state.body); this.hero.append(this.body); if (live) this.pop(this.body); }
  setKiosk() { if (!this.bulbs) return; const on = Math.floor(this.state.kiosk.done * 5 + .001); this.bulbs.clear(); for (let j = 0; j < 5; j++) this.bulbs.add(ball(.045), j < on ? 0xffd84d : 0xe9e3d8, -.42 + j * .21, .96, .52, { f: j < on ? 'glow' : 'matte' }); }
  setItems(live) {
    const now = this.state.items; for (const id in this.items) if (!now.includes(id)) { this.items[id].remove(); delete this.items[id]; delete this.pets[id]; }
    this.k.ticks = this.k.ticks.filter(t => { let n = t.node; while (n.parent) n = n.parent; return n === this.root; });
    this.sky.lights = this.sky.lights.filter(l => { let n = l.node; while (n.parent) n = n.parent; return n === this.root || n === this.body; });
    for (const id of now) {
      if (this.items[id]) continue; const m = this.k.item(id); if (!m) continue; const h = new Node(0, 0, 0, 0, this.root); h.append(m);
      if (id === 'cat' || id === 'dog') { const o = this.offset(id); h.pos = [this.heroAt[0] + o[0], 0, this.heroAt[1] + o[1]]; h.rot[1] = .5; this.pets[id] = h; } else { const s = SPOTS[id]; h.pos = [s.x, s.y || 0, s.z]; h.rot[1] = s.yaw || 0; }
      this.items[id] = h; if (live) this.pop(h, 150);
    }
    this.plaza.visible = !now.includes('fountain');
  }
  offset(id) { return id === 'cat' ? [.42, .12] : [-.46, .05]; }

  // ---------- Герой
  walk(p) {
    const [x, z] = PLACES[p] || PLACES.hero, to = ['home', 'hero'].includes(p) || !PLACES[p] ? [.35, 1.05] : p === 'chest' ? [x + .55, z + .25] : p === 'words' ? [x - .85, z + .75] : [x * .52, z * .52];
    if (to[0] === this.heroAt[0] && to[1] === this.heroAt[1]) return; const from = [this.hero.pos[0], this.hero.pos[2]], d = [to[0] - from[0], to[1] - from[1]], len = hypot(...d), face = Math.atan2(d[0], d[1]); this.heroAt = to; const id = this.walkId = (this.walkId || 0) + 1;
    const turn = (n, a, b, v) => n.rot[1] = a + Math.atan2(sin(b - a), cos(b - a)) * v, r0 = this.hero.rot[1];
    this.tween(max(250, len / 1.9 * 1000), v => { if (id !== this.walkId) return; this.hero.pos = [from[0] + d[0] * v, 0, from[1] + d[1] * v]; turn(this.hero, r0, face, min(1, v * 6)); const st = sin(v * len * 11); this.step = v < 1 ? st : 0; }, { e: v => v, done: () => { if (id !== this.walkId) return; const a = this.hero.rot[1]; this.tween(350, v => { if (id === this.walkId) turn(this.hero, a, .35, v); }); } });
    Object.entries(this.pets).forEach(([q, n], i) => { const o = this.offset(q), a = [n.pos[0], n.pos[2]], b = [to[0] + o[0], to[1] + o[1]], w = n.rot[1]; this.tween(max(250, len / 1.9 * 1000), v => { if (id !== this.walkId) return; n.pos = [a[0] + (b[0] - a[0]) * v, v < 1 ? .03 * Math.abs(sin(v * len * 12)) : 0, a[1] + (b[1] - a[1]) * v]; turn(n, w, v < 1 ? face : .5, min(1, v * 6)); }, { delay: 200 + i * 130, e: v => v }); });
  }
  lift() { this.tween(900, v => { this.bar.pos[1] = 2.16 + .55 * sin(v * PI); }, { e: v => v }); }
  hop() { const b = this.body; this.tween(900, v => { b.pos[1] = v < .5 ? .45 * sin(v * 2 * PI) : 0; b.rot[1] = v > .45 ? (v - .45) / .55 * PI * 2 : 0; if (v >= 1) { b.pos[1] = 0; b.rot[1] = 0; } }, { e: v => v }); }

  // ---------- Камера
  frame(p, o = this.view) {
    const t = Math.tan(FOV / 2), asp = this.r.w / this.r.h || .5, { free, top } = o, dist = (w, h) => max(w / (2 * t * asp), h / (2 * t * max(.12, free - top))), [x, z] = PLACES[p] || [0, 0], S = (y, yaw, pitch, w, h) => ({ x, y, z, yaw, pitch, d: dist(w, h) });
    const wide = ['lighthouse', 'rocket', 'ferris'].some(i => this.state.items.includes(i)); let s;
    if (p === 'home') s = S(.3, .5 + this.spin, .6, wide ? 14.2 : 12, 9.6);
    else if (p === 'gym') s = S(.9, .42, .34, 4.6, 4.3); else if (p === 'school') s = S(1.1, -.2, .34, 4.8, 4.6); else if (p === 'food') s = S(.35, -.5, .42, 4.6, 3.8); else if (p === 'lake') s = S(.2, .1, .46, 4.6, 3.9); else if (p === 'words') s = S(.85, .25, .35, 4, 3.7); else if (p === 'chest') s = S(.3, .35, .4, 2.1, 2.2); else if (p === 'hero') s = S(.45, .15, .28, 2.3, 1.9);
    else if (p === 'boat') s = { x: 0, y: 0, z: 0, yaw: .5, pitch: .45, d: dist(15.5, 11) }; else if (p === 'dragon') s = { x: 0, y: 2.4, z: 0, yaw: .5, pitch: .3, d: dist(12, 9) };
    else { const q = SPOTS[p] || { x: .35, z: 1.05 }, w = { ferris: 7.4, lighthouse: 5.4, rocket: 5.4, balloon: 4.4, firtree: 4.4, lamps: 4.2, dolphin: 4.2 }[p] || 3.2; s = { x: q.x, y: (q.y || 0) + w * .27, z: q.z, yaw: Math.atan2(q.x, max(.4, q.z)) * .35 + .2, pitch: .3, d: dist(w, w) }; }
    // Ціль стає посередині вільної смуги між заголовком і панеллю.
    const b = 2 * t * s.d * (.5 - (top + free) / 2); s.y -= b * cos(s.pitch); s.x += b * sin(s.pitch) * sin(s.yaw); s.z += b * sin(s.pitch) * cos(s.yaw);
    return s;
  }
  // free — частка висоти екрана, вільна від панелі; top — скільки згори займає заголовок.
  go(p, view, { now = false } = {}) {
    const changed = p !== this.place; this.place = p; if (view) this.view = view; if (changed) { this.spin = 0; this.walk(p); }
    const to = this.frame(p), a = { ...this.cam }, id = this.camId = (this.camId || 0) + 1; this.camTo = to; if (now || this.reduced) { this.cam = to; return; }
    const dy = Math.atan2(sin(to.yaw - a.yaw), cos(to.yaw - a.yaw));
    this.tween(changed ? 1050 : 420, v => { if (id !== this.camId) return; for (const q of ['x', 'y', 'z', 'pitch', 'd']) this.cam[q] = a[q] + (to[q] - a[q]) * v; this.cam.yaw = a.yaw + dy * v; if (v >= 1) this.cam = { ...to }; });
  }
  turn(dx) { if (this.place !== 'home') return; this.camId = (this.camId || 0) + 1; this.spin -= dx * .008; this.cam = this.frame('home'); }

  size(w, h, dpr) { if (w === this.r.w && h === this.r.h && dpr === this.r.dpr) return; this.r.resize(w, h, dpr); this.camId = (this.camId || 0) + 1; this.cam = this.frame(this.place); }
  camera() { return this.r.look(this.cam, FOV, this.r.w / this.r.h); }
  pins() { const c = this.lastCam ||= this.camera(); return Object.entries(PIN_Y).map(([k, y]) => [k, ...this.r.project(c, [PLACES[k][0], y, PLACES[k][1]])]); }
  // Що під пальцем: найближче місце, у чий радіус потрапили.
  pick(x, y) {
    const c = this.camera(), { w, h } = this.r; let best = null, score = 1;
    for (const [p, [yy, rad]] of Object.entries(HIT)) { if (p === 'words' && !this.state.kiosk) continue; const at = p === 'hero' ? [this.hero.pos[0], this.hero.pos[2]] : PLACES[p], a = this.r.project(c, [at[0], yy, at[1]]), R = rad / (this.cam.d * Math.tan(FOV / 2)) * h / 2, q = hypot((a[0] - x) * w, (a[1] - y) * h) / max(26, R); if (q < score * (p === 'hero' || p === 'chest' ? 1.6 : 1)) { score = q; best = p; } }
    return best;
  }
  step1(dt) {
    this.T += dt; const T = this.T;
    for (const t of [...this.tweens]) { t.t += dt; if (t.t < 0) continue; const v = min(1, t.t / t.d); t.f(v >= 1 ? 1 : t.e(v)); if (v >= 1) { this.tweens.splice(this.tweens.indexOf(t), 1); t.done?.(); } }
    if (!this.reduced) for (const { f } of this.k.ticks) f(T, dt);
    const b = this.body, s = this.step || 0; if (b) { b.legs[0].rot[0] = s * .7; b.legs[1].rot[0] = -s * .7; b.arms[0].rot[0] = -s * .8; b.arms[1].rot[0] = s * .8; if (s) b.pos[1] = Math.abs(s) * .05; else if (!this.reduced) { b.arms[0].rot[2] = -.28 - .04 * sin(T * 2); b.arms[1].rot[2] = .28 + .04 * sin(T * 2); } }
    const d = new Date(), m = d.getMinutes() / 60; this.hands[1].rot[2] = -m * PI * 2; this.hands[0].rot[2] = -(d.getHours() % 12 + m) / 12 * PI * 2;
    if (this.place === 'home' && !this.held && !this.reduced && !this.tweens.length) { this.spin += Math.cos(T * .2) * dt * .025; this.cam = this.frame('home'); }
  }
  get busy() { return this.tweens.length > 0 || this.held; }
  draw(o) { this.lastCam = this.camera(); if (this.sign) this.sign.rot = [-this.cam.pitch * .6, this.cam.yaw - this.sign.parent.rot[1], 0]; this.r.draw(this.root, this.lastCam, this.sky, this.reduced ? 1 : this.T, { clip: this.clip, ...o }); }

  // ---------- Знімки
  // Річ крупним планом для магазину.
  thumb(id, kind, size = 220) {
    const look = kind === 'look' ? lookOf(id, this.state.month) : lookOf('summer', 7), sky = { ...skyOf(look.hour || 'day', look), lights: [], sea: kind === 'look', fall: null }, k = new Kit(look, sky, true), root = new Node(); let cam;
    if (kind === 'look') {
      const keep = { state: this.state, root: this.root, sky: this.sky, k: this.k, tw: this.tweens }, over = {}; for (const p of ['ground', 'items', 'pets', 'plaza', 'windows', 'bar', 'hands', 'flag', 'crops', 'water', 'ripple', 'duck', 'duckIn', 'treeAt', 'flowerAt', 'plants', 'fresh', 'planted', 'bulbs', 'sign', 'chest', 'glow', 'lid', 'hero', 'body']) over[p] = this[p];
      this.root = null; this.state = { ...keep.state, look: id, hour: look.hour || 'day', items: [], trees: 14, flowers: 40, crops: 12, water: .9, kiosk: null }; this.build(); const pic = this.shot(size, size, { x: 0, y: .2, z: 0, yaw: .5, pitch: .62, d: 27 }); this.root.free();
      Object.assign(this, over, { state: keep.state, root: keep.root, sky: keep.sky, k: keep.k, tweens: keep.tw }); return pic;
    }
    if (kind === 'chest') { const m = k.chest(); if (id === 'open') m.lid.rot[0] = -1.9; m.glow.visible = id === 'open'; root.append(m.node); const pic = this.shot(size, size, id === 'open' ? { x: 0, y: .34, z: -.08, yaw: .45, pitch: .3, d: 2.25 } : { x: 0, y: .22, z: 0, yaw: .45, pitch: .3, d: 1.75 }, root, { ...sky, sea: false, top: 0xffe9b0, mid: 0xffe9b0, horizon: 0xffcf66 }); root.free(); return pic; }
    const bg = { decor: [0xd7eef2, 0xb9dfe8], pet: [0xffe9c9, 0xffd49a], wear: [0xe6e1ff, 0xc9bfff] }[kind]; Object.assign(sky, { horizon: bg[1], mid: bg[0], top: bg[0], sea: false });
    if (kind === 'wear') { const it = { cap: 1, headphones: 1, wizard: 1, crown: 1 }[id]; const p = k.person(it ? id : null, it ? null : id); p.rot[1] = .35; root.append(p); cam = { x: 0, y: it ? .72 : .5, z: 0, yaw: 0, pitch: .12, d: it ? 2 : 2.6 }; }
    else { const m = k.item(id); m.rot[1] = 0; root.append(m); const [y, d] = { campfire: [.3, 4.6], snowman: [.75, 5], tent: [.5, 4.6], lamps: [.65, 7.4], boat: [.75, 6.2], firtree: [1.45, 8.4], fountain: [.5, 4.4], lighthouse: [1.5, 9.4], balloon: [1.2, 7.6], rocket: [1.5, 9], ferris: [2.6, 14.4], cat: [.24, 1.9], dog: [.27, 2.2], penguin: [.36, 2.3], dolphin: [.5, 4], dragon: [.25, 7.6] }[id]; cam = { x: id === 'boat' ? 7.2 : 0, y, z: 0, yaw: id === 'boat' ? .9 : .5, pitch: .22, d }; }
    const pic = this.shot(size, size, cam, root, sky); root.free(); return pic;
  }
  shot(w, h, cam, root = this.root, sky = this.sky, type = 'image/jpeg') {
    const r = this.r, W = r.w, H = r.h, D = r.dpr; r.resize(w, h, 1); r.draw(root, r.look(cam, FOV, w / h), sky, 3); const u = this.canvas.toDataURL(type, .86); r.resize(W, H, D); return u;
  }
}
