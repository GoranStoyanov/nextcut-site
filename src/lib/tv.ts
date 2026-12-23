/**
 * What is on the TV in the shop window, by the clock in Varna. An Easter egg: tiny, blocky and easy to miss.
 * Every programme is drawn on a grid of 50 x 26 blocks with nothing but filled rectangles.
 * t is seconds and drives the motion, m is minutes since midnight.
 */
export const TV = { w: 50, h: 26 };

export type Block = (color: string, x: number, y: number, w?: number, h?: number) => void;
type Draw = (p: Block, t: number, m: number) => void;

const fill = (p: Block, color: string) => p(color, 0, 0, TV.w, TV.h);
const wave = (t: number, speed: number, size: number) => Math.round(Math.sin(t * speed) * size);
const blink = (t: number, every: number) => Math.floor(t / every) % 2 === 0;
/** Shows the scenes one after another, each for so many seconds. */
const reel = (scenes: [seconds: number, draw: Draw][]): Draw => (p, t, m) => {
  let left = t % scenes.reduce((sum, [s]) => sum + s, 0);
  for (const [seconds, draw] of scenes) {
    if (left < seconds) return draw(p, left, m);
    left -= seconds;
  }
};

const GLYPHS: Record<string, number[]> = {
  0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7], 2: [7, 1, 7, 4, 7], 3: [7, 1, 7, 1, 7], 4: [5, 5, 7, 1, 1],
  5: [7, 4, 7, 1, 7], 6: [7, 4, 7, 5, 7], 7: [7, 1, 1, 2, 2], 8: [7, 5, 7, 5, 7], 9: [7, 5, 7, 1, 7],
  ':': [0, 2, 0, 2, 0], '-': [0, 0, 7, 0, 0], '%': [5, 1, 2, 4, 5],
};
const write = (p: Block, color: string, text: string, x: number, y: number, size = 1) =>
  [...text].forEach((ch, i) =>
    GLYPHS[ch].forEach((row, r) => {
      for (let c = 0; c < 3; c++)
        if (row & (4 >> c)) p(color, x + (i * 4 + c) * size, y + r * size, size, size);
    }),
  );
/** A line of "text" too small to read. */
const scribble = (p: Block, color: string, x: number, y: number, w: number, shift = 0) => {
  for (let i = 0; i < w; i++) if ((i + shift) % 7 && (i + shift) % 11) p(color, x + i, y);
};

interface Look { skin?: string; hair: string; top: string; legs?: string; long?: boolean; beard?: string }
/** Head and shoulders, 9 wide. x, y is the top left corner of the hair. */
const bust = (p: Block, x: number, y: number, { skin = '#E3B08A', hair, top, long, beard }: Look, talk = false) => {
  if (long) p(hair, x + 1, y + 1, 7, 8);
  p(skin, x + 2, y + 1, 5, 6);
  p(hair, x + 2, y, 5, 2);
  p('#1B1512', x + 3, y + 3);
  p('#1B1512', x + 5, y + 3);
  if (beard) p(beard, x + 2, y + 5, 5, 2);
  if (talk) p('#8E2F2A', x + 4, y + 5);
  p(skin, x + 3, y + 7, 3, 1);
  p(top, x + 1, y + 8, 7, 1);
  p(top, x, y + 9, 9, 6);
};
/** A whole person, 5 wide and 13 high. */
const person = (p: Block, x: number, y: number, { skin = '#E3B08A', hair, top, legs = '#2C333D', long }: Look, step = 0) => {
  if (long) p(hair, x, y + 1, 5, 4);
  p(skin, x + 1, y + 1, 3, 3);
  p(hair, x + 1, y, 3, 1);
  p(top, x, y + 4, 5, 5);
  p(legs, x + 1 - step, y + 9, 1, 4);
  p(legs, x + 3 + step, y + 9, 1, 4);
};

