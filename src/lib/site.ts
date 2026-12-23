import raw from '../data/site.json';

export interface Service {
  name: string;
  note?: string | null;
  minutes: number;
  price: number;
  calLink?: string;
}
export interface Barber {
  id: string;
  name: string | null;
  surname?: string | null;
  bio: string | null;
  photo: string | null;
  calUser: string | null;
  services: Service[];
}
export type BookableBarber = Barber & { name: string; calUser: string };
export interface Photo {
  src: string;
  alt: string;
}

/** Anything that is null, empty or starts with TODO is missing as far as the site is concerned. */
const clean = (v: string | null | undefined) => (v && !/^\s*TODO/i.test(v) ? v : null);

const barbers: Barber[] = (raw.barbers as Barber[]).map((b) => ({
  ...b,
  name: clean(b.name),
  surname: clean(b.surname),
  bio: clean(b.bio),
  photo: clean(b.photo),
  calUser: clean(b.calUser),
}));

export const site = {
  ...raw,
  barbers,
  hours: { ...raw.hours, closedDates: raw.hours.closedDates as string[] },
  photos: raw.photos as Photo[],
  social: { facebook: clean(raw.social.facebook), instagram: clean(raw.social.instagram) },
};

export const isBookable = (b: Barber): b is BookableBarber => Boolean(b.name && b.calUser);
export const bookable = barbers.filter(isBookable);

/** Working once he has a name and services. Without calUser, booking is by phone. */
export const isWorking = (b: Barber) => Boolean(b.name && (b.calUser || b.services.length));
export const working = barbers.filter(isWorking);
export const byPhone = (b: Barber) => !b.calUser;

export const asset = (path: string) =>
  `${import.meta.env.BASE_URL.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;

export const calHref = (calLink: string) => `https://cal.com/${encodeURI(calLink)}`;

/** „Вторник до събота“ (Tuesday to Saturday) */
export const openDays = raw.hours.display.split(',')[0];

/** „Неделя и понеделник“ (Sunday and Monday): the days missing from the opening hours. */
export const closedDays = (() => {
  const week = { Sunday: 'неделя', Monday: 'понеделник', Tuesday: 'вторник', Wednesday: 'сряда', Thursday: 'четвъртък', Friday: 'петък', Saturday: 'събота' };
  const names = Object.entries(week).filter(([d]) => !raw.hours.days.includes(d)).map(([, bg]) => bg);
  const text = names.length > 1 ? `${names.slice(0, -1).join(', ')} и ${names.at(-1)}` : (names[0] ?? '');
  return text && text[0].toUpperCase() + text.slice(1);
})();

/** „срещу блок 42“ (opposite block 42): the last part of the address. */
export const landmark = raw.address.split(',').pop()!.trim();

const prices = working.flatMap((b) => b.services.map((s) => s.price));
export const priceRange = prices.length
  ? [...new Set([Math.min(...prices), Math.max(...prices)])].join('–') + ' €'
  : undefined;
