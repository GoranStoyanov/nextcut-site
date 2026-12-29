/**
 * What Plamen and Fabian do: short movements that start and end where they usually stand,
 * and the change of clients. Everything is worked out from the time alone, so any moment can be drawn.
 * To add a movement, write it in MOVES and put its name in PLAN in shop-day.ts.
 */
import {
  C, CAPE, F, G, L, PROPS, clamp, ease, headFront, lerp, n1, rnd, seg, walker, wave,
  type Client, type Look, type Point, type Pose,
} from './shop-art';

/** One barber's corner at one moment. The strings are SVG for the layers in src/scripts/shop.ts. */
export interface Moment {
  b: Pose;
  c?: Look;
  client?: Client | null;
  /** How overgrown the hair and the beard are: 1 just came in, 0 done */
  g?: number;
  beard?: number;
  /** The client sits in profile, so Plamen's chair turns away from the mirror */
  side?: boolean;
  /** false while the gel is in his hand and not on the shelf */
  item?: boolean;
  usesShower?: boolean;
  floor?: string;
  hairOnFloor?: string;
  fxBack?: string;
  fxMid?: string;
  fx?: string;
  walkers?: string[];
  outside?: string;
  door?: number;
}
interface Doing {
  c: Client;
  g: number;
  b: number;
  /** Who the hair on the floor belongs to, when he is already out of the chair */
  old?: Client;
}

// ---------- where things are ----------
// k: 0 Plamen, 1 Fabian. dx moves everything drawn around Fabian's chair over to Plamen's.
export const AT: { back: number; side: number; chair: number; dx: number; H: Point; Hs: Point; sweep: Point }[] = [
  { back: 20, side: 26, chair: 108, dx: -259, H: [108, -240], Hs: [94, -248], sweep: [-2, 150] },
  { back: 285, side: 285, chair: 367, dx: 0, H: [353, -248], Hs: [353, -248], sweep: [258, 392] },
];
const DOOR = -311, IN = -268, PACE = 112;
const pose = (k: number, more: Partial<Pose>): Pose => ({ x: AT[k].side, view: 'side', dir: 1, step: null, hr: null, hl: null, u: 0, ...more });
const home = (k: number, more: Partial<Pose>) => pose(k, k ? more : { x: AT[0].back, view: 'back', ...more });
/** Walks from a to b between moments t0 and t1. */
const stroll = (u: number, t0: number, t1: number, a: number, b: number) => {
  const t = clamp((u - t0) / (t1 - t0));
  const going = t > 0 && t < 1;
  return { x: lerp(a, b, t), dir: b >= a ? 1 : -1, step: going ? (Math.abs(b - a) / 24) * t * 1.6 : null };
};

// ---------- small effects ----------
const hairfall = (x: number, y: number, u: number, color: string, rate = 1) => Array.from({ length: 10 }, (_, i) => {
  const t = (u * 0.75 * rate + i / 10) % 1, w = rnd(i + Math.floor(u * 0.75 * rate + i / 10) * 3);
  const px = x + (w - 0.5) * 34 + t * (w - 0.5) * 30, py = y + t * t * (-44 - y);
  return L(`M${n1(px)} ${n1(py)}l${n1(5 * Math.cos(t * 9 + i))} ${n1(5 * Math.sin(t * 9 + i))}`, color, 2.4, `opacity="${n1(1 - t * t)}"`);
}).join('');
/** Cut hair on the floor around barber k's chair. */
export const clumps = (k: number, amount: number, color: string) => Array.from({ length: 14 }, (_, i) => {
  if (i / 14 >= amount) return '';
  const x = lerp(AT[k].sweep[0], AT[k].sweep[1], rnd(i * 3 + 1)) + 40;
  return L(`M${n1(x)} -38q4-6 9-1M${n1(x + 3)} -38q-1-5 5-6`, color, 2.6);
}).join('');
const water = (x: number, y: number, to: number, u: number, w = 13) => Array.from({ length: 4 }, (_, i) =>
  L(`M${n1(x + (i - 1.5) * (w / 3))} ${y}L${n1(x + (i - 1.5) * (w / 2.2))} ${to}`, i % 2 ? '#BFE6FA' : '#6FC3EE', 3.4, `stroke-dasharray="9 5" stroke-dashoffset="${n1(-u * 90 + i * 4)}"`)).join('') +
  Array.from({ length: 8 }, (_, i) => { const t = (u * 1.7 + i / 8) % 1, d = (i % 2 ? 1 : -1) * (10 + rnd(i) * 18); return C(x + d * (0.4 + t), to - 4 - 26 * t * (1 - t) * 2 + t * 26, 2.6 * (1 - t * 0.6), '#6FC3EE'); }).join('');