/* 00:00 The late films. In one, two women, dressed for winter to begin with, keep putting more on. */
const wrapUp = (p: Block, x: number, n: number, look: Look, coat: string, scarf: string) => {
  const fat = n >= 6 ? 2 : n >= 2 ? 1 : 0;
  p(look.hair, x, 6, 7, 6);
  p('#E3B08A', x + 1, 6, 5, 5);
  p(look.hair, x + 1, 5, 5, 2);
  p('#1B1512', x + 2, 8);
  p('#1B1512', x + 4, 8);
  p('#C4472F', x + 3, 10);
  p('#2F4668', x + 1, 18, 2, 5);
  p('#2F4668', x + 4, 18, 2, 5);
  p(look.top, x, 11, 7, 7);
  if (n >= 1) p('#3A241A', x, 21, 3, 3), p('#3A241A', x + 4, 21, 3, 3);
  if (n >= 2) p(coat, x - fat, 11, 7 + fat * 2, 10), p('#1B1512', x + 3, 12, 1, 8);
  if (n >= 3) p(scarf, x, 10, 7, 2), p(scarf, x + 1, 12, 2, 5);
  if (n >= 4) p(scarf, x, 4, 7, 3), p('#F1F1EC', x, 6, 7, 1), p('#F1F1EC', x + 2, 2, 3, 2);
  if (n >= 5) p('#F1F1EC', x - fat - 1, 16, 2, 3), p('#F1F1EC', x + 6 + fat, 16, 2, 3);
  if (n >= 7) p(scarf, x - 1, 9, 9, 3);
};
const curtain = (p: Block, t: number) => {
  fill(p, '#5E0F1B');
  for (let x = 0; x < TV.w; x += 5) p('#8A1A2B', x + (blink(t + x, 1.5) ? 1 : 0), 0, 2, 22);
  p('#2A0B10', 0, 22, TV.w, 4);
};
const wardrobe: Draw = (p, t) => {
  curtain(p, t);
  const n = Math.floor(t / 2.2);
  wrapUp(p, 11, n, { hair: '#5A3420', top: '#4E7FA8' }, '#C98A1B', '#4E9A3B');
  wrapUp(p, 32, n - 1, { hair: '#E0B94F', top: '#B65A78' }, '#5B4A8A', '#D9D3C2');
};
const saxophone: Draw = (p, t) => {
  fill(p, '#16203A');
  p('#F5E9B8', 37, 3, 6, 6);
  p('#16203A', 36, 2, 4, 5);
  for (const [x, h] of [[0, 9], [7, 13], [15, 7], [31, 8], [38, 11], [45, 8]]) p('#0B1020', x, 24 - h, 6, h);
  p('#0B1020', 0, 23, TV.w, 3);
  const sway = wave(t, 1.6, 1);
  person(p, 21 + sway, 9, { hair: '#0F0F12', top: '#2B2F3C', legs: '#2B2F3C' });
  p('#E5A823', 26 + sway, 13, 1, 6);
  p('#E5A823', 27 + sway, 18, 2, 1);
  p('#E5A823', 28 + sway, 15, 3, 3);
  for (let i = 0; i < 3; i++) {
    const up = (t * 3 + i * 5) % 15;
    p('#F1C9D2', 32 + i * 2 + wave(up, 0.8, 1), 15 - up, 1, 2);
  }
};

/** The beach series: far too dramatic a sunset, and in the end they rescue an inflatable flamingo. */
const beach = (p: Block, t: number) => {
  fill(p, '#F0713A');
  p('#F7A24A', 0, 4, TV.w, 5);
  p('#FFE08A', 20, 3, 10, 6);
  p('#FFE08A', 21, 2, 8, 1);
  p('#2F6F9B', 0, 9, TV.w, 6);
  for (let i = 0; i < 6; i++) p('#F9C77A', (i * 9 + t * 1.5) % 52, 10 + (i % 3) * 2, 4, 1);
  p('#F3DDAA', 0, 15, TV.w, 11);
};
const guard = (p: Block, x: number, y: number, hair: string, long: boolean, stride: number) => {
  const skin = '#D9A27C';
  if (long) p(hair, x - 1, y + 1 + stride, 7, 5);
  p(skin, x, y + 1, 5, 4);
  p(hair, x, y, 5, 2);
  p('#1B1512', x + 1, y + 3);
  p('#1B1512', x + 3, y + 3);
  p(skin, x, y + 5, 5, 5);
  if (long) p('#D7261E', x, y + 6, 5, 4);
  p('#D7261E', x, y + 10, 5, 2);
  p(skin, x - 2, y + 6 + stride, 2, 4);
  p(skin, x + 5, y + 7 - stride, 2, 4);
  p(skin, x, y + 12, 2, stride ? 5 : 3);
  p(skin, x + 3, y + 12, 2, stride ? 3 : 5);
};
const flamingo = (p: Block, x: number, y: number) => {
  p('#FF7FA8', x, y + 4, 10, 3);
  p('#FF7FA8', x + 8, y, 2, 5);
  p('#FF7FA8', x + 9, y, 3, 2);
  p('#17191C', x + 12, y + 1, 1, 1);
};
const slowRun: Draw = (p, t) => {
  beach(p, t);
  const near = Math.floor(t / 2);
  const [a, b] = [blink(t, 0.9) ? 1 : 0, blink(t, 0.9) ? 0 : 1];
  guard(p, 13, 3 + near / 2 - a, '#22160F', false, a);
  p('#F2C318', 7, 10 + near / 2 + a, 4, 7);
  guard(p, 30, 3 + near / 2 - b, '#E0B94F', true, b);
  p('#F2C318', 38, 10 + near / 2 - b, 4, 7);
};
const volleyball: Draw = (p, t) => {
  beach(p, t);
  p('#F1F1EC', 25, 9, 1, 13);
  p('#F1F1EC', 24, 9, 3, 4);
  const pass = (t % 2.4) / 1.2;
  const x = pass < 1 ? 11 + pass * 28 : 39 - (pass - 1) * 28;
  p('#FFFFFF', x, 11 - Math.sin((pass % 1) * Math.PI) * 9, 2, 2);
  person(p, 6, pass > 1.8 || pass < 0.2 ? 11 : 12, { hair: '#5A3420', top: '#2F9FB0', legs: '#D9A27C', long: true });
  person(p, 40, pass > 0.8 && pass < 1.2 ? 11 : 12, { hair: '#22160F', top: '#F2C318', legs: '#D9A27C' });
};
const corn: Draw = (p, t) => {
  beach(p, t);
  for (const [x, color] of [[3, '#D7261E'], [36, '#2F9FB0']] as const) {
    p('#F1F1EC', x + 5, 11, 1, 11);
    p(color, x, 9, 11, 2);
    p('#F1F1EC', x + 4, 8, 3, 3);
    p(color, x + 1, 21, 9, 2);
  }
  const x = t * 7 - 8;
  person(p, x, 9, { hair: '#F1F1EC', top: '#F1F1EC', legs: '#2F4668' }, blink(t, 0.3) ? 1 : 0);
  p('#8A5A34', x + 5, 14, 7, 4);
  for (let i = 0; i < 3; i++) p('#F2C318', x + 6 + i * 2, 12, 1, 3);
};
const rescue: Draw = (p, t) => {
  beach(p, t);
  if (t < 5) {
    p('#2F6F9B', 0, 9, TV.w, 17);
    for (let i = 0; i < 9; i++) p('#5C9CC4', (i * 13 + t * 4) % 54, 11 + ((i * 5) % 14), 5, 1);
    flamingo(p, 34, 11 + wave(t, 2, 1));
    const x = 2 + t * 5;
    p('#22160F', x + 8, 16, 4, 2);
    p('#D9A27C', x + 9, 18, 3, 2);
    p('#D9A27C', x, 18, 8, 2);
    p('#D9A27C', x + 9 + (blink(t, 0.4) ? 3 : -2), blink(t, 0.4) ? 19 : 14, 4, 2);
    p('#F1F1EC', x - 3, blink(t, 0.2) ? 17 : 19, 2, 1);
    return;
  }
  guard(p, 13, 8, '#22160F', false, 0);
  guard(p, 30, 8, '#E0B94F', true, 0);
  p('#D9A27C', 19, 8, 2, 6);
  p('#D9A27C', 27, 8, 2, 6);
  flamingo(p, 18, blink(t, 0.4) ? 0 : 1);
};

