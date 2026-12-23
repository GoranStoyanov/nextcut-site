/**
 * Plays src/lib/tv.ts on the TV in the shop window. The programme follows the clock in Varna,
 * and so do the hands of the clock on the wall.
 * It stops while the TV is off screen or the tab is hidden. With reduced motion it is a still picture.
 * Without JavaScript the drawn match in the scene stays.
 */
import { programmeAt, TV, type Block } from '../lib/tv';

const canvas = document.querySelector<HTMLCanvasElement>('.tv')!;
const ctx = canvas.getContext('2d')!;
const hand = (name: string) => document.querySelector(`.scene .${name}`)!;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const varna = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Sofia', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

const block: Block = (color, x, y, w = 1, h = 1) => {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};

let read = -1;
let minutes = 0;
function paint() {
  const now = Date.now();
  const minute = Math.floor(now / 6e4);
  if (minute !== read) {
    read = minute;
    const [h, m] = varna.format(now).split(':').map(Number);
    minutes = h * 60 + m;
    hand('hour').setAttribute('transform', `rotate(${(minutes / 2) % 360} 410 -288)`);
    hand('minute').setAttribute('transform', `rotate(${m * 6} 410 -288)`);
  }
  programmeAt(minutes).draw(block, calm.matches ? 3 : (now / 1000) % 3600, minutes);
  // the reflection of the shop window crosses the corner of the screen
  ctx.fillStyle = 'rgb(255 255 255 / 0.09)';
  for (let y = 0; y < TV.h; y++) ctx.fillRect(0, y, 17 - Math.floor(y / 3), 1);
}

// Safari snaps the canvas to whole pixels, so the match drawn underneath would show along the edge.
paint();
document.querySelector('.scene .drawn-match')?.remove();

let timer = 0;
let seen = false;
function play() {
  clearInterval(timer);
  if (!seen || document.hidden) return;
  paint();
  timer = window.setInterval(paint, calm.matches ? 15000 : 125);
}
new IntersectionObserver(([entry]) => {
  seen = entry.isIntersecting;
  play();
}).observe(canvas);
document.addEventListener('visibilitychange', play);
calm.addEventListener('change', play);
