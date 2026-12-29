/**
 * How the people in the shop look: the clients, Plamen and Fabian, what they hold and the chairs.
 * Every function returns SVG as text, in the coordinates of src/components/v1/Scene.astro.
 * What they do is in shop-moves.ts, who comes when is in shop-day.ts, and src/scripts/shop.ts draws it.
 */
export type Point = [x: number, y: number];
export interface Client {
  id: string;
  /** Comes for hair and beard. The others only have a haircut. */
  combo?: boolean;
  kid?: boolean;
  style?: 'long' | 'old' | 'curly' | 'bald' | 'bun';
  beard?: boolean;
  moustache?: boolean;
  glasses?: boolean;
  skin: string;
  skin2: string;
  hair: string;
  shirt: string;
  pants: string;
  shoe: string;
}
export interface Pose {
  x: number;
  y?: number;
  view: 'side' | 'back';
  /** 1 faces right, -1 faces left */
  dir: number;
  /** How far into the walk, null when standing */
  step: number | null;
  /** The near and the far hand, null at rest */
  hr: Point | null;
  hl: Point | null;
  prop?: Prop | null;
  propL?: Prop | null;
  nod?: number;
  happy?: boolean;
  /** Seconds, for whatever moves in the hand */
  u: number;
  /** On the far side of the chair, and with his arms over the client */
  behind?: boolean;
  over?: boolean;
}
/** What is happening to the head of the client. */
export interface Look {
  shut?: boolean;
  happy?: boolean;
  foamF?: number;
  foamH?: number;
  u?: number;
  tilt?: number;
  lean?: number;
  cape?: boolean;
}
export type Seated = Look & { g: number; b: number };

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (t: number) => t * t * (3 - 2 * t);
export const seg = (u: number, a: number, b: number) => ease(clamp((u - a) / (b - a)));
export const wave = (u: number, speed: number, size = 1) => Math.sin(u * speed) * size;
export const rnd = (i: number) => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
export const n1 = (v: number) => Math.round(v * 10) / 10;
export const F = (d: string, fill: string, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
export const L = (d: string, stroke: string, w: number, more = '') => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${more}/>`;
export const C = (x: number, y: number, r: number, fill: string, more = '') => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" fill="${fill}" ${more}/>`;
export const G = (t: string, inner: string) => `<g transform="${t}">${inner}</g>`;

/** Two-bone limb. Stretches a little when the target is out of reach, as cartoons do. */
function limb(ax: number, ay: number, bx: number, by: number, l1: number, l2: number, side: number): Point {
  const dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1;
  const k = Math.max(1, d / (l1 + l2 - 0.5));
  const a = l1 * k, b = l2 * k;
  const along = (a * a - b * b + d * d) / (2 * d);
  const off = Math.sqrt(Math.max(0, a * a - along * along)) * side;
  return [ax + (dx * along - dy * off) / d, ay + (dy * along + dx * off) / d];
}

// ---------- the clients ----------
// Made up. They are not the real bookings.
export const CLIENTS: Client[] = [
  { id: 'kid', kid: true, skin: '#EDBD98', skin2: '#D9A27C', hair: '#8A5A34', shirt: '#E2574C', pants: '#3D5A80', shoe: '#F1F1EC' },
  { id: 'student', style: 'long', skin: '#E8B48C', skin2: '#CC946B', hair: '#6B3F22', shirt: '#2F7F86', pants: '#2C333D', shoe: '#F1F1EC' },
  { id: 'grandpa', style: 'old', moustache: true, glasses: true, skin: '#E6B394', skin2: '#C98F70', hair: '#ECEBE6', shirt: '#6D7F5A', pants: '#5A5148', shoe: '#3A2A20' },
  { id: 'curly', style: 'curly', skin: '#A66A45', skin2: '#85502F', hair: '#1E1512', shirt: '#F0C44C', pants: '#34455C', shoe: '#C4472F' },
  { id: 'blond', skin: '#F0C5A4', skin2: '#D7A27E', hair: '#D9A441', shirt: '#4F6FB5', pants: '#23262C', shoe: '#F1F1EC' },
  { id: 'glasses', glasses: true, skin: '#E3B08A', skin2: '#C48C66', hair: '#1D1A1C', shirt: '#B9C4CC', pants: '#3A3F47', shoe: '#17191C' },
  { id: 'moustache', moustache: true, skin: '#D09A73', skin2: '#AE7850', hair: '#3A2A20', shirt: '#7C3B4A', pants: '#454B54', shoe: '#2B2320' },
  { id: 'red', combo: true, beard: true, skin: '#F2C4A6', skin2: '#D99F7D', hair: '#C2541F', shirt: '#2F4F43', pants: '#33404F', shoe: '#8A5A34' },
  { id: 'bald', combo: true, beard: true, style: 'bald', skin: '#D8A07A', skin2: '#B87E58', hair: '#2A1D17', shirt: '#17191C', pants: '#4A4F57', shoe: '#F1F1EC' },
  { id: 'bun', combo: true, beard: true, style: 'bun', skin: '#DDA883', skin2: '#BC8560', hair: '#4A2F1E', shirt: '#D98B3A', pants: '#2F3E46', shoe: '#5C3521' },
  { id: 'dark', combo: true, beard: true, skin: '#C98F68', skin2: '#A56E49', hair: '#17120F', shirt: '#5B6B8C', pants: '#26292E', shoe: '#F1F1EC' },
  { id: 'salt', combo: true, beard: true, skin: '#E0AC88', skin2: '#BE8763', hair: '#8C8A86', shirt: '#41607F', pants: '#4B4238', shoe: '#2B2320' },
];

// how overgrown: 1 just walked in, 0 finished
const grown = (g: number, inner: string, ox: number, oy: number) =>
  g < 0.02 ? '' : `<g opacity="${n1(clamp(g * 5) * 10) / 10}" transform="translate(${ox} ${oy}) scale(${(0.8 + 0.2 * g).toFixed(3)}) translate(${-ox} ${-oy})">${inner}</g>`;

const FOAM_SIDE = [[-7, 5], [-3, 12], [2, 18], [8, 21], [14, 19], [17, 13], [9, 13], [3, 10], [12, 9]];
/** Head from the side, facing right. Origin in the middle of the head. */
function headSide(c: Client, g: number, b: number, o: Look = {}) {
  const { foamF = 0 } = o;
  let s = F('M-13 12h21v28h-21z', c.skin2);
  s += F('M-18-2q-1-20 17-20 16 1 16 15l6 11-5 2v8l-3 10q-6 6-17 2l-10-8z', c.skin);
  const h = c.hair;
  if (c.style === 'bald') s += F('M-10-16q4-5 11-4', 'none', 'stroke="#fff" stroke-width="2.4" stroke-linecap="round" opacity=".65"');
  else if (c.style === 'old') s += F('M-18-3q-2-9 1-12 6 2 9 8l-1 8-5 1-2 7-3-1z', h);
  else if (c.style === 'curly') {
    s += F('M-18-4q-3-16 14-19 14 0 16 10l-13 3-2 7-5 1-1 8-5-1-3 3z', h);
    for (const [x, y, r] of [[-14, -14, 6], [-8, -20, 6.5], [0, -23, 6.5], [8, -21, 6.5], [14, -15, 5]]) s += C(x, y, r, h);
  } else s += F('M-18-4q-3-22 18-23 18 0 18 15-9 2-17-1l-2 7-5 1-1 8-5-1-3 3z', h);
  if (c.style === 'bun') s += C(-15, -21, 7, h);
  s += F('M-7-4q6-2 6 4t-5 6z', c.skin2);
  // overgrown
  let m = '';
  if (c.style === 'long') m = F('M-18 40q-12-26-6-52 4-20 25-20 22 1 21 20l-7 2-6-4-5 6-6-2-2 10 1 14-3 24-4-4-4 6z', h);
  else if (c.style === 'curly') for (const [x, y, r] of [[-20, 2, 7], [-21, -8, 8], [-17, -18, 9], [-9, -26, 9], [1, -30, 9.5], [11, -27, 9], [18, -19, 7.5], [-14, 10, 6], [-10, -10, 9], [4, -18, 9]]) m += C(x, y, r, h);
  else if (c.style === 'old') m = F('M-18 14q-12-8-7-26 5-7 12-4 7 4 7 12l-1 8-4 2-1 9z', h);
  else if (c.style !== 'bald') m = F('M-18 19q-11-14-6-31 5-19 26-19 22 1 21 21l-6-1-6-4-3 7-7-3-3 9-4-1-1 11-5 2-2 10z', h);
  s += grown(g, m, 0, -4);
  if (c.beard) {
    s += F('M-9 0l3-1 3 9q7 2 12-1l9 1-1 5h-6l6 3q2 12-6 15-14 5-20-9z', h);
    s += grown(b, F('M-10 3l5 6q8 2 14-3l10 1v5l-6 1 8 4q5 20-5 30-6-2-9 4-8-2-12-10-6-1-7-16z', h), 0, 4);
  }
  if (c.moustache) s += F('M7 7q8-4 13 3l-2 4q-6-3-12-2z', h);
  s += L('M10-6h7', c.style === 'old' ? '#CFCDC6' : c.hair === '#D9A441' ? '#A87525' : h, 2.5);
  s += o.shut ? L('M11 1q2 1.6 4 0', '#22160F', 1.7) : F('M11-1.2h3.4v3h-3.4z', '#22160F');
  if (c.glasses) s += L('M8-1h9v7h-8zM8 1l-13-2', '#17191C', 1.8);
  if (o.happy) s += L('M8 13q6 4 9-2', c.beard ? '#F1F1EC' : '#9A4038', 2.2);
  else if (!c.beard) s += L('M11 13h6', '#A85B45', 2);
  if (foamF) FOAM_SIDE.forEach(([x, y], i) => { const a = clamp(foamF * FOAM_SIDE.length - i); if (a) s += C(x, y, 7 * a, i % 2 ? '#FFF' : '#EAF1F4'); });
  if (o.foamH) s += foamTop(o.foamH, o.u);
  return s;
}
const foamTop = (a: number, u = 0) =>
  [[-17, -8, 7], [-11, -18, 8], [-1, -23, 9], [9, -20, 8], [16, -11, 6.5], [-4, -13, 9], [6, -12, 8], [-19, 2, 5]]
    .map(([x, y, r], i) => C(x + wave(u + i, 5, 1.4), y + wave(u + i * 2, 4, 1.2), r * clamp(a * 8 - i * 0.6), i % 3 ? '#FFF' : '#E3EEF3')).join('');

/** Head from behind. */
function headBack(c: Client, g: number, b: number, o: Look = {}) {
  const { foamF = 0 } = o;
  let s = F('M-9 14h18v24h-18z', c.skin2);
  s += F('M-19-3h5v10h-4zM19-3h-5v10h4z', c.skin2);
  if (c.beard) s += F('M-15 6q-1 18 8 20h14q9-2 8-20z', c.hair) + grown(b, F('M-18 4q-1 25 11 28h14q12-3 11-28z', c.hair), 0, 6);
  s += F('M-16-2q0-19 16-19t16 19q0 15-6 22h-20q-6-7-6-22z', c.skin);
  const h = c.hair;
  if (c.style === 'bald') s += L('M-8-13q4-4 9-3', '#fff', 2.6, 'opacity=".6"');
  else if (c.style === 'old') s += F('M-16-4q0 15 5 17h22q5-2 5-17l-5 7h-22z', h);
  else {
    s += F('M-15 4q1 7 4 10h22q3-3 4-10z', h, 'opacity=".45"');
    s += F('M-16.5-2q0-21 16.5-21t16.5 21q-1 7-4 8-12 4-25 0-3-1-4-8z', h);
    if (c.style === 'curly') for (const [x, y, r] of [[-12, -13, 6.5], [-6, -20, 6.5], [3, -22, 6.5], [11, -15, 6.5]]) s += C(x, y, r, h);
    if (c.style === 'bun') s += C(0, -20, 8, h) + L('M-6-15q6 3 12 0', '#00000055', 1.5);
  }
  let m = '';
  if (c.style === 'long') m = F('M-20 42q-9-40-2-55 6-14 22-14t22 14q7 15-2 55l-7-4-6 5-7-5-7 5-6-5z', h);
  else if (c.style === 'curly') for (const [x, y, r] of [[-20, 0, 8], [-19, -12, 9], [-11, -22, 9.5], [0, -27, 10], [11, -22, 9.5], [19, -12, 9], [20, 0, 8], [-11, 9, 8], [0, 11, 8], [11, 9, 8], [0, -8, 14]]) m += C(x, y, r, h);
  else if (c.style === 'old') m = F('M-18-7q-7 14-1 24 5 3 8 0 4 4 11 0 4 4 11 0 9-9 6-24l-7 6h-22z', h);
  else if (c.style !== 'bald') m = F('M-20 15q-9-41 20-42 29 1 20 42-5 5-9 0-5 6-11 0-5 6-10 0-5 5-10 0z', h);
  s += grown(g, m, 0, -4);
  if (foamF) s += [[-16, 8, 5], [16, 8, 5], [-13, 16, 5], [13, 16, 5]].map(([x, y, r]) => C(x, y, r * clamp(foamF * 2), '#FFF')).join('');
  if (o.foamH) s += foamTop(o.foamH, o.u) + C(0, 0, 9 * clamp(o.foamH), '#F4F9FB') + C(-9, 3, 7 * clamp(o.foamH), '#FFF') + C(9, 4, 7 * clamp(o.foamH), '#E3EEF3');
  return s;
}

/** Face, as seen in a mirror. */
export function headFront(c: Client, g: number, b: number, o: Look = {}) {
  const { foamF = 0 } = o;
  const h = c.hair;
  let s = F('M-7 12h14v18h-14z', c.skin2);
  s += grown(g, c.style === 'long' ? F('M-17 34q-6-30-2-46 5-12 19-12t19 12q4 16-2 46l-8-3h-18z', h)
    : c.style === 'curly' ? [[-16, 0, 7], [-17, -10, 8], [-10, -20, 8], [0, -24, 9], [10, -20, 8], [17, -10, 8], [16, 0, 7]].map(([x, y, r]) => C(x, y, r, h)).join('') : '', 0, 0);
  s += F('M-16-4h4v9h-3q-3-5-1-9zM16-4h-4v9h3q3-5 1-9z', c.skin2);
  s += F('M-13-6q0-17 13-17t13 17l-1 16q-3 16-12 17-9-1-12-17z', c.skin);
  if (c.style === 'bald') s += L('M-7-17q4-3 8-2', '#fff', 2.2, 'opacity=".65"');
  else if (c.style === 'old') s += F('M-14-6q-2 5 1 9l2-9zM14-6q2 5-1 9l-2-9z', h);
  else {
    s += F('M-13-3l-1-6q0-16 14-16t14 16l-1 6-2-7q-3-6-11-6t-11 6z', h);
    if (c.style === 'bun') s += C(0, -26, 6, h);
    if (c.style === 'curly') for (const x of [-9, -3, 4, 10]) s += C(x, -19 - Math.abs(x) * -0.2, 5, h);
    else s += grown(g, F('M-16 8q-7-34 16-35 23 1 16 35l-4-5-1-12-4 5-4-6-4 5-4-5-3 5-3-4-2 12z', h), 0, -6);
  }
  if (c.beard) {
    s += F('M-13 2l3 5q4-3 10-3t10 3l3-5-1 9q-2 16-12 17-10-1-12-17z', h);
    s += grown(b, F('M-14 1l4 6q4-3 10-3t10 3l4-6q4 22-4 31l-4-2-3 5-3-3-3 3-4-5-3 2q-8-9-4-31z', h), 0, 4);
  }
  s += o.happy ? F('M-6 13q6 3 12 0-1 6-6 6t-6-6z', '#F1F1EC') : L('M-4 14h8', c.beard ? '#C98F7A' : '#A8483C', 1.8);
  if (c.moustache) s += F('M-9 12q4-6 9-3 5-3 9 3-5 0-9-1-4 1-9 1z', h);
  s += L('M-9-5l6-1M3-6l6 1', c.style === 'old' ? '#CFCDC6' : h, 2.2);
  s += o.shut ? L('M-8 0q2 2 4 0M4 0q2 2 4 0', '#22160F', 1.6) : C(-6, -0.5, 1.7, '#22160F') + C(6, -0.5, 1.7, '#22160F');
  if (c.glasses) s += L('M-11-4h9v7h-9zM2-4h9v7h-9zM-2-1h4', '#17191C', 1.6);
  if (foamF) s += [[-10, 9], [-6, 16], [0, 20], [6, 16], [10, 9], [0, 12]].map(([x, y], i) => C(x, y, 6 * clamp(foamF * 6 - i), '#FFF')).join('');
  if (o.foamH) s += foamTop(o.foamH, o.u);
  return s;
}

// ---------- legs and walking ----------
type Leg = (d: string, kx: number, ky: number, fx: number, fy: number, i: number) => string;
function legs(phase: number | null, draw: Leg) {
  return [Math.PI, 0].map((off, i) => {
    let x = i ? 9 : -8, y = -47;
    if (phase !== null) { x = Math.sin(phase + off) * 24; y -= Math.max(0, Math.cos(phase + off)) * 11; }
    const [kx, ky] = limb(i ? 4 : -3, -132, x, y, 44, 44, -1);
    return draw(`M${i ? 4 : -3} -132L${n1(kx)} ${n1(ky)}L${n1(x)} ${n1(y)}`, n1(kx), n1(ky), n1(x), n1(y), i);
  }).join('');
}
const shoe = (x: number, y: number, color: string, sole = '#2A2D31') => F(`M${x - 8} ${y - 1}h13l9 7v6h-22z`, color) + F(`M${x - 8} ${y + 10}h22v2.5h-22z`, sole);

/** A client on their feet, from the side. dy is how far below the floor line, op how solid. */
export function walker(c: Client, x: number, dir: number, phase: number | null, g: number, b: number, dy = 0, op = 1) {
  const k = c.kid ? 0.74 : 0.98;
  const sway = phase === null ? 0 : Math.sin(phase) * 20;
  const bob = phase === null ? 0 : -Math.abs(Math.sin(phase)) * 2.5;
  const arm = (s: number) => { const [ex, ey] = limb(-2, -222, 4 + s, -160, 32, 34, 1); return L(`M-2-222L${n1(ex)} ${n1(ey)}L${n1(4 + s)}-160`, c.skin, 10) + L(`M-2-222L${n1(ex)} ${n1(ey)}`, c.shirt, 14); };
  const body =
    `<g opacity=".8">${arm(-sway)}</g>` +
    legs(phase, (d, kx, ky, fx, fy) => L(d, c.pants, 15) + shoe(fx, fy, c.shoe)) +
    F('M-20-226q3-14 17-16h10q12 3 14 16l-1 98h-38z', c.shirt) +
    G('translate(1 -262)', headSide(c, g, b, { happy: g < 0.1 })) +
    F('M-14-238q14 9 27 0l3 9q-15 9-33 0z', c.shirt) + L('M-13-234q13 7 26 0', '#00000033', 2) +
    arm(sway);
  return `<g opacity="${op.toFixed(2)}" transform="translate(${n1(x)} ${n1(dy + bob)}) translate(0 -35) scale(${dir * k} ${k}) translate(0 35)">${body}</g>`;
}

// ---------- the barbers ----------
const SANTA_SIDE = F('M-15-30q-17 3-15 24l5-1q1-10 10-12z', '#A81C2C') + F('M-19-12q1-25 20-27 17 1 19 23l-4 4z', '#D7263A') + F('M-21-16q20-6 42 0v8q-21-5-42 0z', '#F1F1EC') + C(-27, -3, 5, '#F1F1EC');
interface Barber {
  skin: string;
  skin2: string;
  shirt: string;
  apron: string;
  strap: string;
  tattoo?: boolean;
  head: (happy?: boolean) => string;
  leg: Leg;
}
const PLAMEN: Barber = {
  skin: '#CB926C', skin2: '#A9734F', shirt: '#73746F', apron: '#E5A823', strap: '#9A4E22',
  head: (happy) =>
    F('M-13 12h22v26h-22z', '#A9734F') + F('M-18-2q-1-20 17-20 16 1 16 15l6 11-5 2v8l-3 10q-6 6-17 2l-10-8z', '#CB926C') +
      F('M-18 2q-3-18 6-20l20 0-9 6-3 10-4 2-1 9-6 0z', '#7A6E64') + F('M-14-14q1-11 16-12 17 1 17 14-10 1-18-2-8 5-15 0z', '#3A332E') +
      F('M-9 0l3-1 3 9q7 2 12-1l9 1-1 5h-6l6 3q2 13-6 17-14 5-20-10z', '#2B211B') + F('M-7-4q6-2 6 4t-5 6z', '#B97F5B') +
      L('M9-7l8 1', '#2B211B', 2.6) + F('M11-1.5h3.4v3h-3.4z', '#22160F') + (happy ? L('M9 12q5 4 8-1', '#F1F1EC', 2.2) : '') +
      `<g class="christmas">${SANTA_SIDE}</g>`,
  leg: (d, kx, ky, fx, fy, i) => L(d, '#C08863', 13) + L(`M${i ? 4 : -3} -132L${kx} ${ky}l${n1((fx - kx) * 0.2)} ${n1((fy - ky) * 0.2)}`, '#55799B', 19) +
    (i ? L(`M${n1(lerp(kx, fx, 0.55) - 5)} ${n1(lerp(ky, fy, 0.55))}h10M${n1(lerp(kx, fx, 0.7) - 5)} ${n1(lerp(ky, fy, 0.7))}h10`, '#4A4540', 2.6) : '') + shoe(fx, fy, '#1D2638'),
  tattoo: true,
};
const FABIAN: Barber = {
  skin: '#E3B08A', skin2: '#C8936E', shirt: '#1D1F22', apron: '#5BB8AE', strap: '#17474A',
  head: (happy) =>
    G('translate(-287 268)', F('M278-258h15v28h-15z', '#C8936E') +
      F('M271-272q0-18 16-18 14 1 14 14l6 10-5 2 1 5-3 7q-6 5-15 2l-7-4q-6-7-7-18z', '#E3B08A') +
      F('M271-270q-2-12 4-18l22 0q-3 8-10 9l-3 14-5 8q-7-4-8-13z', '#2B1C14', 'opacity=".28"') +
      F('M270-276q0-9 6-12h20q-3 7-11 8l-3 8-8 3z', '#2B1C14', 'opacity=".5"') + F('M283-272q6-2 6 4t-5 6z', '#C8936E') +
      L('M295-275l7-1', '#2B1C14', 2.2) + L('M298-270h2', '#2B1C14', 2.6) + (happy ? L('M293-259q6 3 8-3', '#F1F1EC', 2.4) : L('M295-258q4 1 6-3', '#A8483C', 2)) +
      [[274, -287, 6], [280, -293, 6.5], [288, -296, 6.5], [296, -293, 6.5], [302, -286, 5.5], [289, -287, 7], [298, -282, 4], [281, -285, 5]].map(([x, y, r]) => C(x, y, r, '#2B1C14')).join('') +
      L('M271-289q3-4 6 0M277-296q4-4 7 1M286-300q5-2 6 3M295-297q5-1 5 4M284-289q3-4 7 0M294-288q4-2 6 2M301-290q4 1 3 5', '#6E4A33', 1.8)),
  leg: (d, kx, ky, fx, fy) => L(d, '#2C333D', 15) + shoe(fx, fy, '#F1F1EC', '#C9CBC8'),
};
const CREW = [PLAMEN, FABIAN];

export const PROPS = {
  clipper: (_u?: number) => F('M-5-6l22-2 1 10-22 3z', '#1A1A1A') + F('M17-9h6l1 12h-6z', '#E9E9E4') + F('M1-4h5v4h-5z', '#E5A823'),
  scissors: (u: number) => { const o = 5 * Math.abs(Math.sin(u * 7)); return L(`M6 0L30 ${n1(-o)}M6 0L30 ${n1(o)}`, '#D9DDDF', 3.4) + L('M6 0l-9-5M6 0l-9 5', '#17191C', 3) + `<circle cx="-6" cy="-6" r="4" fill="none" stroke="#17191C" stroke-width="2.6"/><circle cx="-6" cy="6" r="4" fill="none" stroke="#17191C" stroke-width="2.6"/>`; },
  comb: (_u?: number) => F('M-4-5h32v5h-32z', '#17191C') + L('M2 0v6M7 0v6M12 0v6M17 0v6M22 0v6M26 0v6', '#17191C', 2),
  razor: (_u?: number) => L('M0 0l-13 11', '#5C3521', 5) + F('M-1-4l26-3v9l-25 3z', '#E9EEF0') + L('M0 5l25-3', '#9FA8AD', 1.4),
  brush: (_u?: number) => F('M-5-4h13v8h-13z', '#5C3521') + F('M8-4q14-8 17 4-3 12-17 4z', '#FFF'),
  cologne: (_u?: number) => G('scale(.8)', F('M-8-24h16q3 0 3 4v22h-22v-22q0-4 3-4z', '#C98A2B') + F('M-8-14h16v9h-16z', '#F1F1EC') + F('M-3-31h6v7h-6z', '#17191C') + F('M-4-36h13v6h-13z', '#C9CDC9')),
  gel: (_u?: number) => F('M-5-24h10v24h-10zM-3-31h6v7h-6z', '#2F9FB0') + F('M-5-16h10v7h-10z', '#F1F1EC'),
  towel: (_u?: number) => F('M-10-8q12-8 24 0l3 26q-14 6-29 0z', '#F7F7F3') + L('M-10 10q14 5 26 0', '#5BB8AE', 3),
  shower: (_u?: number) => L('M0 0l12-10', '#AEB6BA', 7) + F('M8-15l14 5-3 8-14-5z', '#7F898F'),
};

export type Prop = keyof typeof PROPS;
const held = (name: Prop | null | undefined, [x, y]: Point, u: number) => (name ? G(`translate(${n1(x)} ${n1(y)})`, PROPS[name](u)) : '');

/** A barber from the side. Hands and everything else come in world coordinates. */
export function barberSide(k: number, p: Pose) {
  const m = CREW[k];
  const swing = p.step === null ? 0 : Math.sin(p.step) * 18;
  const loc = (h: Point | null, rest: Point): Point => (h ? [(h[0] - p.x) * p.dir, h[1]] : rest);
  const near = loc(p.hr, [6 + swing, -160]);
  const far = loc(p.hl, [2 - swing, -160]);
  const wide = k ? 1 : 1.12;
  const bob = p.step === null ? 0 : -Math.abs(Math.sin(p.step)) * 2.5;
  const arm = ([hx, hy]: Point, front: boolean) => {
    const [ex, ey] = limb(0, -223, hx, hy, 33, 33, 1);
    const d = `M0-223L${n1(ex)} ${n1(ey)}L${n1(hx)} ${n1(hy)}`;
    return L(d, front ? m.skin : m.skin2, 12) + (m.tattoo ? L(`M0-223L${n1(ex)} ${n1(ey)}`, '#5D5049', 11, 'stroke-dasharray="5 9"') : '') + L(`M0-223L${n1(ex * 0.62)} ${n1(-223 + (ey + 223) * 0.62)}`, front ? m.shirt : '#15161A', 17);
  };
  const t = `translate(${n1(p.x)} ${n1(bob + (p.y || 0))}) scale(${p.dir} 1)`;
  const body = arm(far, false) + held(p.propL, far, p.u) + legs(p.step, m.leg) + G(`scale(${wide} 1)`,
    F('M-21-228q4-14 18-16h12q12 4 14 18l-2 98h-40z', m.shirt) + F('M-1-226h20q6 30 3 60l2 58h-35l2-62q6-20 8-56z', m.apron) +
    L('M-1-226l-6-15M-20-168h13', m.strap, 4) + F('M0-156h16v18h-16z', k ? m.strap : '#C98A1A')) +
    G(`translate(2 -268) rotate(${n1(p.nod || 0)} 0 22)`, m.head(p.happy)) + (k ? '' : F('M-14-243q14 9 28 0l2 7q-16 8-32 0z', '#5F605C') + L('M-14-238q14 8 28 0', '#F1F1EC', 1.8));
  return { body: G(t, body), arm: G(t, held(p.prop, near, p.u) + arm(near, true)) };
}

/** Plamen with his back to us, in front of the mirror. */
export function plamenBack(p: Pose) {
  const at = (h: Point | null, rest: Point): Point => (h ? [h[0] - p.x, h[1]] : rest);
  const R = at(p.hr, [44, -165]), Lh = at(p.hl, [-40, -165]);
  const arm = (sx: number, [hx, hy]: Point, side: number) => {
    const [ex, ey] = limb(sx, -230, hx, hy, 31, 31, side);
    return L(`M${sx}-230L${n1(ex)} ${n1(ey)}L${n1(hx)} ${n1(hy)}`, '#CB926C', 13) + L(`M${sx}-230L${n1(ex)} ${n1(ey)}`, '#5D5049', 11, 'stroke-dasharray="4 9"') + L(`M${sx}-230L${n1(lerp(sx, ex, 0.55))} ${n1(lerp(-230, ey, 0.55))}`, '#73746F', 19);
  };
  const body = held(p.propL, Lh, p.u) + G('translate(-42 -10)',
    F('M20-84h18l-1 53H22zM46-84h18l-2 53H47z', '#C08863') + L('M49-62l12 3M49-56l12 3M49-50l12 3', '#4A4540', 3) +
    F('M18-35h22v10H18zM45-35h22v10H45z', '#1D2638') + F('M14-128h56l-2 51H45l-3-19-3 19H16z', '#55799B') + F('M34-252h16v18H34z', '#A9734F') +
    F('M6-222q6-14 26-18h20q20 4 26 18l-2 14-6 8-4 80H18l-4-80-8-8z', '#73746F') + F('M30-241q12 5 24 0l1 5q-13 5-26 0z', '#5F605C') + L('M30-238q12 5 24 0', '#F1F1EC', 2) +
    F('M14-150q-3 40 0 60l12-2q-4-30-6-58zM70-150q3 40 0 60l-12-2q4-30 6-58z', '#E5A823') + `<path d="M24-234l40 82M60-234l-40 82M14-148h56" fill="none" stroke="#9A4E22" stroke-width="5"/>` +
    G(`rotate(${n1(p.nod || 0)} 42 -244)`, F('M26-272h-3v10h4zM58-272h3v10h-4z', '#B97F5B') + F('M26-266q-1-21 16-21t16 21l-2 14q-4 9-14 9t-14-9z', '#CB926C') +
      F('M26-264q-2-24 16-24t16 24l-3 14H29z', '#7A6E64') + F('M27-272q1-17 15-17t15 17q-3 9-15 9t-15-9z', '#3A332E') +
      `<g class="christmas">${F('M25-276q2-28 18-31 16 1 23 28l-6 5h-34z', '#D7263A') + L('M54-285q3-8-2-14', '#A81C2C', 1.5) + F('M23-280q19 6 38 0v9q-19 6-38 0z', '#F1F1EC') + C(64, -275, 5, '#F1F1EC')}</g>`));
  const t = `translate(${n1(p.x)} 0)`;
  return { body: G(t, arm(-30, Lh, 1) + body), arm: G(t, held(p.prop, R, p.u) + arm(30, R, -1)) };
}

// ---------- the chairs and who sits in them ----------
export const CAPE = '#F6F6F1';
/** Plamen's chair, facing the mirror. */
export function chairBack(c: Client | null, o: Seated) {
  let s = F('M66-40h84v7H66zM101-76h14v38h-14z', '#2A2D31');
  if (c) {
    const fill = o.cape ? CAPE : c.shirt, kid = c.kid ? 1 : 0;
    const lean = o.lean || 0;
    s += F(kid ? 'M72-100q-2-96 26-108h20q28 12 26 108z' : 'M68-100q-3-98 28-112h24q31 14 28 112z', fill);
    if (o.cape) s += L('M80-140v36M94-186v30M122-186v30M136-140v36', '#5BB8AE', 4);
    s += G(`translate(108 ${n1(-240 + kid * 6 + lean * 13)}) rotate(${n1(o.tilt || 0)}) scale(${kid ? 0.9 : 1})`, headBack(c, o.g, o.b, o));
    if (o.cape) s += F('M93-214q15 8 30 0l3 8q-18 9-36 0z', '#5BB8AE');
  }
  s += F('M92-172q0-12 12-12h8q12 0 12 12l4 62H88z', '#1B1C20') + L('M98-166q10-5 20 0l3 44H95z', '#3A3D43', 2) + F('M76-112h64v10H76z', '#E5A823') +
    F('M58-130h16v8H58zM142-130h16v8h-16zM62-124h7v28h-7zM147-124h7v28h-7zM68-102h80q6 0 6 8v14H62v-14q0-8 6-8z', '#1B1C20');
  return s;
}
/** A chair from the side, drawn where Fabian's stands. For Plamen the whole thing is moved to the left. */
export function chairSide(c: Client | null, o: Seated) {
  let s = '<use href="#chair-side" x="318" y="-20"/>';
  if (!c) return s;
  const fill = o.cape ? CAPE : c.shirt, kid = c.kid ? 1 : 0;
  s += G('translate(0 -12)',
    F('M388-116h30q10 0 13 10l12 46-13 4-16-38h-26z', c.pants) + F('M429-60l14-4 15 7q2 6-2 6h-26z', c.shoe) +
    F(o.cape ? 'M330-124q30-16 62-10l16 14q14 14 9 34l-86 1q-7-20-1-39z' : 'M330-120q40-8 66 0l8 16-6 12-66 1z', o.cape ? fill : c.pants) +
    G(`translate(${n1(-6 * (o.lean || 0))} ${n1(16 * (o.lean || 0))}) rotate(${n1((o.lean || 0) * 43)} 358 -112)`,
      F('M332-194q8-16 32-11 16 9 23 46l12 42q-2 12-12 14h-54q-9-46-1-91z', fill) +
      (o.cape ? L('M364-190q14 30 14 70M348-178q8 40 4 70', '#D3D3CB', 2.5) : L('M352-184l12 38 26 18', c.skin, 10) + L('M352-184l9 28', '#00000022', 14)) +
      G(`translate(353 ${-236 + kid * 7}) rotate(${n1(o.tilt || 0)} -4 24) scale(${kid ? 0.88 : 1})`, headSide(c, o.g, o.b, o)) +
      (o.cape ? F('M336-213q12 7 27 1l5 9q-18 10-35 0z', '#5BB8AE') : '')));
  return s;
}

/** Plamen's own reflection, when he stands in front of the mirror. */
export const plamenInMirror = (x: number) =>
  G(`translate(${n1(x)} -262) scale(.92)`, F('M-30 84q-2-46 14-54h32q16 8 14 54z', '#73746F') + F('M-15 46h30v40h-30z', '#E5A823') +
    headFront({ id: 'plamen', beard: true, skin: '#CB926C', skin2: '#A9734F', hair: '#2B211B', shirt: '', pants: '', shoe: '' }, 0, 0, { happy: true }) +
    `<g class="christmas">${F('M-15-14q1-22 16-23 14 2 19 24l-5 2z', '#D7263A') + F('M-17-17q17-6 34 0v7q-17-5-34 0z', '#F1F1EC') + C(20, -7, 4, '#F1F1EC')}</g>`);