/* 05:30 Teleshopping. */
const sale: Draw = (p, t) => {
  fill(p, blink(t, 0.4) ? '#F2C318' : '#D7261E');
  p('#FFFFFF', 7, 5, 36, 16);
  write(p, '#D7261E', '-50%', 10, 8, 2);
};
const knives: Draw = (p, t) => {
  fill(p, '#BFE3EC');
  p('#B98A5A', 0, 19, TV.w, 7);
  const cut = Math.floor(t * 3) % 6;
  p('#D7261E', 12, 12, 14, 7);
  p('#D7261E', 14, 11, 10, 1);
  p('#4E9A3B', 17, 9, 4, 2);
  for (let i = 0; i < cut; i++) p('#F7B7A8', 24 - i * 2, 12, 1, 7);
  const y = blink(t, 0.17) ? 4 : 9;
  p('#E9EEF0', 25 - cut * 2, y, 2, 9);
  p('#17191C', 25 - cut * 2, y - 4, 2, 4);
  write(p, '#D7261E', '19', 36, 5, 1);
  p('#F2C318', 34, 12, 12, 4);
};
const mop: Draw = (p, t) => {
  fill(p, '#F4D9E4');
  const x = Math.min(46, t * 16);
  p('#7A5A3C', 0, 17, TV.w, 9);
  p('#8FD3E8', 0, 17, x, 9);
  for (let i = 3; i < x - 2; i += 9) p('#FFFFFF', i, blink(t + i, 0.3) ? 20 : 22, 2, 1);
  person(p, x - 12, 6, { hair: '#5A3420', top: '#D7261E', long: true });
  for (let i = 0; i < 9; i++) p('#5C3521', x - 7 + i * 0.7, 9 + i);
  p('#F1F1EC', x - 3, 18, 6, 2);
};
const callNow: Draw = (p, t) => {
  fill(p, '#1E4FA3');
  const shake = blink(t, 0.12) ? 1 : 0;
  p('#D7261E', 5 + shake, 8, 14, 3);
  p('#D7261E', 5 + shake, 11, 3, 3);
  p('#D7261E', 16 + shake, 11, 3, 3);
  p('#D7261E', 8, 14, 8, 7);
  p('#F1F1EC', 10, 16, 4, 3);
  if (blink(t, 0.35)) write(p, '#F2C318', '0700', 27, 6), write(p, '#F2C318', '99', 31, 14);
};