const bubbles = (x: number, y: number, u: number) => Array.from({ length: 6 }, (_, i) => { const t = (u * 0.5 + i / 6) % 1; return `<circle cx="${n1(x + (rnd(i) - 0.5) * 50 + wave(u + i, 3, 3))}" cy="${n1(y - t * 42)}" r="${n1(2.5 + rnd(i + 9) * 3)}" fill="#fff" fill-opacity=".55" stroke="#8CCBE6" stroke-width="1.2" opacity="${n1(1 - t)}"/>`; }).join('');
const mist = (x: number, y: number, tx: number, ty: number, age: number) => (age < 0 || age > 1.7 ? '' : Array.from({ length: 13 }, (_, i) => {
  const t = clamp(age / 0.45 - i * 0.03), e = 1 - (1 - t) ** 2;
  return C(lerp(x, tx + (rnd(i) - 0.5) * 58, e), lerp(y, ty + (rnd(i + 20) - 0.5) * 50, e) - age * 6, 2 + e * (3 + rnd(i + 7) * 5), i % 3 ? '#FFFFFF' : '#CFE9F2', `opacity="${n1(clamp(1.7 - age) * 0.5)}"`);
}).join(''));
const sparkle = (x: number, y: number, u: number) => [[-30, -14, 0], [28, -26, 0.4], [34, 8, 0.8], [-26, 16, 1.1]].map(([dx, dy, d]) => {
  const s = Math.max(0, Math.sin((u - d) * 3.2)) * 9;
  const cx = x + dx, cy = y + dy, c = s * 0.18; // a star with four points
  const to = (sx: number, sy: number, ex: number, ey: number) => `Q${n1(cx + sx * c)} ${n1(cy + sy * c)} ${n1(cx + ex * s)} ${n1(cy + ey * s)}`;
  return s < 0.5 ? '' : F(`M${n1(cx)} ${n1(cy - s)}${to(1, -1, 1, 0)}${to(1, 1, 0, 1)}${to(-1, 1, -1, 0)}${to(-1, -1, 0, -1)}z`, '#FFF');
}).join('');

