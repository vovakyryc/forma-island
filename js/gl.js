// Маленький 3D-рушій для острова: сітки з плоскими гранями, сонце з тінню, ліхтарі, море й снігопад.
// Нічого не завантажує ззовні.

const { sin, cos, PI, hypot, max, min, sqrt } = Math;
const norm = v => { const l = hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// ---------- Фігури. Кожна — плоскі списки трикутників p і нормалей n.
class Geo {
  p = []; n = [];
  tri(a, b, c, na, nb, nc) {
    const f = cross(sub(b, a), sub(c, a));
    if (na && dot(f, na) + dot(f, nb) + dot(f, nc) < 0) { [b, c] = [c, b]; [nb, nc] = [nc, nb]; }
    if (!na) na = nb = nc = norm(f);
    this.p.push(...a, ...b, ...c); this.n.push(...na, ...nb, ...nc);
  }
  quad(a, b, c, d, na, nb, nc, nd) { this.tri(a, b, c, na, nb, nc); this.tri(a, c, d, na, nc, nd); }
}
const memo = new Map();
const cached = (name, make) => (...a) => { const k = name + a; let g = memo.get(k); if (!g) memo.set(k, g = make(...a)); return g; };

export const box = cached('box', (w, h, d, r = 0) => {
  const g = new Geo(), H = [w / 2, h / 2, d / 2]; r = min(r, ...H);
  for (let ax = 0; ax < 3; ax++) for (const s of [-1, 1]) {
    const u = (ax + 1) % 3, v = (ax + 2) % 3;
    const cuts = i => r > .004 ? [-H[i], -H[i] + r, H[i] - r, H[i]] : [-H[i], H[i]];
    const cu = cuts(u), cv = cuts(v);
    const at = (a, b) => {
      const p = []; p[ax] = s * H[ax]; p[u] = a; p[v] = b;
      const n0 = [0, 0, 0]; n0[ax] = s;
      if (r <= .004) return [p, n0];
      const inner = p.map((x, i) => max(-H[i] + r, min(H[i] - r, x))), n = norm(sub(p, inner));
      return [inner.map((x, i) => x + n[i] * r), n];
    };
    for (let i = 0; i < cu.length - 1; i++) for (let j = 0; j < cv.length - 1; j++) {
      const A = at(cu[i], cv[j]), B = at(cu[i + 1], cv[j]), C = at(cu[i + 1], cv[j + 1]), D = at(cu[i], cv[j + 1]);
      g.quad(A[0], B[0], C[0], D[0], A[1], B[1], C[1], D[1]);
    }
  }
  return g;
});

// Гранчастий зрізаний конус, основа на y = 0.
export const cone = cached('cone', (bottom, top, h, n = 8) => {
  const g = new Geo(), p = (i, r, y) => { const a = i / n * PI * 2; return [cos(a) * r, y, sin(a) * r]; };
  for (let i = 0; i < n; i++) {
    const a = p(i, bottom, 0), b = p(i + 1, bottom, 0), c = p(i + 1, top, h), d = p(i, top, h);
    if (bottom > 0) g.tri(a, d, b);
    if (top > 0) g.tri(b, d, c);
    if (bottom > 0) g.tri([0, 0, 0], a, b);
    if (top > 0) g.tri([0, h, 0], c, d);
  }
  return g;
});

// Поверхня обертання навколо y: рядки [радіус, висота, нормаль по r, нормаль по y].
const lathe = (g, rows, n) => {
  const at = (r, i) => { const a = i / n * PI * 2; return [[cos(a) * r[0], r[1], sin(a) * r[0]], norm([cos(a) * r[2], r[3], sin(a) * r[2]])]; };
  for (let k = 0; k < rows.length - 1; k++) for (let i = 0; i < n; i++) {
    const A = at(rows[k], i), B = at(rows[k], i + 1), C = at(rows[k + 1], i + 1), D = at(rows[k + 1], i);
    if (rows[k][0] > 1e-5) g.tri(A[0], B[0], C[0], A[1], B[1], C[1]);
    if (rows[k + 1][0] > 1e-5) g.tri(A[0], C[0], D[0], A[1], C[1], D[1]);
  }
  return g;
};
// Гладкий циліндр, центр у середині.
export const tube = cached('tube', (r, h, n = 20) => {
  const g = new Geo(), y = h / 2;
  lathe(g, [[r, -y, 1, 0], [r, y, 1, 0]], n); lathe(g, [[0, y, 0, 1], [r, y, 0, 1]], n); lathe(g, [[r, -y, 0, -1], [0, -y, 0, -1]], n);
  return g;
});
export const capsule = cached('capsule', (r, h, n = 14) => {
  const rows = [], y = h / 2 - r;
  for (let i = 0; i <= 5; i++) { const a = -PI / 2 + i / 5 * PI / 2; rows.push([cos(a) * r, -y + sin(a) * r, cos(a), sin(a)]); }
  for (let i = 0; i <= 5; i++) { const a = i / 5 * PI / 2; rows.push([cos(a) * r, y + sin(a) * r, cos(a), sin(a)]); }
  return lathe(new Geo(), rows, n);
});
// Кільце у площині xz.
export const torus = cached('torus', (R, r, n = 36, m = 8) => {
  const g = new Geo(), at = (i, j) => { const a = i / n * PI * 2, b = j / m * PI * 2, N = [cos(a) * cos(b), sin(b), sin(a) * cos(b)]; return [[cos(a) * R + N[0] * r, N[1] * r, sin(a) * R + N[2] * r], N]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const A = at(i, j), B = at(i + 1, j), C = at(i + 1, j + 1), D = at(i, j + 1); g.quad(A[0], B[0], C[0], D[0], A[1], B[1], C[1], D[1]); }
  return g;
});

const icoTris = cached('icoTris', sub => {
  const t = (1 + sqrt(5)) / 2;
  const v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(norm);
  const f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
  let tris = f.map(q => q.map(i => v[i]));
  const mid = (a, b) => norm([a[0] + b[0], a[1] + b[1], a[2] + b[2]]);
  for (let i = 0; i < sub; i++) tris = tris.flatMap(([a, b, c]) => { const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a); return [[a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]]; });
  return tris;
});
// Гранчаста куля (крони, камені). jitter робить її нерівною.
export const ico = cached('ico', (r, sub = 1, jitter = 0, seed = 0) => {
  const g = new Geo(), s = seed * 1.7;
  const push = p => { const k = r * (jitter ? 1 + jitter * 2 * sin(p[0] * 5.1 + s) * sin(p[1] * 4.3 + s * 1.3) * sin(p[2] * 6.2 + s * .7) : 1); return p.map(x => x * k); };
  for (const [a, b, c] of icoTris(sub)) g.tri(push(a), push(b), push(c));
  return g;
});
export const ball = cached('ball', r => {
  const g = new Geo(), m = p => p.map(x => x * r);
  for (const [a, b, c] of icoTris(r < .075 ? 1 : 2)) g.tri(m(a), m(b), m(c), a, b, c);
  return g;
});
// Витягнутий опуклий многокутник: дах, вітрило.
export const prism = cached('prism', (flat, depth) => {
  const pts = []; for (let i = 0; i < flat.length; i += 2) pts.push([flat[i], flat[i + 1]]);
  const g = new Geo(), f = pts.map(p => [p[0], p[1], depth / 2]), b = pts.map(p => [p[0], p[1], -depth / 2]);
  for (let i = 1; i < pts.length - 1; i++) { g.tri(f[0], f[i], f[i + 1]); g.tri(b[0], b[i + 1], b[i]); }
  for (let i = 0; i < pts.length; i++) { const j = (i + 1) % pts.length; g.tri(b[i], f[j], f[i]); g.tri(b[i], b[j], f[j]); }
  return g;
});
export const tris = list => { const g = new Geo(); for (const t of list) g.tri(...t); return g; };
export const ribbon = (w, h) => { const g = new Geo(), n = 12, N = [0, 0, 1]; for (let i = 0; i < n; i++) { const a = i / n * w, b = (i + 1) / n * w; g.quad([a, -h / 2, 0], [b, -h / 2, 0], [b, h / 2, 0], [a, h / 2, 0], N, N, N, N); } return g; };