/* 06:00 The morning show: sofa, headlines, weather, a recipe. The clock in the corner is right. */
const clock = (p: Block, m: number) => {
  p('#D7261E', 30, 1, 19, 7);
  const two = (n: number) => String(n).padStart(2, '0');
  write(p, '#FFFFFF', two(Math.floor(m / 60)), 31, 2);
  p('#FFFFFF', 39, 3);
  p('#FFFFFF', 39, 5);
  write(p, '#FFFFFF', two(m % 60), 41, 2);
};
const sofa: Draw = (p, t, m) => {
  fill(p, '#F6C56B');
  p('#FBE3A6', 3, 2, 22, 11);
  p('#F08A3C', 10, 6, 8, 7);
  p('#F08A3C', 12, 5, 4, 1);
  p('#C9562E', 1, 13, 48, 10);
  const who = Math.floor(t / 2) % 3;
  bust(p, 4, 9, { hair: '#5A3420', top: '#2F9FB0', long: true }, who === 0 && blink(t, 0.25));
  bust(p, 16, 9, { hair: '#22160F', top: '#2B3A5C' }, who === 1 && blink(t, 0.25));
  bust(p, 35, 9, { hair: '#9A9A96', top: '#6B8F4E', beard: '#9A9A96' }, who === 2 && blink(t, 0.25));
  p('#EDE6D6', 0, 22, TV.w, 4);
  p('#FFFFFF', 13, 20, 3, 2);
  p('#FFFFFF', 30, 20, 3, 2);
  clock(p, m);
};
const headlines: Draw = (p, t, m) => {
  fill(p, '#2C6FA8');
  p('#8FC1E3', 2, 3, 20, 13);
  p('#5F7F4A', 2, 12, 20, 4);
  p('#E9E4D4', 5, 7, 6, 6);
  p('#C4472F', 14 + wave(t, 1, 3), 11, 5, 2);
  bust(p, 32, 9, { hair: '#E0B94F', top: '#B65A78', long: true }, blink(t, 0.25));
  p('#D7261E', 0, 20, TV.w, 6);
  scribble(p, '#FFFFFF', 0, 22, TV.w, Math.floor(t * 8));
  scribble(p, '#FFFFFF', 0, 23, TV.w, Math.floor(t * 8));
  clock(p, m);
};
const weather: Draw = (p, t, m) => {
  fill(p, '#79B8DC');
  p('#7DB35A', 4, 9, 26, 12);
  p('#7DB35A', 6, 8, 9, 1);
  p('#7DB35A', 7, 21, 18, 2);
  p('#7DB35A', 30, 10, 3, 8);
  p('#5E9341', 6, 16, 20, 2);
  const glow = blink(t, 0.6) ? 1 : 0;
  p('#FFD84A', 8 - glow, 10, 4 + glow * 2, 4);
  p('#FFD84A', 8, 10 - glow, 4, 4 + glow * 2);
  p('#FFFFFF', 20 + wave(t, 0.7, 2), 11, 7, 3);
  p('#FFFFFF', 22 + wave(t, 0.7, 2), 10, 3, 1);
  bust(p, 38, 11, { hair: '#22160F', top: '#D7261E', long: true });
  p('#E3B08A', 33, 17 + wave(t, 2, 2), 5, 2);
  clock(p, m);
};
const recipe: Draw = (p, t, m) => {
  fill(p, '#CFE0C8');
  p('#A9BFA2', 0, 3, 28, 6);
  bust(p, 9, 6, { hair: '#FFFFFF', top: '#FFFFFF' }, blink(t, 0.3));
  p('#FFFFFF', 10, 3, 7, 4);
  p('#8A5A34', 0, 20, TV.w, 6);
  p('#3A3D43', 25, 16, 13, 4);
  p('#3A3D43', 38, 17, 5, 1);
  p('#E5A823', 26, 15, 11, 1);
  for (let i = 0; i < 3; i++) p('#FFFFFF', 27 + i * 4 + wave(t + i, 2, 1), 13 - ((t * 3 + i * 2) % 4), 1, 2);
  clock(p, m);
};

/* 10:00 A quiz show with a wheel. */
const wheel: Draw = (p, t) => {
  fill(p, '#3B1E6B');
  for (let x = 1; x < TV.w; x += 4) p(blink(t + x / 8, 0.5) ? '#FFD84A' : '#8A6B2A', x, 1, 2, 1);
  const colors = ['#D7261E', '#F2C318', '#2F9FB0', '#4E9A3B', '#F1F1EC', '#D8579A'];
  const turn = t % 10 < 7 ? 7 * (t % 10) - 0.5 * (t % 10) ** 2 : 24.5;
  for (let y = -9; y <= 9; y++)
    for (let x = -9; x <= 9; x++)
      if (x * x + y * y <= 84) {
        const part = Math.floor(((Math.atan2(y, x) + turn) / (Math.PI * 2)) * 12);
        p(colors[((part % 6) + 6) % 6], 15 + x, 14 + y);
      }
  p('#17191C', 14, 13, 3, 3);
  p('#FFFFFF', 14, 3, 3, 3);
  const won = t % 10 > 7.4;
  person(p, 30, won && blink(t, 0.25) ? 9 : 11, { hair: '#22160F', top: '#F1F1EC' });
  person(p, 40, won && blink(t + 0.2, 0.25) ? 8 : 11, { hair: '#C4472F', top: '#2F9FB0', long: true });
  if (won) for (let i = 0; i < 14; i++) p(colors[i % 6], (i * 17) % 50, (i * 7 + t * 14) % 26);
  p('#241040', 0, 24, TV.w, 2);
};

/* 12:00 and 19:00 The news. */
const news: Draw = (p, t, m) => {
  fill(p, '#12305C');
  for (let i = 0; i < 4; i++) p('#1D4A86', ((i * 15 + t * 2) % 62) - 8, 0, 6, 19);
  p('#F1F1EC', 26, 9, 22, 10);
  const story = Math.floor(t / 5) % 3;
  if (story === 0) {
    p('#8FC1E3', 27, 10, 20, 8);
    p('#7B8085', 27, 15, 20, 3);
    for (let i = 0; i < 3; i++) p(['#D7261E', '#F2C318', '#F1F1EC'][i], 27 + ((i * 7 + t * 4) % 17), 14, 3, 2);
  } else if (story === 1) {
    p('#D9C9A8', 27, 10, 20, 8);
    for (let i = 0; i < 6; i++) p('#7A2E2E', 28 + i * 3, 13 + (i % 2), 2, 5);
    p('#5C3521', 34, 15, 6, 3);
  } else {
    p('#17191C', 27, 10, 20, 8);
    for (let i = 0; i < 6; i++) p('#4E9A3B', 28 + i * 3, 17 - ((i * 5 + 3) % 7), 2, (i * 5 + 3) % 7);
  }
  bust(p, 8, 5, { hair: '#4A4540', top: '#23272F' }, blink(t, 0.25));
  p('#F1F1EC', 11, 13, 3, 3);
  p('#D7261E', 12, 13, 1, 4);
  p('#C9CDC9', 0, 19, 25, 2);
  p('#D7261E', 0, 21, TV.w, 5);
  scribble(p, '#FFFFFF', 0, 23, TV.w, Math.floor(t * 9));
  clock(p, m);
};

