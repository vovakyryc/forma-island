// Кольори острова за порою року й купленим виглядом, небо за годиною доби.
const base = {
  id: 'summer', grass: 0x92cf60, patch: 0x7cbd52, sand: 0xf4dca0, soil: 0x96603f, leaf: [0x4fae5a, 0x6cc364, 0x3a9658], needles: 0x3a9658, trunk: 0xc58a56, path: 0xf4dca0,
  water: 0x3aa8ee, shallow: 0x7fe3d8, sea: 0x2fb0c0, snow: false, falling: '', flowers: [0xff7a59, 0xffffff, 0xffc93c, 0xff8ab8], hour: ''
};
const L = {
  summer: {},
  winter: { grass: 0xeaf4fa, patch: 0xd3e6f1, sand: 0xe9dcc0, leaf: [0x3f8f6b, 0x4fa27a, 0x2f7a5c], needles: 0x2f7a5c, path: 0xd9cdb4, water: 0x8fd0ee, shallow: 0xa6e4e6, sea: 0x3e9fbf, snow: true, falling: 'snow', flowers: [0xe5484d, 0xe5484d, 0xffffff, 0xf2b8c6] },
  spring: { grass: 0xa6dd6e, patch: 0x8fcb5c, leaf: [0x7ccb62, 0x9adb78, 0x5db457], needles: 0x4fa864, flowers: [0xff8ab8, 0xffffff, 0xffd84d, 0xb39bff] },
  autumn: { grass: 0xc9c65a, patch: 0xb3ac48, leaf: [0xf08a32, 0xf7b638, 0xd9542e], needles: 0x6f9145, sea: 0x3a9db0, falling: 'leaves', flowers: [0xd9542e, 0xf7b638, 0xfff0d0, 0xc64b7a] },
  sakura: { grass: 0xa9db7e, patch: 0x93c96c, leaf: [0xffb3cf, 0xffcadd, 0xff94bc], needles: 0xff9cc2, trunk: 0x8a5a4a, falling: 'petals', flowers: [0xffffff, 0xff8ab8, 0xffd84d, 0xffffff] },
  candy: { grass: 0xffb6d0, patch: 0xff9dbf, sand: 0xfff1d6, soil: 0x8e5340, leaf: [0x8fe8cf, 0xb9a2ff, 0xffe07a], needles: 0x8fe8cf, trunk: 0xffffff, path: 0xfff1d6, water: 0xb78bff, shallow: 0xffd3ec, sea: 0x7fb6f5, flowers: [0xffffff, 0xffe07a, 0xb9a2ff, 0x8fe8cf] },
  neon: { grass: 0x2a2168, patch: 0x3a2d8c, sand: 0x4b3aa8, soil: 0x1b1444, leaf: [0x19e3c2, 0xff4fd8, 0x5ca8ff], needles: 0x19e3c2, trunk: 0x6e5be0, path: 0x6e5be0, water: 0x18c8ff, shallow: 0x5a3be0, sea: 0x1a1150, falling: 'sparks', flowers: [0xff4fd8, 0x19e3c2, 0xffe14d, 0x5ca8ff], hour: 'night' }
};
export function lookOf(id, month) {
  if (!L[id]) id = [12, 1, 2].includes(month) ? 'winter' : month < 6 ? 'spring' : month < 9 ? 'summer' : 'autumn';
  return { ...base, ...L[id], id };
}
export const hourOf = (date, dark) => { if (dark) return 'night'; const h = date.getHours(); return h >= 6 && h < 17 ? 'day' : h >= 17 && h < 21 ? 'evening' : 'night'; };

const mix = (a, b, t) => [16, 8, 0].reduce((o, s) => { const x = a >> s & 255, y = b >> s & 255; return o | Math.max(0, Math.min(255, Math.round(x + (y - x) * t))) << s; }, 0);
const FALL = {
  snow: { count: 380, size: .05, speed: .85, color: 0xffffff }, petals: { count: 90, size: .1, speed: .7, color: 0xffb3cf, flat: true },
  leaves: { count: 90, size: .11, speed: .75, color: 0xf08a32, flat: true }, sparks: { count: 130, size: .05, speed: -.6, color: 0x19e3c2 }
};
export function skyOf(hour, look) {
  hour = look.hour || hour;
  const s = {
    day: { top: look.snow ? 0x8cc7ec : 0x6cc4f0, mid: look.snow ? 0xc3e2f3 : 0xb4e4f5, horizon: look.snow ? 0xecf6fa : 0xe9f8f4, sun: 0xfff0da, sunPower: .98, ambient: 0xddebf5, ambPower: .56, shade: 0, tint: 0, dark: false },
    evening: { top: 0x7c6bd6, mid: 0xf29ba6, horizon: 0xffd2a0, sun: 0xffb98a, sunPower: .95, ambient: 0xc9b4e6, ambPower: .56, shade: .32, tint: 0x8a5cb8, dark: false },
    night: { top: 0x0a1030, mid: 0x1b2560, horizon: 0x3b4694, sun: 0x9db4ff, sunPower: .5, ambient: 0x6c78c8, ambPower: .62, shade: .72, tint: 0x101a4c, dark: true }
  }[hour];
  if (look.id === 'neon') { s.ambPower = .95; s.sunPower = .7; }
  return { ...s, hour, near: mix(look.shallow, s.tint, s.shade), deep: mix(look.sea, s.tint, s.shade), fall: FALL[look.falling] || null, lights: [] };
}