// Берег острова в напрямку кута a.
export const coast = (a, s = 1) => 5.5 * s * (1 + .06 * sin(3 * a + 1) + .035 * sin(5 * a));
export const onGrass = (x, z, margin = .45) => hypot(x, z) < coast(Math.atan2(-z, x), .95) - margin;
export const slab = (s, bottom, top, bevel, belly = 0) => {
  const n = 120, rings = [[-belly, bottom], [0, bottom + (top - bottom) * .4]], g = new Geo();
  for (let k = 0; k <= 5; k++) { const a = k / 5 * PI / 2; rings.push([-bevel * (1 - cos(a)), top - bevel + bevel * sin(a)]); }
  const P = rings.map(([o, y]) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * PI * 2, r = coast(a, s) + o; return [cos(a) * r, y, -sin(a) * r]; }));
  const N = P.map((ring, k) => ring.map((p, i) => {
    const up = P[min(k + 1, P.length - 1)][i], dn = P[max(k - 1, 0)][i], q = ring[(i + 1) % n], w = ring[(i - 1 + n) % n];
    return k === P.length - 1 ? [0, 1, 0] : norm(cross(sub(q, w), sub(up, dn)));
  }));
  for (let k = 0; k < P.length - 1; k++) for (let i = 0; i < n; i++) g.quad(P[k][i], P[k][i + 1], P[k + 1][i + 1], P[k + 1][i], N[k][i], N[k][i + 1], N[k + 1][i + 1], N[k + 1][i]);
  const L = P[P.length - 1], U = [0, 1, 0];
  for (let i = 0; i < n; i++) g.tri([0, top, 0], L[i], L[i + 1], U, U, U);
  return g;
};
export const shore = (inner, outer) => {
  const n = 120, g = new Geo(), U = [0, 1, 0], at = (i, s) => { const a = i / n * PI * 2, r = coast(a, s); return [cos(a) * r, 0, -sin(a) * r]; };
  for (let i = 0; i < n; i++) g.quad(at(i, inner), at(i + 1, inner), at(i + 1, outer), at(i, outer), U, U, U, U);
  return g;
};

