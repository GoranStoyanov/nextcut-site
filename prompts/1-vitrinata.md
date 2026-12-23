# Design 1: The Shop Window

Read `CLAUDE.md`, `src/data/site.json`, `TODO.md` and look at `docs/skici.png` (the left sketch). Build design 1 at `/`. Do not start designs 2 and 3.

## The idea

The barbershop is a small pavilion between the apartment blocks in the Vazrazhdane district. Its window is frosted glass with horizontal bands and the logo in the middle. The site is that window in the evening: dark outside, lit inside, with the chair visible through the glass.

The feeling is heavy, quiet and expensive. Not "manly" with skulls, wood and gold.

## Visual language

- **Colours:** near black `#0B0C0C`, dirty white `#F1F1EC`, frosted glass `#8F938F`, warm light from inside `#FBF4E2`. The warm tone appears only where a lamp is lit, never as a button or text colour. No gold and no other accent.
- **Type:** Sofia Sans Extra Condensed 900, uppercase, line height around 0.86. The headline is the biggest thing on the screen and on a phone it fills almost the full width. Body text is Sofia Sans 500 to 700, at least 16 px.
- **Motif:** the two thin bands and the wide frosted strip from the glass. They divide the sections, show behind the photos and drive the animation. Not a single other decorative element.
- **Shape:** square corners, no shadows, no rounded cards, no decorative icons.

## The memorable moment

„Влизаш обрасъл.“ is behind the frosted glass: grey and slightly blurred. „Излизаш човек.“ is in front of it: white and sharp. On scroll the bands slide aside and the first sentence sharpens too.

Do it with CSS scroll-driven animations, with a static version that looks finished where they are unsupported or motion is turned off. Before scrolling, both sentences read without effort.

## The page

1. **First screen.** The window as an SVG or CSS scene with `logo.svg` on the glass, the headline, two equally strong buttons („Час при Пламен“ and the second barber) and the line „5,0 в Google · 31 отзива“ with a link. At 375 × 667 all of this is visible without scrolling. The scene is temporary: a photo of the window at dusk will replace it later, so make it a separate component with the same proportions.
2. **The two barbers.** Two large panels, stacked on a phone, side by side on a wide screen. Name in huge letters, one sentence, a „Виж свободните часове“ button. Without a photo the panel is frosted glass with the name on it and still looks finished.
3. **Prices.** A large list: service, minutes, euro. Each row leads to booking exactly that service. If the second barber has different prices, there is a column for each.
4. **Marquee.** The headline, at full size, across the whole screen. Once on the page. Stops when animations are turned off.
5. **Photos.** Only if `photos` is not empty: 3 to 6, black and white, in an uneven grid.
6. **Reviews.** The three quotes, large, with the name and a link to Google.
7. **Where we are.** „Срещу блок 42“ as the main landmark in huge letters, the full address, opening hours, „Упътване“ and „Обади се“ buttons. No embedded map.

On a phone, once the first-screen buttons leave the view, a bar with the two names appears at the bottom. It does not cover content and respects `env(safe-area-inset-bottom)`.

## Also

- `title`, `description`, a 1200 × 630 Open Graph picture with the logo and the headline, a favicon from `icon.svg`.
- JSON-LD `HairSalon` with name, address, coordinates, phone, hours and price range. No reviews and no rating.
- A `README.md` in English: how to run it, how to change a price, how to add the second barber, how to deploy to Cloudflare Pages and GitHub Pages.

## How to work

1. First show me, in a few sentences and one sketch of the first screen, how you will arrange the page. Then carry on without waiting, unless something in the brief contradicts itself.
2. Build it, run it and look at it in a real browser at 320, 375, 768 and 1440 px. Take screenshots and critique them like a demanding art director: does the empty space work, does the headline read, is it clear where to press. Fix it and look again.
3. Before saying it is done, check that:
   - Plamen's button opens the dark calendar over the page, and Escape closes it
   - with JavaScript turned off the button goes to cal.com
   - with `prefers-reduced-motion` the page is complete
   - Lighthouse on mobile: Performance and Accessibility at least 95, LCP under 2.5 seconds
   - there is no horizontal scroll, and `TODO`, `null` or `[име]` is not visible anywhere
4. Finally, say what is still missing in `TODO.md` and run the site locally so I can see it.
