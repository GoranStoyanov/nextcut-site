/**
 * The word „обрасъл“ (shaggy) is overgrown. The clipper trims it:
 *  - pressed, or with Enter, it runs over the word by itself;
 *  - grabbed and dragged, it cuts wherever you take it;
 *  - if there is nothing left to cut, the hair grows back.
 * The headline itself is plain text, the hairs are drawn over it.
 */
import { clipperCutting, clipperOff, clipperOn } from './clipper-sound';

interface Hair {
  x: number;
  y: number;
  dx: number;
  dy: number;
  bend: number;
  tone: number;
  cut: boolean;
}
interface Clipping extends Hair {
  vx: number;
  vy: number;
  turn: number;
  angle: number;
}

// White and grey along the edge of the letters; the last two tones are also the dark hairs on top of them.
const TONES = ['#f1f1ec', '#c9cbc5', '#9da19c', '#6b6f6c', '#15110e'];
const EDGE = [0, 0, 0, 1, 1, 1, 2, 2, 3];
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const word = document.querySelector<HTMLElement>('.hairy')!;
const canvas = document.querySelector<HTMLCanvasElement>('.hair')!;
const clipper = document.querySelector<HTMLButtonElement>('.clipper')!;
const draw = canvas.getContext('2d')!;

let hairs: Hair[] = [];
let falling: Clipping[] = [];
let em = 100;
let box = { x: 0, y: 0, w: 0, h: 0 };
let size = { w: 0, h: 0 };
let grown = 0;
let growing = false;
let frame = 0;
let planted = '';
let last = 0;

/** Finds the edge of the letters and plants hairs pointing outwards. */
function plant() {
  const area = canvas.getBoundingClientRect();
  const r = word.getBoundingClientRect();
  const dpr = Math.min(devicePixelRatio || 1, 2);
  size = { w: area.width, h: area.height };
  canvas.width = Math.round(area.width * dpr);
  canvas.height = Math.round(area.height * dpr);
  draw.setTransform(dpr, 0, 0, dpr, 0, 0);
  draw.lineCap = 'round';

  const style = getComputedStyle(word);
  em = parseFloat(style.fontSize);
  box = { x: r.left - area.left, y: r.top - area.top, w: r.width, h: r.height };

  const w = Math.ceil(r.width);
  const h = Math.ceil(r.height);
  const probe = document.createElement('canvas');
  probe.width = w;
  probe.height = h;
  const p = probe.getContext('2d', { willReadFrequently: true })!;
  p.font = `900 ${em}px ${style.fontFamily}`;
  p.fillText(word.textContent!.toUpperCase(), 0, p.measureText('А').fontBoundingBoxAscent);
  const px = p.getImageData(0, 0, w, h).data;
  const ink = (x: number, y: number) =>
    x < 0 || y < 0 || x >= w || y >= h ? 0 : px[(Math.round(y) * w + Math.round(x)) * 4 + 3];

  hairs = [];
  const want = Math.round(900 + em * 7);
  const near = em * 0.025;
  for (let tries = 0; hairs.length < want && tries < want * 40; tries++) {
    const x = Math.random() * (w - 1);
    const y = Math.random() * (h - 1);
    if (ink(x, y) < 128) continue;
    const nx = ink(x - near, y) - ink(x + near, y);
    const ny = ink(x, y - near) - ink(x, y + near);
    const n = Math.hypot(nx, ny);
    if (n < 100) continue;
    // Outwards from the letter and down, like a beard, with neighbouring hairs lying the same way.
    const lie = Math.sin(x / (em * 0.09)) * 0.35 + Math.sin(y / (em * 0.13) + x / em) * 0.3;
    const a = Math.atan2(ny / n + 0.55, nx / n + lie * 0.4) + (Math.random() - 0.5) * 0.5;
    let length = em * (0.05 + Math.random() ** 2 * 0.12);
    // Inside the letter openings the hair is short, so the word stays readable.
    const probeAt = em * 0.2;
    if (ink(x + Math.cos(a) * probeAt, y + Math.sin(a) * probeAt) > 128) length *= 0.4;
    hairs.push({
      x: box.x + x,
      y: box.y + y,
      dx: Math.cos(a) * length,
      dy: Math.sin(a) * length,
      bend: (0.15 + Math.random() * 0.45) * length,
      tone: EDGE[Math.floor(Math.random() * EDGE.length)],
      cut: false,
    });
  }

  // The black and dark grey hairs grow from the letters themselves, because the background outside them is black.
  // They are sparse, so the word stays readable.
  const dark = Math.round(40 + em * 1.05);
  for (let tries = 0, n = 0; n < dark && tries < dark * 40; tries++) {
    const x = Math.random() * (w - 1);
    const y = Math.random() * (h - 1);
    if (ink(x, y) < 128) continue;
    const a = Math.PI / 2 + Math.sin(x / (em * 0.11) + y / em) * 0.5 + (Math.random() - 0.5) * 0.7;
    const length = em * (0.05 + Math.random() * 0.09);
    if (ink(x + Math.cos(a) * length, y + Math.sin(a) * length) < 128) continue;
    hairs.push({
      x: box.x + x,
      y: box.y + y,
      dx: Math.cos(a) * length,
      dy: Math.sin(a) * length,
      bend: (Math.random() - 0.3) * 0.4 * length,
      tone: Math.random() < 0.65 ? 4 : 3,
      cut: false,
    });
    n++;
  }
}