// ---------- Вузли сцени. Поворот як у SceneKit: спершу x, тоді y, тоді z.
const rotM = (x, y, z) => {
  const a = cos(x), b = sin(x), c = cos(y), d = sin(y), e = cos(z), f = sin(z);
  return [c * e, c * f, -d, b * d * e - a * f, b * d * f + a * e, b * c, a * d * e + b * f, a * d * f - b * e, a * c];
};
const FIN = { matte: 0, soft: 85, gloss: 170, glow: 255 };

export class Node {
  pos = [0, 0, 0]; rot = [0, 0, 0]; scale = [1, 1, 1]; kids = []; parent = null;
  visible = true; opacity = 1; shadow = true; wave = 0; blend = ''; tex = null;
  P = []; N = []; C = []; buf = null; count = 0; world = new Float32Array(16);
  constructor(x = 0, y = 0, z = 0, yaw = 0, parent = null) { this.pos = [x, y, z]; this.rot[1] = yaw; if (parent) parent.append(this); }
  append(n) { n.parent?.kids.splice(n.parent.kids.indexOf(n), 1); n.parent = this; this.kids.push(n); return n; }
  remove() { if (this.parent) { this.parent.kids.splice(this.parent.kids.indexOf(this), 1); this.parent = null; } this.free(); }
  free() { this.buf?.free(); this.buf = null; for (const k of this.kids) k.free(); }
  clear() { this.P = []; this.N = []; this.C = []; this.count = 0; this.buf?.free(); this.buf = null; }
  size(s) { this.scale = [s, s, s]; }

