/**
 * Booking through cal.com, over the page.
 * embed.js is only fetched on the first hover, touch or focus of a booking button.
 * If anything goes wrong, the visitor goes to the plain link.
 */
const EMBED_JS = 'https://app.cal.com/embed/embed.js';
const ORIGIN = 'https://cal.com';
const NS = 'nextcut';
const SCRIPT_TIMEOUT = 4000;
// While the calendar is loading, the cal.com modal cannot be closed. Nobody gets left locked inside it.
const CALENDAR_TIMEOUT = 15000;

type Api = ((...args: unknown[]) => void) & { q?: unknown[] };
type CalGlobal = Api & { loaded?: boolean; ns: Record<string, Api>; q: unknown[] };
declare global {
  interface Window {
    Cal?: CalGlobal;
  }
}

let ready: Promise<void> | undefined;
let current: { link: HTMLAnchorElement; timer: number } | undefined;

/** The official snippet (calcom/cal.com, packages/embeds/embed-snippet), only with types added. */
function snippet(C: any, A: string, L: string) {
  const p = (a: any, ar: IArguments | unknown[]) => a.q.push(ar);
  const d = C.document;
  C.Cal =
    C.Cal ||
    function () {
      const cal = C.Cal;
      const ar = arguments;
      if (!cal.loaded) {
        cal.ns = {};
        cal.q = cal.q || [];
        d.head.appendChild(d.createElement('script')).src = A;
        cal.loaded = true;
      }
      if (ar[0] === L) {
        const api: any = function () {
          p(api, arguments);
        };
        const namespace = ar[1];
        api.q = api.q || [];
        if (typeof namespace === 'string') {
          cal.ns[namespace] = cal.ns[namespace] || api;
          p(cal.ns[namespace], ar);
          p(cal, ['initNamespace', namespace]);
        } else p(cal, ar);
        return;
      }
      p(cal, ar);
    };
}

function load() {
  ready ??= new Promise<void>((resolve, reject) => {
    snippet(window, EMBED_JS, 'init');
    window.Cal!('init', NS, { origin: ORIGIN });
    const script = document.querySelector<HTMLScriptElement>(`script[src="${EMBED_JS}"]`)!;
    script.addEventListener('load', () => {
      const cal = window.Cal!.ns[NS];
      cal('on', { action: 'linkReady', callback: () => clearTimeout(current?.timer) });
      cal('on', { action: 'linkFailed', callback: () => current && leave(current.link) });
      resolve();
    });
    script.addEventListener('error', () => reject(new Error('embed.js')));
  });
  ready.catch(() => {});
  return ready;
}

const leave = (link: HTMLAnchorElement) => {
  clearTimeout(current?.timer);
  location.href = link.href;
};

async function open(link: HTMLAnchorElement) {
  if (link.hasAttribute('aria-busy')) return;
  link.setAttribute('aria-busy', 'true');
  try {
    await Promise.race([
      load(),
      new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), SCRIPT_TIMEOUT)),
    ]);
    clearTimeout(current?.timer);
    current = { link, timer: window.setTimeout(() => leave(link), CALENDAR_TIMEOUT) };
    window.Cal!.ns[NS]('modal', {
      calLink: link.dataset.book,
      config: { theme: 'dark', layout: 'month_view' },
    });
    // After closing, focus returns to the button it came from.
    const box = [...document.querySelectorAll('cal-modal-box')].pop();
    box?.addEventListener('close', () => {
      clearTimeout(current?.timer);
      link.focus({ preventScroll: true });
    });
  } catch {
    leave(link);
  } finally {
    link.removeAttribute('aria-busy');
  }
}

const bookLink = (e: Event) =>
  e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[data-book]') : null;

for (const type of ['pointerover', 'touchstart', 'focusin']) {
  document.addEventListener(type, (e) => bookLink(e) && load(), { passive: true });
}

document.addEventListener('click', (e) => {
  const link = bookLink(e);
  if (!link || e.defaultPrevented || e.button !== 0) return;
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  open(link);
});

export {};
