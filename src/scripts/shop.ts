/**
 * Brings the shop in the window to life: clients come and go by the clock in Varna, and Plamen and Fabian work.
 * It replaces the people drawn in Scene.astro, which stay as they are without JavaScript.
 * It stops while the scene is off screen or the tab is hidden. With reduced motion it is a still picture.
 */
import { F, G, L, PROPS, barberSide, chairBack, chairSide, clamp, headFront, lerp, n1, plamenBack, plamenInMirror, CAPE, type Pose, type Seated } from '../lib/shop-art';
import { AT, view, type Moment } from '../lib/shop-moves';
import { act, moment, plan, type Day } from '../lib/shop-day';

const root = document.documentElement;
const scene = document.querySelector<HTMLElement>('.scene')!;
const day: Day = JSON.parse(scene.dataset.day!);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const layer = (name: string) => scene.querySelector<SVGGElement>(`.live-${name}`)!;
const layers = { mirror: layer('mirror'), shelf: layer('shelf'), room: layer('room'), street: layer('street') };

/** Seconds since midnight in Varna, and the plan for that date. */
const varna = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Sofia', dateStyle: 'short', timeStyle: 'medium' });
let ahead = 0;
let date = '';
let rows = plan(day, 0);
function readClock() {
  const now = Date.now();
  const [today, time] = varna.format(now).split(' ');
  const [h, m, s] = time.split(':').map(Number);
  ahead = h * 3600 + m * 60 + s - Math.floor(now / 1000);
  if (today !== date) {
    date = today;
    rows = plan(day, Number(today.replaceAll('-', '')));
  }
}
const seconds = () => Date.now() / 1000 + ahead;

// What is on screen now, so hands glide from one movement to the next instead of jumping.
const shown: Partial<Pose>[] = [{}, {}];
function settle(k: number, p: Pose, dt: number, jump: boolean) {
  const was = shown[k];
  const f = 1 - Math.exp(-dt * 14);
  for (const hand of ['hr', 'hl'] as const) {
    const from = was[hand], to = p[hand];
    if (from && to && !jump) p[hand] = [lerp(from[0], to[0], f), lerp(from[1], to[1], f)];
  }
  if (was.x !== undefined && !jump && Math.abs(was.x - p.x) < 60) p.x = lerp(was.x, p.x, 1 - Math.exp(-dt * 20));
  // away from his usual spot he passes on our side of the chair, a step closer
  p.y = p.view === 'back' ? 0 : clamp(Math.abs(p.x - AT[k].side) / 30) * (p.behind ? -4 : 4);
  shown[k] = { hr: p.hr, hl: p.hl, x: p.x };
}

const turn = [0, 1]; // 0: Plamen's chair faces the mirror, 1: it is turned to the side
const squeeze = (k: number) => Math.max(0.08, Math.abs(1 - 2 * turn[k])).toFixed(2);
const nobody: Seated = { g: 0, b: 0 };