  // Додає фігуру прямо в сітку вузла: один вузол — один виклик малювання.
  add(g, hex, x = 0, y = 0, z = 0, o = {}) {
    const [rx, ry, rz] = o.rot || [0, 0, 0], [sx, sy, sz] = o.scale || [1, 1, 1], R = rotM(rx, ry, rz), { p, n } = g;
    const c = [hex >> 16 & 255, hex >> 8 & 255, hex & 255, FIN[o.f || 'matte']];
    for (let i = 0; i < p.length; i += 3) {
      const a = p[i] * sx, b = p[i + 1] * sy, d = p[i + 2] * sz;
      this.P.push(R[0] * a + R[3] * b + R[6] * d + x, R[1] * a + R[4] * b + R[7] * d + y, R[2] * a + R[5] * b + R[8] * d + z);
      const u = n[i] / sx, v = n[i + 1] / sy, w = n[i + 2] / sz, l = hypot(u, v, w) || 1;
      this.N.push((R[0] * u + R[3] * v + R[6] * w) / l, (R[1] * u + R[4] * v + R[7] * w) / l, (R[2] * u + R[5] * v + R[8] * w) / l);
      this.C.push(...c);
    }
    this.count = this.P.length / 3;
    return this;
  }
  // Зливає вузол з усіма дітьми в сітку іншого вузла.
  bakeInto(t, M = null) {
    const W = mul(M, this.local()), { P, N, C } = this;
    for (let i = 0; i < P.length; i += 3) {
      const [a, b, c] = [P[i], P[i + 1], P[i + 2]], [u, v, w] = [N[i], N[i + 1], N[i + 2]];
      t.P.push(W[0] * a + W[4] * b + W[8] * c + W[12], W[1] * a + W[5] * b + W[9] * c + W[13], W[2] * a + W[6] * b + W[10] * c + W[14]);
      const q = norm([W[0] * u + W[4] * v + W[8] * w, W[1] * u + W[5] * v + W[9] * w, W[2] * u + W[6] * v + W[10] * w]); t.N.push(...q);
    }
    for (const x of C) t.C.push(x);
    for (const k of this.kids) k.bakeInto(t, W);
    t.count = t.P.length / 3;
  }
  local() {
    const R = rotM(...this.rot), [a, b, c] = this.scale, m = this.m ||= new Float32Array(16);
    m[0] = R[0] * a; m[1] = R[1] * a; m[2] = R[2] * a; m[4] = R[3] * b; m[5] = R[4] * b; m[6] = R[5] * b; m[8] = R[6] * c; m[9] = R[7] * c; m[10] = R[8] * c;
    m[12] = this.pos[0]; m[13] = this.pos[1]; m[14] = this.pos[2]; m[15] = 1;
    return m;
  }
}
function mul(a, b, o = new Float32Array(16)) {
  if (!a) { o.set(b); return o; }
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
  return o;
}

// ---------- Малювання
const lin = h => [h >> 16 & 255, h >> 8 & 255, h & 255].map(v => (v / 255) ** 2.2);
const rgb = h => [h >> 16 & 255, h >> 8 & 255, h & 255].map(v => v / 255);
const LIGHTS = 6;
const HEAD = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DShadow;\n';