/* 12:30 Three films in a row. */
const bars = (p: Block) => (p('#000000', 0, 0, TV.w, 3), p('#000000', 0, 23, TV.w, 3));
const western: Draw = (p, t) => {
  fill(p, '#F0913A');
  p('#F7C35A', 0, 12, TV.w, 5);
  p('#FFF0B0', 21, 7, 8, 8);
  p('#FFF0B0', 20, 9, 10, 4);
  p('#A4502A', 0, 16, TV.w, 8);
  p('#7B3A20', 2, 10, 7, 6);
  p('#7B3A20', 41, 8, 7, 8);
  const shot = t % 9;
  for (const [x, side] of [[8, 1], [37, -1]] as const) {
    const down = side === -1 && shot > 6.6;
    if (down) {
      p('#17120F', 34, 20, 11, 2);
      continue;
    }
    p('#17120F', x - 1, 8, 7, 1);
    p('#17120F', x + 1, 6, 3, 5);
    p('#17120F', x, 11, 5, 5);
    p('#17120F', x, 16, 2, 6);
    p('#17120F', x + 3, 16, 2, 6);
    if (shot > 5.6) p('#17120F', side === 1 ? x + 5 : x - 4, 12, 4, 1);
  }
  if (shot > 6 && shot < 6.4) p('#FFFFFF', 17, 11, 3, 3);
  const roll = (t * 9) % 64;
  p('#C98A4A', roll - 6, 18 + (blink(t, 0.3) ? 0 : 1), 3, 3);
  bars(p);
};
const space: Draw = (p, t) => {
  fill(p, '#05060F');
  for (let i = 0; i < 26; i++) p(i % 3 ? '#8E95A8' : '#FFFFFF', 50 - ((i * 19 + t * (4 + (i % 3) * 5)) % 52), 3 + ((i * 7) % 20));
  p('#A35A3C', 35, 13, 13, 10);
  p('#A35A3C', 37, 11, 9, 2);
  p('#C9825A', 36, 15, 11, 2);
  const y = 9 + wave(t, 1.3, 3);
  p('#C9CDC9', 10, y, 11, 3);
  p('#C9CDC9', 21, y + 1, 3, 1);
  p('#7C8794', 10, y - 2, 4, 7);
  p('#6EC6E8', 17, y, 2, 1);
  p(blink(t, 0.15) ? '#F2C318' : '#F0713A', 6, y + 1, 4, 1);
  if (t % 3 < 1.6) p('#FF4B3E', 24 + (t % 3) * 24, y + 1, 5, 1);
  if (t % 3 > 1 && t % 3 < 1.8) p('#F2C318', 40, 9, 5, 4), p('#FFFFFF', 41, 10, 3, 2);
  bars(p);
};
const chase: Draw = (p, t) => {
  fill(p, '#26304A');
  for (let i = 0; i < 7; i++) {
    const x = 50 - ((i * 9 + t * 10) % 63);
    p('#111726', x, 5 + ((i * 5) % 6), 8, 14);
    for (let w = 0; w < 3; w++) p('#E8C766', x + 1 + w * 2, 8 + ((i * 5) % 6) + w, 1, 1);
  }
  p('#3B3E45', 0, 17, TV.w, 9);
  for (let i = 0; i < 5; i++) p('#E9E4D4', 50 - ((i * 13 + t * 40) % 65), 21, 6, 1);
  const car = (x: number, y: number, color: string) => {
    p(color, x, y, 13, 3);
    p(color, x + 3, y - 2, 6, 2);
    p('#A9D3E3', x + 4, y - 2, 4, 1);
    p('#0D0E10', x + 1, y + 2, 3, 2);
    p('#0D0E10', x + 9, y + 2, 3, 2);
  };
  car(30 + wave(t, 0.9, 4), 16, '#D7261E');
  const x = 7 + wave(t, 1.4, 4);
  car(x, 17, '#F1F1EC');
  p(blink(t, 0.2) ? '#2F6BFF' : '#FF3B30', x + 5, 14, 2, 1);
  bars(p);
};

