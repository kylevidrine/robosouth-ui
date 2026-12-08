// Server side of the two ticker blocks on every site. Server-only: STRAPI_API_KEY never leaves the site's server.
// Settings, read from the site's own server environment: STRAPI_URL, STRAPI_API_KEY, SITE_KEY.
//
// Each site's message lives in its own Strapi "site-page" row, found here by this server's SITE_KEY; the browser
// cannot name a site. The row names start with "_", which page names can never have, so they are never pages.
//   _birthday-ticker  puckData = { artist, message }  counts only on the day it was saved (Louisiana time)
//   _alert-ticker     puckData = { message }          stays until the message is cleared

const env = (name) => process.env[name] || '';
const ready = () => !!(env('STRAPI_URL') && env('STRAPI_API_KEY') && env('SITE_KEY'));
const DAY = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit' });

async function tickerRow(slug) {
  const siteKey = env('SITE_KEY');
  const query = new URLSearchParams({ 'filters[siteKey][$eq]': siteKey, 'filters[slug][$eq]': slug, 'pagination[limit]': '1' });
  const res = await fetch(`${env('STRAPI_URL')}/api/site-pages?${query}`, { headers: { Authorization: `Bearer ${env('STRAPI_API_KEY')}` } });
  if (!res.ok) throw new Error(`Strapi ticker read failed (${res.status})`);
  const row = (await res.json()).data?.[0];
  return row && row.siteKey === siteKey ? row : null;
}

const text = (row) => (typeof row?.puckData?.message === 'string' ? row.puckData.message.trim() : '');
const savedToday = (row) => !!row?.updatedAt && DAY.format(new Date(row.updatedAt)) === DAY.format(new Date());

// Public, read-only routes. An empty message means there is nothing to show.
export function registerSiteTickers(app) {
  const route = (path, slug, message, unavailable, failed) => app.get(path, async (_req, res) => {
    if (!ready()) return res.status(503).json({ error: unavailable });
    try {
      const row = await tickerRow(slug);
      res.set('Cache-Control', 'no-cache');
      res.json({ message: message(row) });
    } catch (error) {
      console.error('[tickers]', error instanceof Error ? error.message : error);
      res.status(500).json({ error: failed });
    }
  });
  route('/api/birthday-ticker', '_birthday-ticker', (row) => (savedToday(row) ? text(row) : ''), 'The ticker is not available right now.', 'Could not load the ticker.');
  route('/api/alert-ticker', '_alert-ticker', text, 'The alert is not available right now.', 'Could not load the alert.');
}
