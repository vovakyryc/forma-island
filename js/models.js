// Моделі: герой, дерева, речі з магазину. Кожна стоїть у власному нулі.
import { Node, box, cone, tube, ball, ico, prism, capsule, torus, tris } from './gl.js';
const { sin, cos, PI } = Math, S2 = [-1, 1];

// Набір помічників для одного вигляду острова: пам'ятає рухи (ticks) і ліхтарі.
export class Kit {
  ticks = [];
  constructor(look, sky, still = false) { this.look = look; this.sky = sky; this.still = still; }
  group(x = 0, y = 0, z = 0, yaw = 0, parent = null) { return new Node(x, y, z, yaw, parent); }
  tick(node, f) { if (!this.still) this.ticks.push({ node, f }); else f(.4, 0); }
  lamp(hex, power, reach, node, y) { if (this.sky.dark && !this.still) this.sky.lights.push({ hex, power, reach, node, y }); }

  tree(s, seed, p, x, z) {
    const g = this.group(x, 0, z, seed * 1.3, p), { leaf, trunk, snow } = this.look;
    g.add(cone(.09 * s, .06 * s, .6 * s, 6), trunk);
    g.add(ico(.44 * s, 1, .12, seed), leaf[seed % leaf.length], 0, .82 * s, 0);
    g.add(ico(.28 * s, 1, .12, seed + 3), leaf[(seed + 1) % leaf.length], .27 * s, .98 * s, .14 * s);
    if (snow) g.add(ico(.32 * s, 1, .1, seed), 0xf6fbff, -.02, 1.02 * s, 0, { f: 'soft', scale: [1.1, .62, 1.1] });
    return g;
  }
  pine(s, seed, p, x, z) {
    const g = this.group(x, 0, z, seed, p);
    g.add(cone(.08 * s, .07 * s, .35 * s, 6), this.look.trunk);
    [.46, .36, .24].forEach((r, i) => {
      const y = (.26 + i * .36) * s;
      g.add(cone(r * s, .03 * s, .56 * s, 7), this.look.needles, 0, y, 0, { rot: [0, i * .5, 0] });
      if (this.look.snow) g.add(cone(r * .62 * s, .02 * s, .36 * s, 7), 0xf6fbff, 0, y + .23 * s, 0, { f: 'soft', rot: [0, i * .5, 0] });
    });
    return g;
  }
  bush(s, seed, g, x, z) {
    const { leaf, snow } = this.look;
    g.add(ico(.24 * s, 1, .12, seed), leaf[seed % leaf.length], x, .13 * s, z, { scale: [1.2, .85, 1] });
    g.add(ico(.16 * s, 1, .12, seed + 1), leaf[(seed + 1) % leaf.length], x + .22 * s, .09 * s, z + .08);
    if (snow) g.add(ico(.18 * s, 1), 0xf6fbff, x, .25 * s, z, { f: 'soft', scale: [1.2, .5, 1] });
  }
  rock(s, seed, g, x, y, z, color = 0xc9c6c4) { g.add(ico(.26 * s, 1, .25, seed), color, x, y + .08 * s, z, { rot: [0, seed, 0], scale: [1.2, .8, 1] }); }
  flower(i, p, x, z) {
    const g = this.group(x, 0, z, i * 2.1, p), { flowers, needles, id } = this.look, c = flowers[i % flowers.length];
    g.add(cone(.014, .01, .16, 5), needles);
    for (let k = 0; k < 5; k++) { const a = k / 5 * PI * 2; g.add(ico(.038, 0), c, cos(a) * .05, .175, sin(a) * .05, { f: id === 'neon' ? 'glow' : 'matte', scale: [1, .5, 1] }); }
    g.add(ico(.03, 0), 0xffd84d, 0, .19, 0);
    return g;
  }