const VS = HEAD + `layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in vec4 c;
uniform mat4 VP,M,L;uniform float T,wave;out vec3 vN,vW,vC;out float vF;out vec3 vS;
void main(){vec3 q=p;if(wave>0.){q.z+=sin(p.x*9.-T*6.)*.1*p.x*1.4;}
vec4 w=M*vec4(q,1.);vW=w.xyz;vN=mat3(M)*n;vC=pow(c.rgb,vec3(2.2));vF=c.a*3.;vS=(L*w).xyz*.5+.5;gl_Position=VP*w;}`;
const FS = HEAD + `in vec3 vN,vW,vC;in float vF;in vec3 vS;out vec4 o;
uniform vec3 sunDir,sun,amb,ground,eye,shade;uniform float soft,opacity,px;uniform sampler2DShadow sh;
uniform int nl;uniform vec4 lp[${LIGHTS}];uniform vec3 lc[${LIGHTS}];
float shadow(float d){if(vS.x<.01||vS.x>.99||vS.y<.01||vS.y>.99||vS.z>1.)return 1.;
float b=.0009+.0035*(1.-d),s=0.;for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)s+=texture(sh,vec3(vS.xy+vec2(x,y)*px*1.3,vS.z-b));
return s/9.;}
void main(){vec3 N=normalize(vN),c=vC;if(!gl_FrontFacing&&dot(N,eye-vW)<0.)N=-N;
if(vF<2.5){float d=dot(N,sunDir),k=max(d,0.);float s=k>0.?shadow(k):1.;
vec3 l=mix(ground,amb,N.y*.5+.5)+sun*k*mix(shade,vec3(1.),s);
for(int i=0;i<nl;i++){vec3 v=lp[i].xyz-vW;float r=length(v),a=clamp(1.-r/lp[i].w,0.,1.);l+=lc[i]*a*a*(.35+.65*max(dot(N,v/max(r,.01)),0.));}
c*=l;if(vF>.5&&vF<1.5)c+=vC*soft;
if(vF>1.5){vec3 h=normalize(sunDir+normalize(eye-vW));c+=sun*pow(max(dot(N,h),0.),46.)*.42*s;}}
o=vec4(pow(c,vec3(1./2.2)),1.)*opacity;}`;

const SH_VS = HEAD + `layout(location=0) in vec3 p;uniform mat4 L,M;void main(){gl_Position=L*M*vec4(p,1.);}`;
const SH_FS = HEAD + `void main(){}`;

const SKY_VS = HEAD + `out vec2 q;void main(){q=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(q,.9999,1.);}`;
const SKY_FS = HEAD + `in vec2 q;out vec4 o;uniform vec3 R,U,F,top,mid,hor;uniform float ta,asp;
void main(){vec3 d=normalize(F+R*q.x*ta*asp+U*q.y*ta);float e=asin(clamp(d.y,-1.,1.))/1.5708;
vec3 c=mix(hor,mid,smoothstep(0.,.24,e));c=mix(c,top,smoothstep(.24,.72,e));o=vec4(c,1.);}`;

const SEA_VS = HEAD + `uniform mat4 VP;out vec2 q;void main(){q=vec2(gl_VertexID%2==0?-1.:1.,gl_VertexID<2?-1.:1.)*110.;gl_Position=VP*vec4(q.x,-1.12,q.y,1.);}`;
const SEA_FS = HEAD + `in vec2 q;out vec4 o;uniform vec3 near,deep,hor;uniform float T,glint;
void main(){float r=length(q),k=r/110.;
vec3 c=mix(near,mix(near,deep,.75),smoothstep(.05,.088,k));c=mix(c,deep,smoothstep(.08,.14,k));c=mix(c,hor,smoothstep(.36,.95,k));
float w=sin(q.x*1.9+T*.55+sin(q.y*.9))+sin(q.y*2.3-T*.42+sin(q.x*.7))+sin((q.x+q.y)*1.25+T*.33);
float l=smoothstep(.2,0.,abs(w-1.3))*smoothstep(.1,.9,sin(q.x*.83-T*.2)+sin(q.y*1.1+1.7)*.8);
c+=l*smoothstep(4.6,7.,r)*(1.-smoothstep(13.,34.,r))*glint;o=vec4(c,1.);}`;

