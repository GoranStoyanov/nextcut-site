/**
 * Who sits in the chairs, by the clock in Varna. A haircut and a combo take as long as in site.json,
 * and when the time is up the next client comes in. The clients are made up, they are not the real bookings.
 * Every day has its own order, the same for everyone who opens the site.
 */
import { CLIENTS, clamp, type Client } from './shop-art';
import { CHANGE, MOVES, change, clumps, type Moment, type MoveName } from './shop-moves';

/** Minutes since midnight, and how long the two services take. */
export interface Day {
  opens: number;
  closes: number;
  hair: number;
  combo: number;
}
export interface Slot {
  at: number;
  len: number;
  c: Client;
}

/** The day of each barber, filled from opening to closing time. seed: any number that changes with the date. */
export function plan({ opens, closes, hair, combo }: Day, seed: number, barbers = 2): Slot[][] {
  let s = seed >>> 0;
  const rand = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const shuffle = <T>(a: T[]) => {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  // How many combos and haircuts leave the least time over. With 9 hours of 45 and 60 minutes: 3 and 8, or 6 and 4.
  const total = closes - opens;
  const mixes = Array.from({ length: Math.floor(total / combo) + 1 }, (_, combos) => {
    const cuts = Math.floor((total - combos * combo) / hair);
    return { combos, cuts, over: total - combos * combo - cuts * hair };
  });
  const least = Math.min(...mixes.map((m) => m.over));
  const best = mixes.filter((m) => m.over === least);
  const mixed = best.filter((m) => m.combos && m.cuts);
  const choice = shuffle(mixed.length ? mixed : best);

  const days = Array.from({ length: barbers }, (_, k) => {
    const { combos, cuts, over } = choice[k % choice.length];
    let at = opens;
    const kinds = shuffle([...Array<boolean>(combos).fill(true), ...Array<boolean>(cuts).fill(false)]);
    return kinds.map((isCombo, i) => {
      const len = (isCombo ? combo : hair) + (i === kinds.length - 1 ? over : 0);
      at += len;
      return { at: at - len, len, isCombo };
    });
  });

  // Whoever has not been in for the longest is next, so nobody sits in both chairs at once.
  const last = new Map(shuffle([...CLIENTS]).map((c, i) => [c, i - 1000]));
  const clients = new Map<object, Client>();
  for (const v of days.flat().sort((a, b) => a.at - b.at)) {
    const c = CLIENTS.filter((x) => Boolean(x.combo) === v.isCombo).sort((a, b) => last.get(a)! - last.get(b)!)[0];
    last.set(c, v.at + v.len);
    clients.set(v, c);
  }
  return days.map((row) => row.map((v) => ({ at: v.at, len: v.len, c: clients.get(v)! })));
}

// What he does until which part of the appointment, over and over in this order.
const CUT: MoveName[] = ['clipper', 'fetch', 'scissors', 'sweep', 'scissors'];
const PLAN: Record<'hair' | 'combo', [until: number, moves: MoveName[]][]> = {
  hair: [[0.11, ['wash', 'fetch']], [0.8, CUT], [0.93, ['scissors', 'cologne', 'clipper']], [1, ['mirror', 'cologne']]],
  combo: [[0.08, ['wash', 'fetch']], [0.53, CUT], [0.87, ['shave', 'beard', 'fetch', 'beard']], [0.93, ['cologne', 'beard']], [1, ['mirror', 'cologne']]],
};

/** One movement with a client in the chair. g and b: how overgrown the hair and the beard are. */
export function act(k: number, name: MoveName, u: number, c: Client, g: number, b: number): Moment {
  const m = MOVES[name].run(k, u, { c, g, b });
  return {
    ...m, client: c, g, beard: b, side: MOVES[name].side, c: { cape: true, ...m.c },
    hairOnFloor: name === 'sweep' ? '' : clumps(k, 1 - g, c.hair),
  };
}

/** What happens at barber k's chair, sec seconds after midnight. null when nobody is there. */
export function moment(k: number, sec: number, row: Slot[]): Moment | null {
  const i = row.findIndex((v) => sec >= v.at * 60 && sec < (v.at + v.len) * 60);
  if (i < 0) return null;
  const { at, len, c } = row[i], t = sec - at * 60;
  if (t < CHANGE[k]) return change(k, t, row[i - 1]?.c, c);

  const done = t / (len * 60);
  const g = 1 - clamp((done - 0.1) / (c.combo ? 0.42 : 0.7)), b = 1 - clamp((done - 0.53) / 0.3);
  const stages = PLAN[c.combo ? 'combo' : 'hair'], n = stages.findIndex(([until]) => done < until);
  const moves = stages[n][1], from = n ? stages[n - 1][0] * len * 60 : CHANGE[k];
  let u = (t - from) % moves.reduce((sum, m) => sum + MOVES[m].d, 0);
  // Fabian starts further down the list, so they rarely do the same thing.
  for (let j = k * 2; ; j++) {
    const name = moves[j % moves.length];
    if (u < MOVES[name].d) return act(k, name, u, c, g, b);
    u -= MOVES[name].d;
  }
}