  // Людина з одягом. Руки й ноги окремо, щоб крокувати.
  person(head, body) {
    const g = this.group(), [shirt, legs] = { vyshyvanka: [0xffffff, 0x2a2550], space: [0xeff2f8, 0xdde3ee] }[body] || [0xff7a59, 0x2a2550];
    g.legs = S2.map(s => { const l = this.group(s * .065, .23, 0, 0, g); l.add(tube(.05, .2, 12), legs, 0, -.1, 0); l.add(box(.1, .06, .15, .03), body === 'space' ? 0xff7a59 : 0xffffff, 0, -.2, .02); return l; });
    g.add(capsule(.135, .36), shirt, 0, .38, 0);
    g.arms = S2.map(s => { const a = this.group(s * .13, .47, 0, 0, g); a.rot[2] = s * .28; a.add(capsule(.042, .25), body === 'space' ? 0xdde3ee : shirt, 0, -.09, 0); a.add(ball(.042), 0xffcfa6, 0, -.215, 0); return a; });
    g.add(ball(.15), 0xffcfa6, 0, .67, 0);
    for (const s of S2) g.add(ball(.019), 0x2a2550, s * .052, .68, .138);
    g.add(ball(.158), 0x4a2f26, 0, .7, -.022, { scale: [1, .92, .94] });
    if (body === 'vyshyvanka') {
      for (const [y, r] of [[.47, .138], [.44, .14]]) g.add(tube(r, .018), 0xd9352f, 0, y, 0);
      for (let i = 0; i < 4; i++) g.add(box(.03, .03, .02), 0xd9352f, 0, .4 - i * .045, .133, { rot: [0, 0, PI / 4] });
    }
    if (body === 'cape') { g.add(prism([-.23, 0, .23, 0, .12, .42, -.12, .42], .03), 0x5b4cf0, 0, .12, -.2, { rot: [.18, 0, 0] }); g.add(tube(.1, .035), 0xffc93c, 0, .53, 0); }
    if (body === 'space') {
      g.add(box(.2, .24, .1, .03), 0xc9d2e2, 0, .42, -.16); g.add(box(.12, .07, .03, .01), 0x5b4cf0, 0, .42, .13);
      const n = this.group(0, .68, 0, 0, g); n.add(ball(.21), 0xbfe6ff, 0, 0, 0, { f: 'gloss' }); n.opacity = .3; n.shadow = false;
    }
    if (head === 'cap') { g.add(ball(.168), 0x5b4cf0, 0, .735, -.012, { scale: [1, .72, 1] }); g.add(tube(.12, .022), 0x4a3bd9, 0, .745, .14, { rot: [.12, 0, 0], scale: [1, 1, .9] }); g.add(ball(.02), 0xffc93c, 0, .858, -.012); }
    if (head === 'headphones') { g.add(torus(.17, .018), 0x2a2550, 0, .7, -.01, { rot: [PI / 2, 0, 0] }); for (const s of S2) g.add(tube(.06, .05, 18), 0xff7a59, s * .168, .67, -.01, { rot: [0, 0, PI / 2] }); }
    if (head === 'wizard') {
      g.add(tube(.24, .025, 28), 0x4a3bd9, 0, .77, -.02); g.add(cone(.155, .01, .4, 14), 0x5b4cf0, 0, .78, -.02, { rot: [-.12, 0, 0] }); g.add(tube(.152, .04, 24), 0xffc93c, 0, .805, -.02);
      for (const [x, y, z] of [[.04, .9, .085], [-.045, .98, .045], [.02, 1.06, .01]]) g.add(ico(.02, 0), 0xffe680, x, y, z, { f: 'glow' });
    }
    if (head === 'crown') {
      g.add(tube(.135, .06, 24), 0xffc93c, 0, .81, -.01, { f: 'gloss' });
      for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; g.add(cone(.04, .004, .09, 4), 0xffc93c, sin(a) * .115, .83, cos(a) * .115 - .01, { f: 'gloss' }); g.add(ball(.016), i % 2 ? 0x3aa8ee : 0xe5484d, sin(a) * .135, .81, cos(a) * .135 - .01, { f: 'gloss' }); }
    }
    return g;
  }

  chest() {
    const c = this.group(), gold = 0xffc93c; c.add(box(.52, .27, .36, .03), 0xa8633a, 0, .14, 0); for (const s of S2) c.add(box(.05, .285, .375, .01), gold, s * .18, .14, 0, { f: 'gloss' });
    const glow = this.group(0, 0, 0, 0, c); glow.add(box(.44, .04, .28), 0xffe680, 0, .27, 0, { f: 'glow' });
    const l = this.group(0, .28, -.18, 0, c); l.add(tube(.18, .52, 24), 0xb87142, 0, 0, .18, { rot: [0, 0, PI / 2], scale: [.72, 1, 1] }); for (const s of S2) l.add(tube(.188, .05, 24), gold, s * .18, 0, .18, { f: 'gloss', rot: [0, 0, PI / 2], scale: [.73, 1, 1] }); l.add(box(.1, .12, .04, .015), gold, 0, -.02, .37, { f: 'gloss' });
    return { node: c, lid: l, glow };
  }

  item(id) { return ITEMS[id] ? ITEMS[id](this) : null; }
}