const PT_VS = HEAD + `layout(location=0) in vec4 s;uniform mat4 VP;uniform float T,H,size,speed;out float a,al;
void main(){float y=fract(s.y+T*speed/8.),up=speed<0.?-1.:1.;y=1.-fract(s.y+T*abs(speed)/8.);if(up<0.)y=1.-y;
vec3 p=vec3((s.x-.5)*16.+sin(T*.5+s.w*6.)*.5,y*8.-.9,(s.z-.5)*16.+cos(T*.4+s.w*9.)*.5);
gl_Position=VP*vec4(p,1.);gl_PointSize=max(1.5,size*(.6+s.w*.8)*H/gl_Position.w);a=T*(1.+s.w)+s.w*6.;al=smoothstep(0.,.08,y)*(1.-smoothstep(.93,1.,y));}`;
const PT_FS = HEAD + `in float a,al;out vec4 o;uniform vec3 col;uniform float flat_;
void main(){vec2 q=gl_PointCoord*2.-1.;float c=cos(a),s=sin(a);if(flat_>0.){q=mat2(c,-s,s,c)*q;q.y*=2.2;}
float k=(1.-smoothstep(.7,1.,length(q)))*al;o=vec4(col,1.)*k;}`;

const TX_VS = HEAD + `uniform mat4 VP,M;uniform float s;out vec2 u;void main(){vec2 q=vec2(gl_VertexID%2==0?-1.:1.,gl_VertexID<2?-1.:1.);u=q*vec2(.5,-.5)+.5;gl_Position=VP*M*vec4(q*s,0.,1.);}`;
const TX_FS = HEAD + `in vec2 u;out vec4 o;uniform sampler2D t;void main(){o=texture(t,u);if(o.a<.02)discard;}`;