/* 16:00 Music videos. A small planet in the corner, the song title is never readable. */
const video = (draw: Draw): Draw => (p, t, m) => {
  draw(p, t, m);
  p('#8E3BC4', 44, 2, 4, 4);
  p('#F2C318', 43, 4, 6, 1);
  if (t < 5) {
    p('#8E3BC4', 1, 20, 24, 5);
    scribble(p, '#FFFFFF', 2, 21, 18, 3);
    scribble(p, '#F2C318', 2, 23, 14, 5);
  }
};
const lights = (p: Block, t: number, colors: string[]) => {
  for (let i = 0; i < 5; i++)
    for (let y = 0; y < 18; y += 2) p(colors[i % colors.length], 4 + i * 10 + wave(t + i, 1.7, 5) * (y / 18), y, 2, 2);
};
/** The man with the platinum hair, the black beard and the better wardrobe. */
const azis = (p: Block, x: number, y: number, robe: string, trim: string, t: number) => {
  p('#F6F0DC', x + 2, y, 5, 2);
  p('#F6F0DC', x + 1, y + 1, 1, 2);
  p('#C98F68', x + 2, y + 2, 5, 5);
  p('#1B1512', x + 3, y + 3);
  p('#1B1512', x + 5, y + 3);
  p('#15110E', x + 2, y + 5, 5, 2);
  if (blink(t, 0.3)) p('#C4472F', x + 4, y + 5);
  p(trim, x + 1, y + 7, 7, 2);
  p(robe, x, y + 9, 9, 5);
  p(robe, x - 1, y + 12, 11, 8);
  p(trim, x + 4, y + 9, 1, 11);
  const arm = wave(t, 2, 2);
  p(robe, x - 3, y + 9 + arm, 3, 2);
  p(robe, x + 9, y + 9 - arm, 3, 2);
  p('#C98F68', x + 12, y + 8 - arm, 1, 2);
};
const goldSong: Draw = (p, t) => {
  fill(p, '#2A0B3A');
  lights(p, t, ['#7A2FA0', '#C2377E']);
  p('#4A1560', 0, 20, TV.w, 6);
  for (const x of [6, 38]) person(p, x + wave(t, 5, 1), 10, { hair: '#22160F', top: '#17191C', legs: '#17191C' }, blink(t, 0.3) ? 1 : 0);
  const x = 20 + wave(t, 2.5, 1);
  bust(p, x, 4, { hair: '#F0CF6A', top: '#E5A823', long: true }, blink(t, 0.3));
  p('#E5A823', x, 18, 9, 6);
  for (let i = 0; i < 4; i++) p('#FFF6DC', x + ((i * 4 + Math.floor(t * 6)) % 9), 13 + i * 3);
};
const roses: Draw = (p, t) => {
  fill(p, '#4A0D14');
  for (let i = 0; i < 9; i++) p('#7A1622', i * 6 + 1, 0, 3, 20);
  p('#1F0508', 0, 20, TV.w, 6);
  azis(p, 21, 3, '#C4182B', '#17191C', t);
  for (let i = 0; i < 12; i++) p(i % 2 ? '#FF5A6E' : '#E0243C', (i * 13 + wave(t + i, 1.5, 2)) % 50, (i * 9 + t * 6) % 26, 2, 1);
};
const convertible: Draw = (p, t) => {
  fill(p, '#6EC6E8');
  p('#FFE98A', 5, 3, 5, 5);
  p('#2F7FB0', 0, 12, TV.w, 5);
  for (let i = 0; i < 5; i++) p('#FFFFFF', (i * 11 + t * 3) % 52, 14 + (i % 2), 3, 1);
  p('#5A5D63', 0, 17, TV.w, 9);
  const palm = 50 - ((t * 9) % 60);
  p('#7A5A3C', palm + 3, 7, 1, 11);
  p('#4E9A3B', palm, 5, 7, 2);
  p('#4E9A3B', palm - 1, 7, 2, 2);
  p('#4E9A3B', palm + 6, 7, 2, 2);
  bust(p, 15, 7, { hair: '#22160F', top: '#F1F1EC' });
  p('#17191C', 17, 10, 5, 1);
  bust(p, 26, 7, { hair: '#7A2E1E', top: '#D8579A', long: true }, blink(t, 0.3));
  p('#FFFFFF', 8, 17, 33, 5);
  p('#D7261E', 8, 19, 33, 1);
  p('#17191C', 12, 20, 5, 4);
  p('#17191C', 32, 20, 5, 4);
};
/** „Ледена кралица“ (Ice Queen) */
const iceQueen: Draw = (p, t) => {
  fill(p, '#0E2A4A');
  for (const [x, h] of [[0, 15], [5, 10], [10, 18], [36, 18], [41, 11], [46, 15]]) {
    p('#7CC4E8', x, 24 - h, 4, h);
    p('#D6F1FC', x, 24 - h, 1, h);
  }
  p('#B9E4F5', 15, 6, 20, 16);
  p('#E9F8FE', 17, 4, 2, 18);
  p('#E9F8FE', 31, 4, 2, 18);
  p('#D6F1FC', 0, 22, TV.w, 4);
  azis(p, 21, 6, '#F4FBFF', '#8FD3F0', t);
  p('#CFF3FF', 23, 4, 5, 2);
  for (const x of [23, 25, 27]) p(blink(t + x, 0.4) ? '#FFFFFF' : '#8FE3FF', x, 2, 1, 2);
  for (let i = 0; i < 18; i++) p('#FFFFFF', (i * 11 + wave(t + i, 1, 2) + 50) % 50, (i * 7 + t * 5) % 26);
};
const accordion: Draw = (p, t) => {
  fill(p, '#1D4030');
  lights(p, t, ['#2E7A54', '#C98A1B']);
  p('#5C3521', 0, 20, TV.w, 6);
  bust(p, 9, 6, { hair: '#22160F', top: '#F1F1EC', beard: '#3A241A' });
  const pull = wave(t, 4, 2);
  p('#B3262E', 6 - pull, 15, 4, 6);
  p('#B3262E', 17 + pull, 15, 4, 6);
  for (let x = 10 - pull; x < 17 + pull; x++) p(x % 2 ? '#F1F1EC' : '#17191C', x, 15, 1, 6);
  for (let i = 0; i < 3; i++) person(p, 27 + i * 7, blink(t + i * 0.3, 0.3) ? 9 : 10, { hair: '#5A3420', top: ['#D7261E', '#F1F1EC', '#4E9A3B'][i], long: i !== 1 }, blink(t, 0.3) ? 1 : 0);
};
const pharaoh: Draw = (p, t) => {
  fill(p, '#1A1208');
  lights(p, t, ['#6B4A12', '#A87A1E']);
  for (const x of [3, 41]) p('#C98A1B', x, 5, 6, 17), p('#F2C318', x - 1, 4, 8, 2);
  p('#3A2A10', 0, 21, TV.w, 5);
  azis(p, 21, 3, '#17191C', '#F2C318', t);
  for (const x of [12, 35]) person(p, x, 9, { hair: '#22160F', top: '#F2C318', legs: '#F2C318' }, blink(t, 0.35) ? 1 : 0);
};