// ---------- the movements ----------
// d: how many seconds it takes. run gets u, the seconds since it started.
interface Move {
  d: number;
  side?: boolean;
  run: (k: number, u: number, e: Doing) => Moment;
}
const moves = <T extends string>(list: Record<T, Move>) => list;
export const MOVES = moves({
  clipper: { d: 7, run(k, u, e) {
    const [hx, hy] = AT[k].H, y = hy + 14 - 30 * (0.5 - 0.5 * Math.cos(u * 1.8));
    return { b: home(k, { hr: [hx - 38 + (y < hy - 8 ? 8 : 0) + wave(u, 40, 0.7), y], hl: [hx - 34, hy + 48], prop: 'clipper', nod: 4 + wave(u, 1.5, 3) }), fx: hairfall(hx - 12, hy + 8, u, e.c.hair) };
  } },
  scissors: { d: 7, run(k, u, e) {
    const [hx, hy] = AT[k].H, s = wave(u, 1.6, 9);
    return { b: home(k, { hr: [hx - 34 + s * 0.6, hy - 22 + wave(u, 3.2, 3)], hl: [hx - 26 + s, hy - 30], prop: 'scissors', propL: 'comb', nod: 5 + s * 0.3 }), fx: hairfall(hx - 2 + s, hy - 8, u, e.c.hair, 0.8) };
  } },
  beard: { d: 7, side: true, run(k, u, e) {
    const [hx, hy] = AT[k].Hs;
    return { b: pose(k, { x: AT[k].side + 6, hr: [hx - 14 + wave(u, 1.7, 7), hy + 24 + wave(u, 2.3, 5) + wave(u, 40, 0.7)], hl: [hx - 16, hy - 16], prop: 'clipper', nod: 6 + wave(u, 1.4, 3) }), c: { tilt: -9 }, fx: hairfall(hx + 12, hy + 30, u, e.c.hair) };
  } },
  shave: { d: 12, side: true, run(k, u, e) {
    const [hx, hy] = AT[k].Hs, x = AT[k].side + 14 * seg(u, 0, 0.6) * (1 - seg(u, 11.3, 12));
    if (u < 3.6) return { b: pose(k, { x, hr: [hx - 8 + Math.cos(u * 6) * 8, hy + 14 + Math.sin(u * 6) * 8], hl: [hx - 16, hy - 16], prop: 'brush', nod: 6 }), c: { tilt: -12 * seg(u, 0, 0.8), foamF: seg(u, 0.4, 3.4), shut: true } };
    if (u < 9.6) {
      const n = (u - 3.6) / 1.2, stroke = n % 1, down = ease(clamp(stroke / 0.65));
      return { b: pose(k, { x, hr: [hx - 14 + (Math.floor(n) % 3) * 7, hy + 2 + down * 28 - (stroke > 0.65 ? 16 * Math.sin((stroke - 0.65) / 0.35 * Math.PI) : 0)], hl: [hx - 12, hy - 18], prop: 'razor', nod: 8 }), c: { tilt: -14, foamF: 1 - (Math.floor(n) + down) / 5, shut: true } };
    }
    return { b: pose(k, { x, hr: [hx + 2 + wave(u, 9, 7), hy + 8], hl: [hx - 16, hy - 12], prop: 'towel', nod: 4 }), c: { tilt: -8 * (1 - seg(u, 10.6, 11.6)), happy: u > 10.6, shut: u < 10.6 } };
  } },
  wash: { d: 12, run(k, u) {
    const wet = (u > 1.7 && u < 3.6) || (u > 6.6 && u < 8.4), foam = seg(u, 3.2, 4.6) * (1 - seg(u, 6.6, 8));
    const rub = u > 3.4 && u < 6.8, dry = u > 8.5 && u < 10;
    const lean = seg(u, 0.1, 0.9) * (1 - seg(u, 10.9, 11.8));
    if (!k) { // from behind: the shower on its hose, over the bowl under the mirror
      const [hx, y0] = AT[0].H, hy = y0 + lean * 13;
      const hr: Point = rub ? [hx - 18 + wave(u, 9, 8), hy - 14] : dry ? [hx - 16 + wave(u, 11, 8), hy - 16] : [hx - 26, hy - 50 + 20 * (1 - lean)];
      const hl: Point | null = rub ? [hx - 20 - wave(u, 9, 7), hy - 2] : dry ? null : [hx - 30, hy + 2];
      const hose = rub || dry ? L('M58-170q-14 20-8 34', '#7F898F', 4) + G('translate(58 -170)', PROPS.shower()) : '';
      return { b: home(0, { x: 20 + 6 * lean, hr, hl, prop: rub ? null : dry ? 'towel' : lean > 0.2 ? 'shower' : null, nod: 5 }), c: { lean, foamH: foam, shut: true, u },
        fxBack: hose || L(`M50-136Q36-190 ${n1(hr[0] - 2)} ${n1(hr[1] + 3)}`, '#7F898F', 4), usesShower: true,
        fx: (wet ? water(hx - 3, hy - 52, hy - 18, u, 16) : '') + (foam > 0.3 ? bubbles(hx, hy - 18, u) : '') };
    }
    // from the side: the client leans over the bowl
    const w1 = stroll(u, 0.8, 1.6, 285, 366), w2 = stroll(u, 10.1, 10.9, 366, 285), w = u < 5 ? w1 : w2;
    const hx = lerp(353, 428, lean), hy = lerp(-248, -210, lean), busy = u > 1.6 && u < 10.1;
    return { b: pose(1, { ...w, dir: u > 10.1 && u < 11 ? -1 : 1, behind: true, over: busy, nod: busy ? 9 : 0,
      hr: busy ? [hx - 8 + (rub ? wave(u, 9, 9) : dry ? wave(u, 11, 8) : 0), hy - 17] : null, hl: busy ? [hx - 20 - (rub ? wave(u, 9, 8) : 0), hy - 8] : null, prop: dry ? 'towel' : null }),
      c: { lean, foamH: foam, shut: true, u }, fx: (wet ? water(431, -236, -222, u, 8) + water(434, -200, -150, u, 14) : '') + (foam > 0.3 ? bubbles(428, -232, u) : '') };
  } },
  fetch: { d: 11, run(k, u, e) {
    const a = k ? 285 : 20, b = k ? 404 : 196, spot: Point = k ? [440, -168] : [238, -262], [hx, hy] = AT[k].H;
    const go = u < 1.9 ? stroll(u, 0.1, 1.8, a, b) : u < 4.6 ? stroll(u, 2.7, 4.3, b, a) : u < 8.6 ? stroll(u, 6.9, 8.5, a, b) : stroll(u, 9.4, 10.9, b, a);
    const has = (u > 2.2 && u < 9);
    const reach = (u > 1.7 && u < 2.7) || (u > 8.4 && u < 9.4);
    const work = u >= 4.3 && u <= 6.9;
    if (work && !k) return { b: home(0, { hr: [hx - 22 + wave(u, 8, 9), hy - 16], hl: [hx - 28 - wave(u, 8, 7), hy - 6], nod: 6 }), item: false, fx: sparkle(hx, hy - 6, u - 4.3) };
    return { b: pose(k, { ...go, dir: reach ? 1 : go.dir, hr: work ? [hx - 14 + wave(u, 8, 9), hy - 18] : reach ? spot : has ? [go.x + go.dir * 24, -196] : null, hl: work ? [hx - 20 - wave(u, 8, 7), hy - 6] : null, prop: has && !work ? 'gel' : null }), item: !has, fx: work ? sparkle(hx, hy - 6, u - 4.3) : '' };
  } },
  cologne: { d: 7, run(k, u) {
    const [hx, hy] = AT[k].H, puffs = [1, 2, 3, 4];
    const press = Math.max(...puffs.map((p) => Math.max(0, 1 - Math.abs(u - p) * 6)));
    const bx = hx - 42, by = hy - 22 - 6 * press, up = seg(u, 0, 0.6) * (1 - seg(u, 6, 6.8));
    return { b: home(k, { hr: up > 0.05 ? [lerp(hx - 60, bx, up), lerp(hy + 60, by, up)] : null, hl: u > 5 ? [hx - 30 - wave(u, 14, 9), hy - 10] : null, prop: up > 0.2 ? 'cologne' : null, nod: 3 }),
      c: { shut: u > 0.8 && u < 5.4, tilt: u > 4.8 && u < 6 ? wave(u, 22, 7) : 0, happy: u > 6 }, fx: puffs.map((p) => mist(bx + 10, by - 26, hx, hy - 2, u - p)).join('') };
  } },
  mirror: { d: 9, side: true, run(k, u, e) {
    const dx = AT[k].dx, a = AT[k].side, b = 438 + dx, [hx, hy] = AT[k].Hs;
    const w = u < 4 ? stroll(u, 0.1, 1.5, a, b) : stroll(u, 7.3, 8.8, b, a), show = seg(u, 1.6, 2.1) * (1 - seg(u, 6.8, 7.3));
    const mx = 399 + dx + (1 - show) * 14, my = -246 + (1 - show) * 46 + wave(u, 2, 2), on = u > 1.5 && u < 7.3;
    const glass = `<g transform="translate(${n1(mx)} ${n1(my)}) rotate(${n1(-6 + wave(u, 1.3, 4))})">` + F('M-4 20h8v30h-8z', '#17191C') + C(0, 0, 24, '#17191C') + C(0, 0, 20, '#E4F3F7') +
      `<g clip-path="url(#hand-glass)">${G('translate(1 5) scale(.8)', headFront(e.c, e.g, e.b, { happy: true }))}</g>` + L('M-12-9l9-8', '#fff', 3, 'opacity=".8"') + '</g>';
    return { b: pose(k, { ...w, dir: on ? -1 : w.dir, hr: on ? [mx + 2, my + 36] : null, nod: on ? 5 : 0, happy: true }), c: { happy: u > 2, tilt: on ? wave(u, 2.6, 6) : 0 }, fx: (on ? glass : '') + (u > 2.2 && u < 6.8 ? sparkle(hx, hy, u - 2.2) : '') };
  } },
  sweep: { d: 11, run(k, u, e) {
    const [a, b] = AT[k].sweep, t = clamp((u - 0.5) / 7.5), back = u > 9.2, w = stroll(u, 9.3, 10.9, b, AT[k].side);
    const x = back ? w.x : lerp(a, b, t), push = back ? 0 : wave(u, 4.6, 9), bx = x + 46 + push;
    const front = lerp(a, b, t) + 58, end = u > 8.4;
    const pile = Array.from({ length: 16 }, (_, i) => {
      const p0 = lerp(a + 40, b + 40, rnd(i * 3 + 1)), p = Math.max(p0, Math.min(front, b + 56) + rnd(i + 40) * 12), s = 1 - seg(u, 8.5, 9.1);
      return s < 0.05 ? '' : L(`M${n1(lerp(b + 70, p, s))} ${n1(-38 - (p > p0 ? rnd(i + 5) * 8 : 0))}q4-6 9-1`, e.old?.hair || e.c?.hair || '#4A2F1E', 2.8);
    }).join('');
    const hr: Point = back ? [x + w.dir * 27, -196] : [x + 20 + push * 0.5, -190], hl: Point | null = back ? null : [x + 10 + push * 0.3, -222];
    const broom = back ? L(`M${n1(x + w.dir * 27)} -262L${n1(x + w.dir * 27)} -86`, '#B98A4E', 5) + F(`M${n1(x + w.dir * 27 - 13)}-86h26l5 24h-36z`, '#E5A823') :
      L(`M${n1(x + 4 + push * 0.2)} -246L${n1(bx)} -64`, '#B98A4E', 5) + F(`M${n1(bx - 12)}-66h24l${n1(8 - push * 0.4)} 29h-38z`, '#E5A823') + F(`M${n1(bx - 13)}-70h26v7h-26z`, '#C4472F');
    const pan = u > 7.6 && !back ? G(`translate(${n1(b + 76)} 0)`, L('M10-44v-78', '#17191C', 4) + F('M-14-37q2-14 26-14v14z', '#5BB8AE')) : '';
    return { b: pose(k, { ...(back ? w : { x, dir: 1, step: end ? null : u * 4.4 }), hr, hl, nod: back ? 0 : 7 }), floor: pile + pan, fxMid: broom };
  } },
  cape: { d: 5, run(k, u, e) {
    const t = clamp((u - 0.7) / 1.8), on = u > 2.4, [hx, hy] = AT[k].H;
    const lift = Math.sin(t * Math.PI) * 34, x = lerp(hx - 64, hx - 6, ease(t)), y = lerp(hy + 44, hy + 34, t) - lift, fl = wave(u, 9, 7);
    const cloth = on || u < 0.3 ? '' : F(`M${n1(x - 28)} ${n1(y - 4)}q${n1(30 + fl)}-20 62 0 ${n1(12 - fl)} 34 ${n1(6 + fl)} ${n1(78 - lift)}-20 ${n1(12 + fl)}-38 0-22 14-38-2-6-40 8-${n1(76 - lift)}z`, CAPE) + L(`M${n1(x - 14)} ${n1(y + 8)}q6 24 0 46M${n1(x + 14)} ${n1(y + 8)}q6 24 0 46`, '#5BB8AE', 4);
    return { b: home(k, { hr: on ? [hx - 14 + wave(u, 5, 4), hy + 30] : u < 0.3 ? null : [x - 10, y], hl: on ? [hx - 24, hy + 32] : u < 0.3 ? null : [x - 26, y + 4], nod: 5 }), c: { cape: on }, fx: cloth };
  } },
});
export type MoveName = keyof typeof MOVES;