export const SEA = -1.02;
export const SPOTS = {
  campfire: { x: -.2, z: 2.75 }, snowman: { x: -1.15, z: 4.35, yaw: .35 }, tent: { x: 1.85, z: 3.95, yaw: .3 }, lamps: { x: 0, z: 0 }, boat: { x: 0, y: SEA, z: 0 }, firtree: { x: -.15, z: -2.1 }, fountain: { x: 0, z: 0 },
  lighthouse: { x: -6.3, y: SEA, z: 1 }, balloon: { x: 3.9, y: 3.3, z: -3.6 }, rocket: { x: 6.4, y: SEA, z: -2.6 }, ferris: { x: -3, y: SEA, z: -6.6, yaw: .35 }, penguin: { x: -3.55, z: 3.2, yaw: .9 }, dolphin: { x: 3.4, y: SEA, z: 6.3 }, dragon: { x: 0, y: 4.3, z: -.6 }
};

const wave = (t, period, phase = 0) => sin((t / period + phase) * PI * 2);
const islet = (k, r, g) => {
  g.add(ico(r, 2, .12, 4), k.look.sand, 0, -.05, 0, { scale: [1, .28, 1] }); g.add(ico(r * .82, 2, .12, 6), k.look.grass, 0, .12, 0, { scale: [1, .28, 1] });
  [.4, 2.1, 3.7, 5.2].forEach((a, i) => k.rock(1, i, g, cos(a) * r * .95, -.06, sin(a) * r * .95));
};
const legs = (g, c, x, z, h) => { for (const a of S2) for (const b of S2) g.add(tube(.028, h, 8), c, a * x, h / 2, b * z); };
const puffs = (k, g, n, period, path) => {
  for (let i = 0; i < n; i++) { const s = k.group(0, 0, 0, 0, g); s.add(ico(.13, 1), 0xffffff, 0, 0, 0, { f: 'soft' }); s.shadow = false; k.tick(s, t => { const v = (t / period + i / n) % 1; s.pos = path(v, i); s.size(.5 + v * 1.3); s.opacity = .85 * (1 - v); }); }
};