function strand(x: number, y: number, dx: number, dy: number, bend: number) {
  draw.moveTo(x, y);
  draw.quadraticCurveTo(x + dx * 0.5 - bend * 0.3, y + dy * 0.5, x + dx, y + dy + bend);
}

function paint() {
  draw.clearRect(0, 0, size.w, size.h);
  draw.lineWidth = Math.max(0.8, em * 0.0065);
  TONES.forEach((color, tone) => {
    draw.strokeStyle = color;
    draw.beginPath();
    for (const h of hairs)
      if (!h.cut && h.tone === tone) strand(h.x, h.y, h.dx * grown, h.dy * grown, h.bend * grown);
    for (const c of falling)
      if (c.tone === tone) {
        const cos = Math.cos(c.angle);
        const sin = Math.sin(c.angle);
        strand(c.x, c.y, c.dx * cos - c.dy * sin, c.dx * sin + c.dy * cos, c.bend);
      }
    draw.stroke();
  });
}

function tick(now: number) {
  const dt = Math.min((now - last) / 1000 || 0.016, 0.05);
  last = now;
  if (growing) {
    grown = Math.min(1, grown + dt / 1.4);
    if (grown === 1) growing = false;
  }
  for (const c of falling) {
    c.vy += em * 9 * dt;
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.angle += c.turn * dt;
  }
  falling = falling.filter((c) => c.y < size.h + 20);
  moveClipper(dt);
  paint();
  frame = growing || falling.length || held || sweep || returning ? requestAnimationFrame(tick) : 0;
}
function wake() {
  if (!frame) {
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
}

function grow() {
  hairs.forEach((h) => (h.cut = false));
  grown = calm.matches ? 1 : 0;
  growing = !calm.matches;
  growing ? wake() : paint();
}

/** Cuts everything around the blade. */
function shave(x: number, y: number) {
  const reach = em * 0.3;
  let count = 0;
  for (const h of hairs) {
    if (h.cut || Math.abs(h.x - x) > reach || Math.abs(h.y - y) > reach * 1.5) continue;
    h.cut = true;
    count++;
    if (!calm.matches)
      falling.push({
        ...h,
        vx: (Math.random() - 0.5) * em * 2.2,
        vy: -Math.random() * em * 1.6,
        turn: (Math.random() - 0.5) * 12,
        angle: 0,
      });
  }
  clipperCutting(count > 0);
  if (count) navigator.vibrate?.(12);
}

// The clipper: pos is the tip of the blade in canvas coordinates
let held = false;
let sweep: { t: number } | null = null;
let returning = false;
let pos = { x: 0, y: 0, a: 0 };
let goal = { x: 0, y: 0, a: 0 };

function home() {
  return {
    x: clipper.offsetLeft + clipper.offsetWidth / 2 - canvas.offsetLeft,
    y: clipper.offsetTop - canvas.offsetTop,
    a: 0,
  };
}
function place() {
  const h = home();
  clipper.style.transform = `translate(${pos.x - h.x}px, ${pos.y - h.y}px) rotate(${pos.a}deg)`;
}
function moveClipper(dt: number) {
  if (sweep) {
    sweep.t += dt / 1.7;
    const t = Math.min(sweep.t, 1);
    goal = {
      x: box.x - em * 0.2 + (box.w + em * 0.3) * t,
      y: box.y + box.h / 2 + Math.sin(t * 22) * em * 0.1,
      a: 78,
    };
    if (sweep.t > 1.08) finish();
  }
  if (!(held || sweep || returning)) return;
  const k = 1 - Math.exp(-dt * (returning ? 9 : 26));
  const from = { ...pos };
  pos.x += (goal.x - pos.x) * k;
  pos.y += (goal.y - pos.y) * k;
  pos.a += (goal.a - pos.a) * k;
  if (!returning) {
    const steps = Math.ceil(Math.hypot(pos.x - from.x, pos.y - from.y) / (em * 0.2)) || 1;
    for (let i = 1; i <= steps; i++)
      shave(from.x + ((pos.x - from.x) * i) / steps, from.y + ((pos.y - from.y) * i) / steps);
  } else if (Math.hypot(goal.x - pos.x, goal.y - pos.y) < 0.5) {
    returning = false;
    clipper.style.transform = '';
    clipper.classList.remove('on');
    return;
  }
  place();
}
function start() {
  if (!returning && !held && !sweep) pos = home();
  returning = false;
  clipper.classList.add('on', 'used');
  clipperOn();
}
function finish() {
  held = false;
  sweep = null;
  returning = true;
  goal = home();
  clipperOff();
  wake();
}

const left = () => hairs.filter((h) => !h.cut).length;
function auto() {
  if (sweep) return;
  if (left() < hairs.length * 0.12) {
    grow();
    return;
  }
  start();
  if (calm.matches) {
    hairs.forEach((h) => (h.cut = true));
    paint();
    clipperCutting(true);
    setTimeout(() => {
      clipperOff();
      clipper.classList.remove('on');
    }, 500);
    return;
  }
  sweep = { t: -0.12 };
  wake();
}

let down: { x: number; y: number; dragged: boolean } | null = null;
let skipClick = false;
function follow(e: PointerEvent) {
  const c = canvas.getBoundingClientRect();
  goal = { x: e.clientX - c.left, y: e.clientY - c.top - (e.pointerType === 'touch' ? em * 0.15 : 0), a: -18 };
}
for (const el of [clipper, word]) {
  el.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || sweep) return;
    skipClick = false;
    down = { x: e.clientX, y: e.clientY, dragged: false };
    el.setPointerCapture(e.pointerId);
  });
  el.addEventListener('pointermove', (e) => {
    if (!down) return;
    if (!down.dragged && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) return;
    if (!down.dragged) {
      down.dragged = true;
      start();
      held = true;
      wake();
    }
    follow(e);
  });
  const up = () => {
    if (down?.dragged) {
      skipClick = true;
      finish();
    }
    down = null;
  };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener('click', () => (skipClick ? (skipClick = false) : auto()));
}

document.fonts.load('900 100px "Sofia Sans Extra Condensed"', 'А').then(() => {
  plant();
  planted = `${word.offsetWidth}x${word.offsetHeight}@${word.offsetLeft}`;
  grow();
  clipper.hidden = false;
});

// When the headline changes size, the hairs are replanted in the new place.
new ResizeObserver(() => {
  const now = `${word.offsetWidth}x${word.offsetHeight}@${word.offsetLeft}`;
  if (!planted || now === planted) return;
  planted = now;
  const bald = left() === 0;
  plant();
  falling = [];
  if (bald) hairs.forEach((h) => (h.cut = true));
  growing = false;
  grown = 1;
  paint();
}).observe(canvas.parentElement!);

// The sun and moon are a button: they switch day and night.
document.querySelector('.sky')?.addEventListener('click', () => {
  const root = document.documentElement;
  root.dataset.time = root.dataset.time === 'day' ? 'night' : 'day';
});
