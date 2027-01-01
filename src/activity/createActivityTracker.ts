// Tells a site's server what a visitor did (the site activity log). Nothing here may ever slow down or break the site:
// nothing is waited for and every failure is ignored. The visitor is only a random id kept in the browser. No UI.
// The one shared piece that keeps something in the browser: the id, and that this tab's visit has been counted.
import type { BrowserEvent } from '../activityEvents';

export interface ActivityTrackerOptions {
  // Start of this site's browser storage names, for example 'my_site'.
  storagePrefix: string;
  // True for someone signed in to edit the site; their steps are not logged.
  signedIn: () => boolean;
}
export type ActivityDetails = { page?: string; product?: string; detail?: string; source?: string };
export interface ActivityTracker {
  track: (event: BrowserEvent, details?: ActivityDetails) => void;
  // Call with the page's address each time a page is shown.
  trackPage: (key: string) => void;
  // Starts listening for sizes or colors picked and error messages shown.
  watchScreen: () => void;
  // Send these with checkout so the server can put "sent to the payment page" on the same visitor.
  visitorHeaders: () => Record<string, string>;
}

export function createActivityTracker({ storagePrefix, signedIn }: ActivityTrackerOptions): ActivityTracker {
  const VISITOR_KEY = `${storagePrefix}_visitor`;
  const VISIT_KEY = `${storagePrefix}_visit`;
  let visitor = '';

  // The owner's own screens and anyone signed in to edit are not logged.
  const off = () => /^\/(edit|print)(\/|$)/.test(window.location.pathname)
    || new URLSearchParams(window.location.search).get('screenshot') === 'true'
    || signedIn();

  function visitorId() {
    if (visitor) return visitor;
    try { visitor = window.localStorage.getItem(VISITOR_KEY) || ''; } catch { /* blocked storage */ }
    if (!visitor) {
      visitor = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) => b.toString(16).padStart(2, '0')).join('');
      try { window.localStorage.setItem(VISITOR_KEY, visitor); } catch { /* the id lasts for this page only */ }
    }
    return visitor;
  }

  function track(event: BrowserEvent, details: ActivityDetails = {}) {
    try {
      if (off()) return;
      const body = JSON.stringify({ event, visitorId: visitorId(), page: window.location.pathname, ...details });
      if (navigator.sendBeacon?.('/api/activity', new Blob([body], { type: 'application/json' }))) return;
      fetch('/api/activity', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true }).catch(() => {});
    } catch { /* logging never gets in the way */ }
  }

  // Sent with checkout so the server can put "sent to the payment page" on the same visitor. Empty when not logging.
  function visitorHeaders(): Record<string, string> {
    try { return off() ? {} : { 'X-Visitor-Id': visitorId() }; } catch { return {}; }
  }

  // Where the visitor came from: the link's own tag, else the site that linked here.
  function source() {
    const query = new URLSearchParams(window.location.search);
    const tag = query.get('utm_source');
    if (tag) return tag.charAt(0).toUpperCase() + tag.slice(1);
    if (query.has('fbclid')) return 'Facebook';
    const from = document.referrer ? new URL(document.referrer).hostname : '';
    if (!from || from === window.location.hostname) return 'Direct';
    if (/(^|\.)(facebook\.com|fb\.com|fb\.me)$/.test(from)) return 'Facebook';
    if (/(^|\.)instagram\.com$/.test(from)) return 'Instagram';
    if (/(^|\.)google\.[a-z.]+$/.test(from)) return 'Google';
    return from.replace(/^www\./, '');
  }

  let lastPage = '';
  // One "visit" per browser tab, then one line for each page shown.
  function trackPage(key: string) {
    try {
      if (off() || key === lastPage) return;
      lastPage = key;
      let visited = false;
      try {
        visited = !!window.sessionStorage.getItem(VISIT_KEY);
        window.sessionStorage.setItem(VISIT_KEY, '1');
      } catch { /* blocked storage: counted as a new visit */ }
      if (!visited) track('visit', { source: source() });
      const delivery = new URLSearchParams(window.location.search).get('delivery');
      if (window.location.pathname === '/thank-you' && delivery) track('thank_you', { detail: delivery === 'ship' ? 'Ship it' : 'Local pickup' });
      else track('page_view');
    } catch { /* logging never gets in the way */ }
  }

  // Things the shop shows or takes that it does not report itself, read from the screen. Started once.
  let watching = false;
  function watchScreen() {
    if (watching) return;
    watching = true;
    try {
      // A size or color picked: the tapped choice belongs to the open list, whose button names the product.
      document.addEventListener('click', (e) => {
        try {
          const option = (e.target as Element | null)?.closest?.('[role="option"]');
          const list = option && document.querySelector('[aria-expanded="true"][aria-label^="Size or pack for "], [aria-expanded="true"][aria-label^="Color for "]');
          const label = /^(Size or pack|Color) for (.+)$/.exec(list?.getAttribute('aria-label') || '');
          if (option && label) track('option_picked', { product: label[2], detail: `${label[1]}: ${option.textContent?.trim()}` });
        } catch { /* ignore */ }
      }, true);

      // Every error message put on the screen, in the words shown.
      const ERRORS = 'p.text-destructive:not([data-slot]), div.text-destructive:not([data-slot]), [data-sonner-toast][data-type="error"]';
      const seen = new WeakMap<Element, string>();
      let waiting = false;
      new MutationObserver(() => {
        if (waiting) return;
        waiting = true;
        window.setTimeout(() => {
          waiting = false;
          try {
            document.querySelectorAll(ERRORS).forEach((el) => {
              const text = el.textContent?.trim() || '';
              if (text && seen.get(el) !== text) track('error_shown', { detail: text });
              seen.set(el, text);
            });
          } catch { /* ignore */ }
        }, 100);
      }).observe(document.body, { childList: true, subtree: true, characterData: true });
    } catch { /* logging never gets in the way */ }
  }

  return { track, trackPage, watchScreen, visitorHeaders };
}
