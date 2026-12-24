# Next Cut: barbershop website

One-page site for a barbershop in Varna with two barbers. Most people arrive from a QR code, on a phone, and want one thing: to book a time. Everything on the site is in Bulgarian.

## Language

- Text that visitors see is in Bulgarian. That includes `alt`, `aria-label`, metadata and the values in `site.json`.
- Everything else is in English: documentation, code comments, build messages, commits and pull requests.

## Where things are

- `src/data/site.json`: the only source for names, prices, address, hours and links. None of it is written directly in the components.
- `public/logo/`: the logo as SVG.
  - `logo.svg` black, for a light or frosted background
  - `logo-on-dark.svg` for a dark background
  - `logo-badge.svg` black on a white circle. In the header at every size, the same as in `og.png`
  - `logo-current.svg` takes its colour from `currentColor`, only when inlined in the HTML
  - `icon.svg` just the face, for the favicon and other icon sizes, where the lettering is unreadable
- `public/fonts/`: Sofia Sans Extra Condensed (headings) and Sofia Sans (text), variable, 1 to 1000.
- `docs/skici.png`: sketches of the three designs. A direction, not a blueprint.
- `prompts/`: one task per design.
- `TODO.md`: what is missing.

## Technical rules

- Astro, static build, no UI framework and no CSS framework. Minimal JavaScript.
- The three designs are separate pages over the same data: `/` is design 1, then `/v2` and `/v3`. Their styles do not mix. `/v2` and `/v3` are `noindex`.
- Must deploy to both Cloudflare Pages and GitHub Pages: `site` and `base` are settings, and file paths go through `import.meta.env.BASE_URL`.
- `<html lang="bg">`. The fonts draw the Bulgarian letterforms by default, do not break that with `font-feature-settings`.
- Prices are in euro only.
- Works well from 320 px up. Buttons are at least 48 px high. Contrast at least 4.5:1. Visible focus. Respects `prefers-reduced-motion`.
- No loading screen, no content that waits for JavaScript to appear, no cookie banner, no external scripts on load.

## Booking through cal.com

- Every button is a real `<a href="https://cal.com/...">`, so it works without JavaScript.
- With JavaScript, a click opens the same calendar in a modal over the page. The official embed listens for `data-cal-link`, but it does NOT stop the link from navigating and does not recognise a click on an inlined `<svg>`. So do not put `data-cal-link` on the `<a>`. Write your own handler: `preventDefault()` and then `Cal.ns[...]("modal", { calLink, config })`.
- Cmd, Ctrl and middle click stay a normal link.
- `embed.js` loads on the first touch or hover of a booking button, not on page load. If it does not load within 4 seconds or throws, open the plain link.
- Settings: `theme: "dark"`, `layout: "month_view"`. Check the current snippet in the cal.com documentation, do not write it from memory.
- Never make a real booking when testing. Go as far as picking a time and stop there.

## Missing data

- A `null` or `TODO` value never appears on the site as text. A missing block is simply absent, or has a finished look without it.
- While the second barber has no `calUser`, his card has no link and says „Скоро“.
- Do not invent names, reviews, years of experience, awards or services. No stock photos.
- The reviews are quotes from Google, only shortened and without emoji. Do not rewrite them and do not put them in the structured data.