// ---------- the change: one leaves tidy, one comes in shaggy ----------
/** How many seconds the change takes at each chair. */
export const CHANGE = [22, 25];
export function change(k: number, t: number, old: Client | undefined, next: Client): Moment {
  const seat = AT[k].chair - 12, walkT = (seat - IN) / PACE, out = { walkers: [] as string[], outside: '', door: 0 };
  const open = (m: number, a: number, b: number) => Math.max(out.door, seg(t, m - a, m) * (1 - seg(t, m + b, m + b + 0.35)));
  // the one who leaves
  const up = 2.2, oDoor = up + walkT;
  let seated: Client | null = null, cape = true;
  if (old) {
    if (t < up + 0.15) { seated = old; cape = t < 1.1; }
    else if (t < oDoor) out.walkers.push(walker(old, lerp(seat, IN, (t - up) / walkT), -1, (t - up) * 6.6, 0, 0, lerp(16, 4, seg(t, up, up + 0.35)), clamp((t - up) / 0.25)));
    const s = t - oDoor - 0.3;
    if (s > 0) out.outside += street(old, DOOR - s * PACE, -1, s, 0);
    out.door = open(oDoor + 0.4, 0.5, 0.5);
  }
  // the one who comes in
  const sit = CHANGE[k] - 6.2, nDoor = sit - walkT, s = nDoor - 0.4 - t; // s: seconds until he is at the door
  if (s > -0.2) out.outside += street(next, DOOR - s * PACE, 1, t, 1);
  out.door = open(nDoor - 0.2, 0.5, 0.4);
  if (t > nDoor && t < sit + 0.25) out.walkers.push(walker(next, Math.min(seat, lerp(IN, seat, (t - nDoor) / walkT)), 1, t < sit ? (t - nDoor) * 6.6 : null, 1, 1, 4 + 12 * seg(t, sit - 0.3, sit), clamp((sit + 0.25 - t) / 0.25)));
  if (t >= sit) { seated = next; cape = false; }
  // the barber
  let m: Moment;
  const sweepAt = 3.4, capeAt = sit + 0.6;
  if (t < sweepAt) m = { b: home(k, t < 1.6 && old ? { hr: [AT[k].H[0] - 20 - t * 14, AT[k].H[1] + 30 - t * 10], hl: [AT[k].H[0] - 30 - t * 10, AT[k].H[1] + 34], nod: 5, happy: true } : { hr: [AT[k].side + 34, -262 + wave(t, 9, 7)], happy: true }) };
  else if (old && t < sweepAt + 11) { m = MOVES.sweep.run(k, t - sweepAt, { c: old, old, g: 0, b: 0 }); }
  else if (t < capeAt) m = { b: pose(k, { hr: t > sit - 2 ? [AT[k].side + 38, -205 + wave(t, 4, 4)] : null, happy: true }) };
  else m = MOVES.cape.run(k, Math.min(4.99, t - capeAt), { c: next, g: 1, b: 1 });
  const who = seated === old ? 0 : 1, turned = t < capeAt - 0.1;
  return { ...m, client: seated, side: turned, g: who, beard: who, c: { cape: m.c?.cape ?? cape, happy: seated === old }, ...out, hairOnFloor: t < sweepAt && old ? clumps(k, 1, old.hair) : '' };
}
/** Where the picture ends on the left, so nobody appears out of thin air. Set by src/scripts/shop.ts. */
export const view = { edge: -650 };
/** Outside, along the gravel and up the step to the door. s drives the legs. */
function street(c: Client, x: number, dir: number, s: number, shaggy: number) {
  if (x < view.edge) return '';
  const dy = lerp(33, 0, clamp((x + 372) / 55));
  return walker(c, Math.min(x, DOOR), dir, x >= DOOR ? null : s * 7.4, shaggy, shaggy, dy, clamp((DOOR + 22 - x) / 20));
}
