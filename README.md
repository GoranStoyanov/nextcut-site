# Next Cut

The website of the Next Cut barbershop in Varna. One static page, built with Astro.
All the data is in one file: `src/data/site.json`.

The text on the site is in Bulgarian. Documentation, code comments and commits are in English.

## Running it

Needs Node 22.23.4 or newer.

```bash
npm install
```

```bash
npm run dev
```

The site is at http://localhost:4321. `npm run build` makes the finished version in `dist/`, and `npm run preview` shows it.

## Changing a price

In `src/data/site.json`, find the service under the right barber and change `price` (a number, in euro). The minutes are in `minutes`.
The price on the page, in the Google description and in the structured data follows automatically.

The price in cal.com is separate and is changed there.

## Adding the second barber

Fabian's name, prices and calendar are already in. What is missing is a sentence about him and a portrait. In `site.json`, that is the entry with `"id": "fabian"`:

```json
{
  "id": "fabian",
  "name": "Фабиан",
  "surname": "Милков",
  "bio": "Едно изречение за него",
  "photo": null,
  "calUser": "plamen-next-cut-put5wn",
  "services": [
    { "name": "Коса", "minutes": 45, "price": 15 }
  ]
}
```

- `calUser` is the part of his link after `https://cal.com/`.
- The service names must match Plamen's („Коса“, „Комбо“) so that they share a row in the prices.
- Once `calUser` is set, his booking buttons open his calendar. If his prices differ from Plamen's, the price list gets a column for each barber.
- While there is no `calUser` but there are a `name` and `services`, his buttons call the number in `phone`. Without services the panel is dark and says „Скоро“.

A value that is `null` or starts with `TODO` does not appear on the site.

## The TV in the shop window

An Easter egg: the programme changes with the clock in Varna, and the clock on the wall shows the right time. The timetable is `programmes`, at the end of `src/lib/tv.ts`: change `from` to move a programme, or write a new `draw` function on a grid of 50 x 26 blocks.

## Who is in the shop

Clients come and go by the clock in Varna, a different order every day. A haircut and a combo take as long as `minutes` in `site.json`, between `opens` and `closes`. When the time is up the client leaves, the barber sweeps and the next one comes in. They are made up and have nothing to do with the real bookings.

- `src/lib/shop-art.ts`: how the clients, the barbers and the chairs look. A new client is one line in `CLIENTS`.
- `src/lib/shop-moves.ts`: the movements: clippers, scissors, washing, shaving, sweeping, cologne, the hand mirror and so on.
- `src/lib/shop-day.ts`: the order of the clients, and what is done at which stage of the appointment.
- `src/scripts/shop.ts`: draws it. It stops off screen, and with reduced motion it is a still picture.

Without JavaScript the people drawn in `Scene.astro` stay.

## Christmas decorations

`christmas.lastDay` in `site.json` is the last day in Varna with lights on the blocks, a tree on the porch and a Santa hat on Plamen. After it they disappear by themselves. For next Christmas, write the new date there in early December.

`christmas.fireworksLastDay` is the last day with fireworks. They go off every now and then, only while the sky in the scene is dark, and never with reduced motion. Change it together with `lastDay`.

## The shop after hours

Outside opening hours, on days off and on `closedDates` the shop in the scene is empty and a „Затворено“ sign hangs in the window. It follows the same `hours` as the „Отворено сега“ line, by the clock in Varna. Booking works all the time.

## Days off

Add the date to `closedDates` under `hours` in `site.json`, for example `"closedDates": ["2027-01-01"]`. That day the site says it is closed and Google gets the same information. Close the day in cal.com separately.

The „Отворено сега“ line follows the clock in Varna and `days`, `opens` and `closes` in the same place. The large text uses `display`, so change both.

The answers under „Преди да дойдеш“ are in `beforeYouCome`.

## Photos

The files go in `src/photos/`, and `site.json` only holds their names. The site resizes them and makes them black and white by itself.

| Field | What it is | Example |
| --- | --- | --- |
| `photo` on a barber | A portrait, preferably vertical | `"plamen.jpg"` |
| `photos` | 3 to 6 shots of their work | `[{ "src": "1.jpg", "alt": "Какво се вижда" }]` |

`alt` is read out to visitors, so write it in Bulgarian.

`public/og.png` is the picture shown when the link is shared. It is a finished file and does not change by itself if you change the headline or the drawing of the shop.

## The drawing on the first screen

The shop is in `src/components/v1/Scene.astro`. Day or night is worked out from the sun above the coordinates in `geo`, not from the phone's clock. The sun and moon at the top are a button that switches them by hand, which is handy for checking.

The clipper sound is made in the browser (`src/scripts/clipper-sound.ts`), there is no audio file. It only plays after a press.

## Address settings

| Variable | When | Example |
| --- | --- | --- |
| `SITE_URL` | Required for the real site. Without it the build is a preview: hidden from Google (`noindex`), with no sharing picture, `sitemap.xml` or `robots.txt` | `https://example.bg` |
| `PREVIEW_URL` | A preview address, without `BASE_PATH`. Gives a sharing picture, but the site stays hidden from Google | `https://username.github.io` |
| `BASE_PATH` | Only if the site is in a subfolder | `/nextcut-site` |

## Just to show it to someone

1. Run `npm run build` without `SITE_URL`.
2. Open <https://app.netlify.com/drop> and drop the `dist` folder there.
3. You get a link. With a free account it stays yours, and you can update it by dropping the folder again.

## Cloudflare Pages

This is for the real site. A project uploaded by drag and drop cannot be connected to GitHub later, so create this one straight from the repository.

1. Push the project to GitHub.
2. In Cloudflare: Workers & Pages, create a Pages project and connect it to the repository.
3. Build command: `npm run build`. Output directory: `dist`.
4. Add the variables `SITE_URL` with the domain and `NODE_VERSION` with the value `24`.
5. Attach the domain under Custom domains.

Every push to the main branch updates the site.

After launch: add the domain to Google Search Console and submit `sitemap.xml`, and change the link in the Google Maps profile to the site.

## GitHub Pages

This is where <https://nextcutbyplamen.com> runs now.

`.github/workflows/pages.yml` publishes the site on every push to `main`, with `SITE_URL` set to the domain. The repository needs Settings, Pages, Source: GitHub Actions, and the domain under Custom domain.

DNS is at Porkbun: `ALIAS` for the root and `CNAME` for `www`, both to `goranstoyanov.github.io`.

The GitHub Pages terms do not allow hosting an online business. A page that only links to a booking calendar is a grey area, so Cloudflare Pages (above) is the safer long-term home.