/* 20:00 Football. */
interface Kit { shirt: string; stripe?: string; shorts: string }
const player = (p: Block, x: number, y: number, kit: Kit, run: boolean, cheer = false) => {
  p('#D9A27C', x + 1, y);
  p(kit.shirt, x, y + 1, 3, 3);
  if (kit.stripe) p(kit.stripe, x + 1, y + 1, 1, 3);
  if (cheer) p('#D9A27C', x - 1, y - 1, 1, 2), p('#D9A27C', x + 3, y - 1, 1, 2);
  p(kit.shorts, x, y + 4, 3, 1);
  p('#D9A27C', run ? x - 1 : x, y + 5, 1, 2);
  p('#D9A27C', run ? x + 3 : x + 2, y + 5, 1, 2);
};
const pitch = (p: Block, t: number) => {
  for (let i = 0; i < 5; i++) p(i % 2 ? '#3F8F46' : '#4A9C50', i * 10, 0, 10, TV.h);
  p('#3A4152', 0, 0, TV.w, 5);
  for (let x = 0; x < TV.w; x += 2) p(['#D9A27C', '#7C8794', '#F1F1EC', '#2B3A5C'][(x * 3 + (blink(t + x, 0.7) ? 1 : 0)) % 4], x, 1 + (x % 3));
  p('#DDEBDD', 0, 6, TV.w, 1);
  p('#DDEBDD', 38, 10, 1, 13);
  p('#DDEBDD', 38, 10, 12, 1);
  p('#DDEBDD', 38, 23, 12, 1);
  p('#FFFFFF', 46, 11, 1, 10);
  p('#FFFFFF', 46, 11, 4, 1);
  for (let y = 13; y < 21; y += 2) p('#A9C9AC', 47, y, 3, 1);
};
const score = (p: Block, home: Kit, away: Kit, a: number, b: number) => {
  p('#12151C', 0, 0, 21, 7);
  p(home.shirt, 1, 1, 3, 5);
  if (home.stripe) p(home.stripe, 2, 1, 1, 5);
  write(p, '#FFFFFF', String(a), 5, 1);
  p('#FFFFFF', 9, 2);
  p('#FFFFFF', 9, 4);
  write(p, '#FFFFFF', String(b), 11, 1);
  p(away.shirt, 16, 1, 3, 5);
  if (away.stripe) p(away.stripe, 17, 1, 1, 5);
};
const TEAM = { green: { shirt: '#1F6B3A', shorts: '#F1F1EC' }, orange: { shirt: '#F08A3C', shorts: '#17191C' } };
const midfield: Draw = (p, t) => {
  pitch(p, t);
  const x = 19 + wave(t, 0.8, 12);
  const run = blink(t, 0.2);
  player(p, x - 6, 13, TEAM.green, run);
  player(p, x + 3, 9 + wave(t, 1.1, 2), TEAM.orange, !run);
  player(p, 8 + wave(t, 0.5, 4), 17, TEAM.orange, run);
  player(p, 30 + wave(t, 0.7, 4), 17, TEAM.green, !run);
  player(p, 42, 13, TEAM.orange, false);
  p('#FFFFFF', x + wave(t, 3, 2), 19 + wave(t, 2, 1));
  score(p, TEAM.green, TEAM.orange, 0, 0);
};
const BARCA: Kit = { shirt: '#A5203F', stripe: '#1F3F8F', shorts: '#1F3F8F' };
const REAL: Kit = { shirt: '#FFFFFF', shorts: '#E4E4EC' };
const GOAL = 7;
/** Barcelona against Real Madrid. Five attacks, five goals, all at the same end. */
const clasico: Draw = (p, t) => {
  const round = Math.min(4, Math.floor(t / GOAL));
  const s = t - round * GOAL;
  const scored = s > 3.4;
  const run = blink(t, 0.15);
  const lane = [13, 9, 16, 11, 14][round];
  pitch(p, t);
  const x = Math.min(31, 3 + s * 11);
  if (scored && s < 4) p('#F4F7EE', 46, 11, 4, 10);
  player(p, 24 + (scored ? 0 : wave(t, 1, 3)), 17, BARCA, run && !scored);
  player(p, 33, lane > 12 ? 8 : 16, BARCA, run && !scored);
  player(p, scored ? 43 : 42, scored ? 15 : 13 + wave(t, 2, 2), { shirt: '#F2C318', shorts: '#17191C' }, false);
  player(p, scored ? 27 : x - 9, lane + 1, REAL, run, scored);
  player(p, x, scored && run ? lane - 1 : lane, REAL, run && !scored, scored);
  if (scored) p('#FFFFFF', 48, 17);
  else if (s > 2.6) p('#FFFFFF', 34 + (s - 2.6) * 17, lane + 6 + (12 - lane) * (s - 2.6));
  else p('#FFFFFF', x + 4, lane + 6);
  score(p, BARCA, REAL, 0, round + (scored ? 1 : 0));
};