function draw(moments: (Moment | null)[], dt: number, jump: boolean) {
  let mirror = '', shelf = '', floor = '', back = '', chairs = '', front = '', walkers = '', fx = '', outside = '';
  let door = 0;
  moments.forEach((m, k) => {
    floor += `<ellipse class="shade" cx="${AT[k].chair}" cy="-34" rx="50" ry="4"/>`;
    if (m?.item !== false) shelf += G(k ? 'translate(446 -136) scale(.8)' : 'translate(240 -250) scale(.8)', PROPS.gel());
    if (!k && !m?.usesShower) back += L('M58-170q-14 20-8 34', '#7F898F', 4) + G('translate(58 -170)', PROPS.shower());
    if (!m) {
      chairs += k ? chairSide(null, nobody) : chairBack(null, nobody);
      return;
    }
    const p = { ...m.b, u: performance.now() / 1000 };
    settle(k, p, dt, jump);
    const toSide = k || m.side ? 1 : 0;
    turn[k] = jump ? toSide : turn[k] + clamp(toSide - turn[k], -dt * 2.6, dt * 2.6);
    const sideways = turn[k] > 0.5;
    const c = m.client ?? null;
    const look: Seated = { ...m.c, g: m.g ?? 0, b: m.beard ?? 0 };

    if (!k) {
      if (p.x < 110) mirror += plamenInMirror(90 + (p.x - 20) * 0.6);
      if (c && !sideways)
        mirror += G(
          `translate(130 ${n1(-256 + (c.kid ? 5 : 0) + (look.lean ?? 0) * 14)}) rotate(${n1(-(look.tilt ?? 0))}) scale(.8)`,
          F('M-24 78q0-44 14-50h20q14 6 14 50z', look.cape ? CAPE : c.shirt) + headFront(c, look.g, look.b, look),
        );
    }
    const middle = sideways ? 367 : 108;
    chairs += G(
      `translate(${sideways ? middle + AT[k].dx : middle} 0) scale(${squeeze(k)} 1) translate(${-middle} 0)`,
      sideways ? chairSide(c, look) : chairBack(c, look),
    );

    const { body, arm } = p.view === 'back' ? plamenBack(p) : barberSide(k, p);
    back += m.fxBack ?? '';
    if (p.behind) {
      back += body + (p.over ? '' : arm);
      fx += p.over ? arm : '';
    } else front += body + (m.fxMid ?? '') + arm;
    floor += (m.hairOnFloor ?? '') + (m.floor ?? '') + `<ellipse class="shade" cx="${n1(p.x)}" cy="${n1(-35 + p.y!)}" rx="28" ry="4"/>`;
    fx += m.fx ?? '';
    walkers += m.walkers?.join('') ?? '';
    outside += m.outside ?? '';
    door = Math.max(door, m.door ?? 0);
  });
  layers.mirror.innerHTML = mirror;
  layers.shelf.innerHTML = shelf;
  layers.room.innerHTML = floor + back + chairs + front + walkers + fx;
  const ajar = door > 0.01;
  const w = 68 - 52 * door;
  layers.street.innerHTML =
    (ajar ? F('M-345-301h68v267h-68z', '#E8C878') + F('M-345-90h68v56h-68z', '#8D8A80') : '') + outside +
    (ajar ? F(`M-345-301l${n1(w)} ${n1(-7 * door)}v${n1(267 + 14 * door)}l-${n1(w)}-${n1(7 * door)}z`, 'var(--door)') : '');
}

const closed = () => root.hasAttribute('data-closed');
let last = 0;
let frame = 0;
function tick(now: number) {
  frame = requestAnimationFrame(tick);
  const dt = (now - last) / 1000;
  if (dt < 0.03) return; // about 30 pictures a second are enough
  const jump = dt > 0.5;
  last = now;
  const sec = seconds();
  draw(rows.map((row, k) => (closed() ? null : moment(k, sec, row))), dt, jump);
}
/** Reduced motion: whoever is in the chair now, in the middle of a haircut. */
function still() {
  const min = seconds() / 60;
  draw(
    rows.map((row, k) => {
      const slot = closed() ? undefined : row.find((v) => min >= v.at && min < v.at + v.len);
      return slot ? act(k, k ? 'scissors' : 'clipper', 2, slot.c, 0.5, 1) : null;
    }),
    1,
    true,
  );
}

let seen = true;
let timer = 0;
function play() {
  cancelAnimationFrame(frame);
  clearInterval(timer);
  if (!seen || document.hidden) return;
  readClock();
  const { width, height } = scene.getBoundingClientRect();
  const scale = Math.max(Math.min(height / 560, width / 1070), width / 2950); // the same as --s in Scene.astro
  view.edge = -18 - width / 2 / scale - 40;
  last = 0;
  if (calm.matches) {
    still();
    timer = window.setInterval(still, 15000);
  } else tick(performance.now());
}

scene.querySelectorAll('.still, .people').forEach((el) => el.remove());
play();
new IntersectionObserver(([entry]) => {
  if (seen === entry.isIntersecting) return;
  seen = entry.isIntersecting;
  play();
}).observe(scene);
new ResizeObserver(play).observe(scene);
document.addEventListener('visibilitychange', play);
calm.addEventListener('change', play);