export class Renderer {
  constructor(canvas) {
    const gl = this.gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'default', preserveDrawingBuffer: false });
    if (!gl) throw new Error('webgl2');
    this.canvas = canvas; this.w = this.h = 1; this.dpr = 1;
    this.P = this.program(VS, FS); this.S = this.program(SH_VS, SH_FS); this.K = this.program(SKY_VS, SKY_FS);
    this.W = this.program(SEA_VS, SEA_FS); this.D = this.program(PT_VS, PT_FS); this.X = this.program(TX_VS, TX_FS);
    this.empty = gl.createVertexArray();
    this.shadowMap(2048);
    const n = 420, s = new Float32Array(n * 4); for (let i = 0; i < s.length; i++) s[i] = Math.abs(sin(i * 12.9898) * 43758.5453) % 1;
    this.dots = gl.createVertexArray(); gl.bindVertexArray(this.dots); const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, s, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
    // Світло сонця: ортогональний куб навколо острова.
    const z = this.sunDir = norm([-10, 16, 9]), x = norm(cross([0, 1, 0], z)), y = cross(z, x), k = 1 / 9.2, d = 1 / 21;
    this.L = new Float32Array([x[0] * k, y[0] * k, -z[0] * d, 0, x[1] * k, y[1] * k, -z[1] * d, 0, x[2] * k, y[2] * k, -z[2] * d, 0, 0, 0, 0, 1]);
  }
  program(vs, fs) {
    const gl = this.gl, p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(o));
      gl.attachShader(p, o);
    }
    gl.linkProgram(p);
    const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0; i < n; i++) { const a = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[a] = gl.getUniformLocation(p, a); }
    return { p, u };
  }
  shadowMap(n) {
    const gl = this.gl; if (this.st) { gl.deleteTexture(this.st); gl.deleteFramebuffer(this.sf); }
    this.sn = n; this.st = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.st);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, n, n);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    this.sf = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.sf); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.st, 0);
    gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }
  resize(w, h, dpr) {
    this.w = w; this.h = h; this.dpr = dpr; const W = Math.round(w * dpr), H = Math.round(h * dpr);
    if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; }
  }
  upload(n) {
    const gl = this.gl, c = n.count, a = new ArrayBuffer(c * 20), f = new Float32Array(a), b = new Int8Array(a), u = new Uint8Array(a);
    for (let i = 0; i < c; i++) {
      f[i * 5] = n.P[i * 3]; f[i * 5 + 1] = n.P[i * 3 + 1]; f[i * 5 + 2] = n.P[i * 3 + 2];
      for (let k = 0; k < 3; k++) b[i * 20 + 12 + k] = n.N[i * 3 + k] * 127;
      for (let k = 0; k < 4; k++) u[i * 20 + 16 + k] = n.C[i * 4 + k];
    }
    const vao = gl.createVertexArray(), vbo = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, a, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.BYTE, true, 20, 12);
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 20, 16);
    gl.bindVertexArray(null);
    n.buf = { vao, free() { gl.deleteVertexArray(vao); gl.deleteBuffer(vbo); } };
  }
  texture(source) {
    const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); return t;
  }
  // Камера: ціль, поворот, нахил, відстань.
  look(s, fov, aspect) {
    const ta = Math.tan(fov / 2), cy = cos(s.yaw), sy = sin(s.yaw), cp = cos(s.pitch), sp = sin(s.pitch);
    const R = [cy, 0, -sy], B = [sy * cp, sp, cy * cp], U = cross(B, R), eye = [s.x + B[0] * s.d, s.y + B[1] * s.d, s.z + B[2] * s.d];
    const V = new Float32Array([R[0], U[0], B[0], 0, R[1], U[1], B[1], 0, R[2], U[2], B[2], 0, -dot(R, eye), -dot(U, eye), -dot(B, eye), 1]);
    const n = max(.4, s.d - 16), f = 330, P = new Float32Array(16); P[0] = 1 / (ta * aspect); P[5] = 1 / ta; P[10] = (f + n) / (n - f); P[11] = -1; P[14] = 2 * f * n / (n - f);
    return { VP: mul(P, V), eye, R, U, F: B.map(v => -v), ta, asp: aspect };
  }
  // Куди на екрані (0…1) потрапляє точка.
  project(cam, p) { const m = cam.VP, w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]; return [((m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12]) / w + 1) / 2, (1 - (m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13]) / w) / 2]; }

  draw(root, cam, env, T, { clip = 0, shadows = true, fx = true } = {}) {
    const gl = this.gl, solid = [], clear = [], signs = [];
    const walk = (n, M, o) => {
      if (!n.visible) return; mul(M, n.local(), n.world); o *= n.opacity; if (o < .004) return;
      if (n.count) { if (!n.buf) this.upload(n); n.alpha = o; (o < .996 || n.blend ? clear : solid).push(n); }
      if (n.tex) signs.push(n);
      for (const k of n.kids) walk(k, n.world, o);
    };
    walk(root, null, 1);
    gl.disable(gl.CULL_FACE); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.SCISSOR_TEST);

    if (shadows) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.sf); gl.viewport(0, 0, this.sn, this.sn); gl.clear(gl.DEPTH_BUFFER_BIT); gl.useProgram(this.S.p);
      gl.uniformMatrix4fv(this.S.u.L, false, this.L); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3);
      for (const n of solid) if (n.shadow) { gl.uniformMatrix4fv(this.S.u.M, false, n.world); gl.bindVertexArray(n.buf.vao); gl.drawArrays(gl.TRIANGLES, 0, n.count); }
      gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    }
    const W = this.canvas.width, H = this.canvas.height; gl.viewport(0, 0, W, H);
    // Під панеллю нічого не видно, тож і малювати там не треба.
    if (clip) { gl.enable(gl.SCISSOR_TEST); gl.scissor(0, Math.floor(H * (1 - clip)), W, Math.ceil(H * clip)); }
    const hor = rgb(env.horizon); gl.clearColor(...hor, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    gl.depthMask(false); gl.bindVertexArray(this.empty);
    let { p, u } = this.K; gl.useProgram(p); gl.uniform3fv(u.R, cam.R); gl.uniform3fv(u.U, cam.U); gl.uniform3fv(u.F, cam.F); gl.uniform3fv(u.top, rgb(env.top)); gl.uniform3fv(u.mid, rgb(env.mid)); gl.uniform3fv(u.hor, hor);
    gl.uniform1f(u.ta, cam.ta); gl.uniform1f(u.asp, cam.asp); gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (env.sea !== false) {
      ({ p, u } = this.W); gl.useProgram(p); gl.uniformMatrix4fv(u.VP, false, cam.VP); gl.uniform3fv(u.near, rgb(env.near)); gl.uniform3fv(u.deep, rgb(env.deep)); gl.uniform3fv(u.hor, hor); gl.uniform1f(u.T, T); gl.uniform1f(u.glint, env.dark ? .06 : .15);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.depthMask(true);

    ({ p, u } = this.P); gl.useProgram(p); gl.uniformMatrix4fv(u.VP, false, cam.VP); gl.uniformMatrix4fv(u.L, false, this.L); gl.uniform1f(u.T, T); gl.uniform3fv(u.eye, cam.eye);
    gl.uniform3fv(u.sunDir, this.sunDir); const amb = lin(env.ambient).map(v => v * env.ambPower);
    gl.uniform3fv(u.sun, lin(env.sun).map(v => v * env.sunPower)); gl.uniform3fv(u.amb, amb.map(v => v * 1.12)); gl.uniform3fv(u.ground, amb.map((v, i) => v * (env.dark ? .62 : [.72, .74, .78][i])));
    gl.uniform3fv(u.shade, env.dark ? [.3, .32, .42] : [.2, .26, .34]); gl.uniform1f(u.soft, env.dark ? .05 : .16); gl.uniform1f(u.px, 1 / this.sn);
    const ls = env.lights || []; gl.uniform1i(u.nl, min(LIGHTS, ls.length));
    if (ls.length) { gl.uniform4fv(u.lp, ls.slice(0, LIGHTS).flatMap(l => { const m = l.node.world; return [m[12], m[13] + l.y, m[14], l.reach]; })); gl.uniform3fv(u.lc, ls.slice(0, LIGHTS).flatMap(l => lin(l.hex).map(v => v * l.power))); }
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.st); gl.uniform1i(u.sh, 0);
    const one = n => { gl.uniformMatrix4fv(u.M, false, n.world); gl.uniform1f(u.opacity, n.alpha); gl.uniform1f(u.wave, n.wave); gl.bindVertexArray(n.buf.vao); gl.drawArrays(gl.TRIANGLES, 0, n.count); };
    gl.uniform1f(u.opacity, 1); solid.forEach(one);
    gl.enable(gl.BLEND); gl.depthMask(false);
    for (const n of clear) { gl.blendFunc(gl.ONE, n.blend === 'add' ? gl.ONE : gl.ONE_MINUS_SRC_ALPHA); one(n); }

    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    if (signs.length) { ({ p, u } = this.X); gl.useProgram(p); gl.uniformMatrix4fv(u.VP, false, cam.VP); gl.bindVertexArray(this.empty); gl.uniform1i(u.t, 0); for (const n of signs) { gl.bindTexture(gl.TEXTURE_2D, n.tex); gl.uniformMatrix4fv(u.M, false, n.world); gl.uniform1f(u.s, n.texSize || .31); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); } }
    if (fx && env.fall) {
      const f = env.fall; ({ p, u } = this.D); gl.useProgram(p); gl.uniformMatrix4fv(u.VP, false, cam.VP); gl.uniform1f(u.T, T); gl.uniform1f(u.H, H / cam.ta); gl.uniform1f(u.size, f.size); gl.uniform1f(u.speed, f.speed); gl.uniform1f(u.flat_, f.flat ? 1 : 0); gl.uniform3fv(u.col, rgb(f.color));
      gl.bindVertexArray(this.dots); gl.drawArrays(gl.POINTS, 0, f.count);
    }
    gl.bindVertexArray(null); gl.depthMask(true); gl.disable(gl.BLEND);
  }
}