/* 22:15 A reality show: the confession chair, a row at the table, the vote. */
const watched = (p: Block, t: number) => {
  if (blink(t, 0.7)) p('#FF3B30', 2, 2, 2, 2);
  p('#F1F1EC', 45, 2, 3, 1);
  p('#F1F1EC', 47, 2, 1, 3);
  p('#F1F1EC', 2, 23, 3, 1);
  p('#F1F1EC', 2, 21, 1, 3);
};
const confession: Draw = (p, t) => {
  fill(p, '#5B2A6E');
  for (let i = 0; i < 6; i++) p('#6E3885', i * 9, 0, 4, 26);
  p('#C98A1B', 15, 7, 20, 19);
  p('#E5A823', 17, 5, 16, 3);
  bust(p, 20 + wave(t, 1.2, 1), 8, { hair: '#22160F', top: '#4E9A3B', long: true }, blink(t, 0.2));
  if (t % 4 > 2) p('#E3B08A', 31, 14 + wave(t, 6, 2), 3, 3);
  p('#4E9A3B', 20, 22, 9, 4);
  watched(p, t);
};
const row: Draw = (p, t) => {
  fill(p, '#D9C9A8');
  p('#8FC1E3', 17, 3, 15, 8);
  p('#F1F1EC', 24, 3, 1, 8);
  person(p, 9 + wave(t, 5, 1), 8, { hair: '#22160F', top: '#D7261E' });
  p('#E3B08A', 14 + wave(t, 7, 1), 12, 5, 1);
  person(p, 36 - wave(t, 4, 1), 8, { hair: '#E0B94F', top: '#2F4FA3', long: true });
  p('#E3B08A', 31 - wave(t, 6, 1), 11, 5, 1);
  person(p, 23, 10, { hair: '#7A6E64', top: '#7C8794' });
  p('#7B4B31', 6, 18, 38, 3);
  p('#5C3521', 9, 21, 2, 5);
  p('#5C3521', 39, 21, 2, 5);
  const plate = t % 5;
  if (plate > 3.4) p('#FFFFFF', 15 + (plate - 3.4) * 14, 15 - Math.sin((plate - 3.4) * 2) * 9, 3, 1);
  else p('#FFFFFF', 15, 17, 3, 1);
  watched(p, t);
};
const vote: Draw = (p, t) => {
  fill(p, '#131A2E');
  const out = Math.floor(t / 1.2);
  const looks: Look[] = [
    { hair: '#22160F', top: '#D7261E' }, { hair: '#E0B94F', top: '#2F9FB0', long: true },
    { hair: '#7A6E64', top: '#4E9A3B' }, { hair: '#7A2E1E', top: '#D8579A', long: true },
  ];
  looks.forEach((look, i) => {
    const on = t < 6 ? out % 4 === i : i === 2;
    p(on ? '#F2E3A0' : '#1D2744', 3 + i * 12, 4, 9, 18);
    person(p, 5 + i * 12, 8, look);
  });
  p('#0B0F1C', 0, 22, TV.w, 4);
  watched(p, t);
};

export interface Programme { from: number; id: string; draw: Draw }
const at = (h: number, min = 0) => h * 60 + min;

/** In order, starting at midnight. Each runs until the next one. */
export const programmes: Programme[] = [
  { from: 0, id: 'late', draw: reel([[10, slowRun], [7, volleyball], [8, corn], [9, rescue], [18, wardrobe], [9, saxophone]]) },
  { from: at(5, 30), id: 'ads', draw: reel([[3, sale], [3, knives], [3, mop], [3, callNow]]) },
  { from: at(6), id: 'morning', draw: reel([[9, sofa], [7, headlines], [7, weather], [7, recipe]]) },
  { from: at(10), id: 'quiz', draw: wheel },
  { from: at(12), id: 'news', draw: news },
  { from: at(12, 30), id: 'western', draw: western },
  { from: at(13, 40), id: 'space', draw: space },
  { from: at(14, 50), id: 'chase', draw: chase },
  {
    from: at(16),
    id: 'music',
    draw: reel([[11, video(goldSong)], [11, video(roses)], [10, video(convertible)], [13, video(iceQueen)], [10, video(accordion)], [11, video(pharaoh)]]),
  },
  { from: at(19), id: 'news', draw: news },
  { from: at(20), id: 'match', draw: midfield },
  { from: at(20, 30), id: 'clasico', draw: reel([[GOAL * 5 + 4, clasico]]) },
  { from: at(22, 15), id: 'reality', draw: reel([[9, confession], [9, row], [9, vote]]) },
];

export const programmeAt = (m: number) => programmes.findLast((x) => x.from <= m)!;