const ITEMS = {
  campfire(k) {
    const g = k.group();
    for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; k.rock(.42, i, g, cos(a) * .34, 0, sin(a) * .34); }
    for (let i = 0; i < 3; i++) g.add(tube(.045, .5, 8), 0x8a5a3b, 0, .1, 0, { rot: [PI / 2, i * 1.05, 0] });
    [[.17, .52, 0xff7a2f], [.12, .38, 0xffb52e], [.07, .24, 0xfff0a0]].forEach(([r, h, c], i) => { const f = k.group(0, .1, 0, 0, g); f.add(cone(r, .01, h, 7), c, 0, 0, 0, { f: 'glow' }); f.shadow = false; k.tick(f, t => { f.size(1 + .14 * sin(t * (9 - i * 1.5) + i)); f.rot[1] = t * 1.5; }); });
    for (const [x, z, r] of [[.75, .15, .3], [-.55, .5, -.9]]) g.add(tube(.1, .6, 10), 0xa8714a, x, .1, z, { rot: [PI / 2, r, 0] });
    k.lamp(0xff9a3c, 2.2, 4.5, g, .7);
    return g;
  },
  snowman(k) {
    const g = k.group();
    for (const [r, y] of [[.36, .3], [.26, .78], [.19, 1.14]]) g.add(ball(r), 0xffffff, 0, y, 0, { f: 'soft' });
    g.add(cone(.045, .004, .24, 8), 0xff8a34, 0, 1.13, .17, { rot: [PI / 2, 0, 0] });
    for (const s of S2) { g.add(ball(.024), 0x2a2550, s * .07, 1.2, .17); g.add(tube(.018, .5, 6), 0x7a5138, s * .42, .9, 0, { rot: [0, 0, s * -.95] }); }
    for (const y of [.68, .8, .92]) g.add(ball(.026), 0x2a2550, 0, y, .25);
    g.add(tube(.2, .07), 0xe5484d, 0, .99, 0); g.add(box(.09, .26, .04, .02), 0xe5484d, .12, .86, .22, { rot: [-.2, 0, -.15] });
    g.add(tube(.22, .03), 0x2a2550, 0, 1.3, 0); g.add(tube(.14, .24), 0x2a2550, 0, 1.42, 0);
    return g;
  },
  tent(k) {
    const g = k.group();
    g.add(prism([-.72, 0, .72, 0, 0, .98], 1.25), 0xffc93c); g.add(prism([-.3, 0, .3, 0, 0, .7], .02), 0x2a2550, 0, 0, .635);
    g.add(prism([-.36, 0, -.24, 0, 0, .72, 0, .84], .05), 0xff7a59, 0, 0, .64, { rot: [0, -.25, 0] }); g.add(box(1.6, .03, .12), 0xff7a59, 0, .99, 0, { rot: [0, PI / 2, 0] });
    g.add(tube(.02, .36, 6), k.look.trunk, 0, 1.1, .6); g.add(prism([0, 0, .26, .09, 0, .18], .015), 0x5b4cf0, 0, 1.12, .6);
    k.lamp(0xffc24d, .7, 2.4, g, .4);
    return g;
  },
  lamps(k) {
    const g = k.group();
    for (const [x, z] of [[1.05, .75], [-1.05, .6], [.85, -1.05], [-.95, -.95]]) {
      g.add(cone(.1, .07, .1, 8), 0x2a2550, x, 0, z); g.add(tube(.028, 1.15, 10), 0x2a2550, x, .62, z);
      g.add(ball(.12), k.sky.dark ? 0xffe6a0 : 0xfff6da, x, 1.26, z, { f: k.sky.dark ? 'glow' : 'soft' }); g.add(cone(.15, .03, .09, 8), 0x2a2550, x, 1.34, z);
    }
    k.lamp(0xffd890, 1.5, 4.6, g, 1.5);
    return g;
  },
  boat(k) {
    const orbit = k.group(), g = k.group(7.2, .06, 0, PI / 2, orbit);
    g.add(prism([-.62, .32, -.42, 0, .42, 0, .72, .36], .5), 0xe5543c); g.add(box(1.16, .06, .52, .02), 0xfff2de, 0, .34, 0); g.add(tube(.03, 1.6, 8), k.look.trunk, 0, 1.1, 0);
    g.add(prism([.06, .5, .72, .5, .06, 1.85], .03), 0xffffff, 0, 0, 0, { f: 'soft' }); g.add(prism([-.06, .55, -.06, 1.55, -.5, .55], .03), 0xffc93c);
    k.tick(g, t => { orbit.rot[1] = -.75 + t / 75 * PI * 2; g.rot[2] = .07 * wave(t, 2.8); });
    return orbit;
  },
  firtree(k) {
    const g = k.group(), c = [0xe5484d, 0xffc93c, 0x3aa8ee, 0xff8ab8, 0xffffff];
    g.add(box(.5, .26, .5, .04), 0xe5484d, 0, .13, 0); g.add(tube(.09, .3, 8), k.look.trunk, 0, .38, 0);
    [.86, .7, .52, .34].forEach((r, i) => g.add(cone(r, .05, .78, 10), 0x2e8b57, 0, .42 + i * .46, 0, { rot: [0, i * .3, 0] }));
    // Дві гірлянди блимають по черзі.
    const lights = [k.group(0, 0, 0, 0, g), k.group(0, 0, 0, 0, g)];
    for (let i = 0; i < 30; i++) { const t = i / 30, a = t * 19, y = .52 + t * 1.6, r = (.86 - t * .66) * .9; (i % 2 ? g : lights[i / 2 % 2]).add(ball(.052), c[i % 5], cos(a) * r, y, sin(a) * r, { f: i % 2 ? 'gloss' : 'glow' }); }
    lights.forEach((l, i) => { l.shadow = false; k.tick(l, t => { l.opacity = .62 + .38 * wave(t, 1.4, i / 2); }); });
    const star = k.group(0, 2.72, 0, 0, g);
    for (let j = 0; j < 5; j++) { const a = j / 5 * PI * 2; star.add(prism([-.075, 0, .075, 0, 0, .24], .08), 0xffd84d, -sin(a) * .055, cos(a) * .055, 0, { f: 'glow', rot: [0, 0, a] }); }
    k.tick(star, t => { star.rot[1] = t / 6 * PI * 2; });
    [[.62, .5, .26, 0x5b4cf0], [-.55, .62, .22, 0xff7a59], [.1, .85, .2, 0xffc93c]].forEach(([x, z, s, col], j) => { g.add(box(s, s * .85, s, .02), col, x, s * .42, z, { rot: [0, j, 0] }); g.add(box(s * 1.03, s * .87, .045), 0xffffff, x, s * .42, z, { rot: [0, j, 0] }); });
    k.lamp(0xffc98a, 1.3, 4, g, 1.6);
    return g;
  },
  fountain(k) {
    const g = k.group(), w = k.look.water;
    g.add(tube(.62, .2, 32), 0xe6e1d8, 0, .1, 0); g.add(tube(.53, .04, 32), w, 0, .2, 0, { f: 'gloss' }); g.add(cone(.13, .08, .55, 10), 0xe6e1d8, 0, .15, 0); g.add(cone(.08, .3, .12, 20), 0xe6e1d8, 0, .66, 0); g.add(tube(.26, .02, 24), w, 0, .785, 0, { f: 'gloss' });
    const jet = k.group(0, .78, 0, 0, g); jet.add(cone(.05, .02, .4, 10), 0xddf5ff, 0, 0, 0, { f: 'soft' }); k.tick(jet, t => jet.size(1.02 + .13 * wave(t, 1)));
    for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2, d = k.group(0, 1.15, 0, 0, g); d.add(ball(.036), 0xddf5ff, 0, 0, 0, { f: 'soft' }); d.shadow = false; k.tick(d, t => { const v = (t / .9 + i / 10) % 1; d.pos = [cos(a) * .4 * v, 1.15 + 1.1 * v - 2 * v * v, sin(a) * .4 * v]; }); }
    return g;
  },
  lighthouse(k) {
    const g = k.group(); islet(k, 1.25, g);
    const t = k.group(0, .4, 0, 0, g), r = [.52, .46, .4, .34, .29];
    for (let i = 0; i < 4; i++) t.add(cone(r[i], r[i + 1], .55, 16), i % 2 ? 0xe5543c : 0xffffff, 0, i * .55, 0);
    t.add(tube(.42, .08), 0x2a2550, 0, 2.24, 0); t.add(tube(.2, .36, 14), 0xffe680, 0, 2.45, 0, { f: 'glow' }); t.add(cone(.34, .02, .36, 12), 0xe5543c, 0, 2.63, 0); t.add(box(.2, .36, .06, .02), 0x5b4cf0, 0, .2, .49);
    if (k.sky.dark) { const b = k.group(0, 2.45, 0, 0, t); for (const s of [0, PI]) b.add(cone(.08, .95, 5, 20), 0x6a5c30, 0, 0, 0, { f: 'glow', rot: [0, s, -PI / 2] }); b.blend = 'add'; b.opacity = .24; b.shadow = false; k.tick(b, t => { b.rot[1] = t / 9 * PI * 2; }); }
    return g;
  },
  balloon(k) {
    const g = k.group(), b = k.group(0, 0, 0, 0, g), n = 12, c = [0xff7a59, 0xfff2de, 0x5b4cf0, 0xfff2de];
    const p = (a, t) => { const r = Math.max(.001, t < .32 ? .2 + t / .32 * .62 : .92 * sin(PI * (.34 + (t - .32) / .68 * .66)) * 1.02); return [cos(a) * r, t * 2.1, sin(a) * r]; };
    for (let i = 0; i < n; i++) { const a = i / n * PI * 2, d = (i + 1) / n * PI * 2, l = []; for (let j = 0; j < 10; j++) { const s = j / 10, e = (j + 1) / 10; l.push([p(a, s), p(a, e), p(d, s)], [p(d, s), p(a, e), p(d, e)]); } b.add(tris(l), c[i % 4], 0, .5, 0); }
    b.add(box(.38, .28, .38, .05), 0xa8714a);
    for (const x of S2) for (const z of S2) b.add(tube(.01, .42, 5), 0x7a5138, x * .16, .33, z * .16);
    k.tick(b, t => { b.pos[1] = .15 + .15 * wave(t, 5.6); b.rot[1] = t / 40 * PI * 2; });
    return g;
  },
  rocket(k) {
    const g = k.group(); islet(k, 1.35, g); g.add(tube(.72, .1, 28), 0xc9c6c4, 0, .42, 0);
    const r = k.group(0, .62, 0, 0, g);
    r.add(cone(.26, .36, .5, 18), 0xffffff); r.add(cone(.36, .33, .95, 18), 0xffffff, 0, .5, 0); r.add(cone(.33, .02, .72, 18), 0xff7a59, 0, 1.45, 0); r.add(tube(.365, .1), 0x5b4cf0, 0, .55, 0);
    r.add(tube(.15, .08), 0xffc93c, 0, 1.12, .31, { rot: [PI / 2, 0, 0] }); r.add(tube(.105, .1), 0x8fd4f5, 0, 1.12, .32, { f: 'gloss', rot: [PI / 2, 0, 0] });
    for (let i = 0; i < 3; i++) k.group(0, 0, 0, i / 3 * PI * 2 + .5, r).add(prism([.24, .05, .66, -.2, .62, .22, .3, .68], .07), 0xff7a59);
    puffs(k, r, 9, 2.4, (v, i) => [cos(i * .7) * .95 * v, -.06 + .16 * v, sin(i * .7) * .95 * v]);
    return g;
  },
  ferris(k) {
    const g = k.group(), c = [0x5b4cf0, 0xffc93c, 0x22c07a, 0xff8ab8]; islet(k, 1.75, g);
    for (const s of S2) for (const z of [-.26, .26]) g.add(tube(.06, 2.75, 8), 0xffffff, s * .5, 1.72, z, { rot: [0, 0, s * .37] });
    const w = k.group(0, 3, 0, 0, g), hangs = [];
    for (const z of [-.18, .18]) w.add(torus(1.75, .05, 48), 0xff7a59, 0, 0, z, { rot: [PI / 2, 0, 0] });
    w.add(tube(.16, .6), 0xffc93c, 0, 0, 0, { rot: [PI / 2, 0, 0] });
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * PI * 2; w.add(tube(.028, 1.75, 6), 0xfff2de, sin(a) * .87, cos(a) * .87, 0, { rot: [0, 0, -a] });
      const h = k.group(sin(a) * 1.75, cos(a) * 1.75, 0, 0, w); hangs.push(h);
      h.add(box(.44, .3, .42, .08), c[i % 4], 0, -.36, 0); h.add(box(.5, .06, .48, .03), 0xffffff, 0, -.1, 0); if (k.sky.dark) h.add(ball(.06), 0xffe680, 0, .02, .24, { f: 'glow' });
    }
    k.tick(w, t => { w.rot[2] = -t / 26 * PI * 2; for (const h of hangs) h.rot[2] = -w.rot[2]; });
    return g;
  },
  cat(k) {
    const g = k.group(), c = 0xf2a03d; legs(g, c, .06, .11, .14);
    g.add(capsule(.09, .36), c, 0, .2, 0, { rot: [PI / 2, 0, 0] }); g.add(ball(.115), c, 0, .33, .19);
    for (const s of S2) { g.add(cone(.042, .004, .09, 4), c, s * .062, .415, .19); g.add(ball(.015), 0x2a2550, s * .042, .35, .293); }
    g.add(ball(.045), 0xfff2de, 0, .3, .277, { scale: [1.2, .8, .8] }); for (const z of [-.08, 0, .08]) g.add(tube(.092, .024, 16), 0xd9812a, 0, .2, z, { rot: [PI / 2, 0, 0] });
    const tail = k.group(0, .24, -.17, 0, g); tail.add(capsule(.026, .3), c, 0, .12, -.05, { rot: [-.4, 0, 0] }); k.tick(tail, t => { tail.rot[2] = .5 * wave(t, 3); });
    return g;
  },
  dog(k) {
    const g = k.group(), c = 0xc98b5a; legs(g, 0xfff2de, .07, .13, .18);
    g.add(capsule(.105, .42), c, 0, .25, 0, { rot: [PI / 2, 0, 0] }); g.add(ball(.13), c, 0, .42, .22); g.add(ball(.07), 0xfff2de, 0, .385, .33, { scale: [1, .8, 1.1] }); g.add(ball(.024), 0x2a2550, 0, .41, .405);
    for (const s of S2) { g.add(ball(.05), 0x8a5a3b, s * .125, .41, .2, { scale: [.5, 1.5, .9] }); g.add(ball(.017), 0x2a2550, s * .05, .455, .33); }
    g.add(tube(.112, .03), 0xe5484d, 0, .33, .14, { rot: [1, 0, 0] });
    const tail = k.group(0, .31, -.2, 0, g); tail.add(capsule(.025, .2), c, 0, .08, -.04, { rot: [-.5, 0, 0] }); k.tick(tail, t => { tail.rot[2] = .6 * wave(t, .56); });
    return g;
  },
  penguin(k) {
    const g = k.group();
    g.add(ball(.2), 0x2b3358, 0, .26, 0, { scale: [1, 1.25, .95] }); g.add(ball(.165), 0xffffff, 0, .25, .06, { scale: [.95, 1.2, .92] }); g.add(ball(.14), 0x2b3358, 0, .55, 0);
    for (const s of S2) {
      g.add(ball(.068), 0xffffff, s * .048, .55, .085); g.add(ball(.017), 0x1b1a33, s * .05, .57, .148); g.add(ball(.055), 0xff9a2e, s * .08, .02, .06, { scale: [1, .4, 1.5] });
      const w = k.group(s * .19, .38, 0, 0, g); w.add(ball(.06), 0x2b3358, s * .015, -.11, 0, { scale: [.4, 2.1, 1.2] }); k.tick(w, t => { const v = t % 2.4; w.rot[2] = v < .8 ? s * .7 * Math.abs(sin(v / .4 * PI)) : 0; });
    }
    g.add(cone(.04, .004, .1, 6), 0xff9a2e, 0, .52, .13, { rot: [PI / 2, 0, 0] }); g.add(tube(.145, .05), 0xff7a59, 0, .44, 0);
    return g;
  },
  dolphin(k) {
    const holder = k.group(), pivot = k.group(0, -.55, 0, 0, holder), g = k.group(0, 1.15, 0, 0, pivot), c = 0x5e8fd6;
    g.add(ball(.24), c, 0, 0, 0, { f: 'gloss', scale: [2.1, .92, .88] }); g.add(ball(.2), 0xdcebfa, .02, -.06, 0, { scale: [2, .8, .8] }); g.add(cone(.075, .03, .24, 10), c, .44, -.02, 0, { rot: [0, 0, -PI / 2] });
    g.add(prism([-.16, 0, .12, 0, -.14, .24], .04), c, -.02, .19, 0); g.add(prism([-.02, -.02, .1, 0, -.02, .02], .1), c, -.5, 0, 0); g.add(box(.13, .03, .44, .015), c, -.54, 0, 0);
    for (const s of S2) { g.add(box(.1, .02, .2, .01), c, .08, -.12, s * .2, { rot: [s * .5, 0, 0] }); g.add(ball(.02), 0x1b1a33, .33, .04, s * .15); }
    if (k.still) { pivot.rot[2] = .15; return holder; }
    k.tick(pivot, t => { pivot.rot[2] = .35 - Math.min(1, t % 3.8 / 3.4) * PI * 2; });
    return holder;
  },
  dragon(k) {
    const orbit = k.group(), g = k.group(4.2, 0, 0, 0, orbit), c = 0x3fbf8a, belly = 0xffe9a8;
    g.add(ball(.3), c, 0, 0, 0, { scale: [.95, .9, 1.5] }); g.add(ball(.25), belly, 0, -.07, -.02, { scale: [.85, .85, 1.5] }); g.add(cone(.17, .11, .38, 10), c, 0, .12, -.36, { rot: [-.7, 0, 0] }); g.add(ball(.2), c, 0, .45, -.62); g.add(box(.2, .13, .24, .06), c, 0, .4, -.8);
    for (const s of S2) {
      g.add(ball(.036), 0x2a2550, s * .11, .51, -.77); g.add(cone(.04, .006, .2, 6), belly, s * .09, .6, -.54, { rot: [.5, 0, s * -.2] });
      const w = k.group(s * .2, .14, 0, 0, g); w.add(prism(s > 0 ? [0, 0, .95, .12, .7, .55, .1, .5] : [-.1, .5, -.7, .55, -.95, .12, 0, 0], .04), 0x2fa3a0, 0, 0, .2, { rot: [-PI / 2, 0, 0] }); k.tick(w, t => { w.rot[2] = s * (.12 + .48 * wave(t, .76)); });
    }
    for (let i = 0; i < 5; i++) g.add(ball(.17 - i * .028), c, sin(i * .7) * .06, -.02 + i * .03, .42 + i * .19);
    g.add(cone(.12, .005, .24, 4), 0xff7a59, .04, .12, 1.32, { rot: [PI / 2, 0, 0] }); for (let i = 0; i < 4; i++) g.add(cone(.06, .004, .14, 4), 0xff7a59, 0, .24 - i * .03, -.24 + i * .19);
    if (k.still) { g.pos = [0, 0, 0]; g.rot[1] = 2.4; return orbit; }
    k.tick(g, t => { orbit.rot[1] = -.4 + t / 17 * PI * 2; g.pos[1] = .2 * wave(t, 3.4); });
    return orbit;
  }
};
