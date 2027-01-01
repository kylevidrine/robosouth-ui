// Server side of the site activity log, shared by every site that turns it on. Server-only. Lines are kept in PocketBase
// web_shop_activity (admin-only rules), one site's rows told apart by SITE_KEY from the server environment. Writing is
// never waited for and never fails anything else.
//
// Switch it on in a site's server:
//   const activity = createActivityLog({ db, ordersCollection: 'web_orders' });
//   registerActivityLog(app, { log: activity.log, bodyParser: express.json({ limit: '4kb' }) });  // BEFORE app.use(express.json())
//   registerActivityPage(app, { db, requireEditor });
// and, in the site's own checkout and paid-payment handlers:
//   activity.sentToPayment(req, orderId, amount, delivery);   activity.paid(orderId, mode);
// db returns the site's admin PocketBase client, requireEditor is the site's sign-in check, ordersCollection is where the
// site keeps its orders (its "amount" field is read for the Paid line).
//
// POST /api/activity     (public, this site's pages only)  { event, visitorId, page, product, detail, source }  ->  empty
// GET  /api/editor/logs  (signed-in editor)  ?search=&page=&perPage=  ->  { rows, total }
// No names, emails, phones, addresses or IP addresses are kept.

import { BROWSER_EVENTS, EVENT_NAMES } from './activityEvents.js';

const ACTIVITY = 'web_shop_activity';
const PAGE_SIZES = [25, 50, 100, 500];
// The most lines one address may send in a minute. Addresses are only counted in memory, never saved.
const PER_MINUTE = 240;

const siteKey = () => {
  const key = process.env.SITE_KEY;
  if (!key) throw new Error('SITE_KEY must be set');
  return key;
};
const report = (what, error) => console.error(`${what}:`, error instanceof Error ? error.message : error);

// A visitor id is only the random one the browser made.
const cleanVisitor = (v) => (typeof v === 'string' && /^[a-z0-9-]{8,40}$/.test(v) ? v : '');
// One line of text, cut to length, with anything that looks like an email address or phone number taken out.
const clean = (v, max) => (typeof v === 'string' ? v : '')
  .replace(/\s+/g, ' ')
  .replace(/\S+@\S+\.\S+/g, '[email]')
  .replace(/\+?\d?[\s.-]?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}\b/g, ' [phone]')
  .trim().slice(0, max);
// The browser's plain name, apps with a built-in browser first (their names also carry Safari or Chrome).
const BROWSERS = [[/FBAN|FBAV|FB_IAB/, 'Facebook app'], [/Instagram/, 'Instagram app'], [/musical_ly|TikTok/i, 'TikTok app'], [/SamsungBrowser/, 'Samsung Internet'], [/Edg(e|A|iOS)?\//, 'Edge'], [/OPR\/|OPiOS/, 'Opera'], [/Firefox|FxiOS/, 'Firefox'], [/Chrome|CriOS/, 'Chrome'], [/Safari/, 'Safari']];
const deviceOf = (req) => {
  const agent = req.get('user-agent') || '';
  const kind = /Mobi|Android|iPhone|iPad|iPod/i.test(agent) ? 'Phone' : 'Computer';
  return `${kind}, ${BROWSERS.find(([match]) => match.test(agent))?.[1] ?? 'other browser'}`;
};

export function createActivityLog({ db, ordersCollection }) {
  // Only so many writes wait on PocketBase at once; beyond that, lines are dropped rather than piling up. One visitor's
  // lines are saved one after another, so they keep the order they happened in.
  let waiting = 0;
  const last = new Map();
  function log(entry) {
    if (waiting >= 100) return;
    waiting += 1;
    const who = entry.visitorId || '';
    const next = (last.get(who) ?? Promise.resolve()).then(async () => {
      try {
        await db().collection(ACTIVITY).create({ ...entry, siteKey: siteKey() }, { signal: AbortSignal.timeout(10_000) });
      } catch (error) {
        report('Activity log error', error);
      } finally {
        waiting -= 1;
        if (last.get(who) === next) last.delete(who);
      }
    });
    last.set(who, next);
  }

  // A buyer is being sent to the payment page. Skipped when the browser did not send its visitor id (editors).
  function sentToPayment(req, orderId, amount, delivery) {
    try {
      const visitorId = cleanVisitor(req.get('x-visitor-id'));
      if (!visitorId) return;
      log({ event: 'sent_to_payment', visitorId, orderId, amount, detail: delivery === 'ship' ? 'Ship it' : 'Local pickup', device: deviceOf(req) });
    } catch (error) { report('Activity log error', error); }
  }

  // An order was paid. The visitor is the one who was sent to the payment page for that order.
  function paid(orderId, mode) {
    void (async () => {
      try {
        const pb = db();
        const [sent] = (await pb.collection(ACTIVITY).getList(1, 1, { filter: pb.filter("siteKey = {:s} && event = 'sent_to_payment' && orderId = {:o}", { s: siteKey(), o: orderId }) })).items;
        const order = await pb.collection(ordersCollection).getOne(orderId, { fields: 'amount' });
        log({ event: 'paid', orderId, amount: order.amount, visitorId: sent?.visitorId || '', device: sent?.device || '', detail: mode === 'test' ? 'Test payment' : '' });
      } catch (error) { report('Activity log error', error); }
    })();
  }

  return { log, sentToPayment, paid };
}

// A browser always says which site a POST came from; only this one is listened to.
function sameSite(req) {
  try { return new URL(req.get('origin') || '').host === req.get('host'); } catch { return false; }
}

// The public address visitors' browsers report to. The answer is always empty and sent before anything is saved.
export function registerActivityLog(app, { log, bodyParser }) {
  let counts = new Map();
  setInterval(() => { counts = new Map(); }, 60_000).unref();
  app.post('/api/activity', bodyParser, (req, res) => {
    const ip = req.ip || 'unknown';
    const count = (counts.get(ip) || 0) + 1;
    counts.set(ip, count);
    if (count > PER_MINUTE) return res.status(429).end();
    const body = req.body || {};
    const event = String(body.event || '');
    const visitorId = cleanVisitor(body.visitorId);
    if (!sameSite(req) || !visitorId || !Object.hasOwn(BROWSER_EVENTS, event)) return res.status(400).end();
    res.status(204).end();
    log({
      event, visitorId, device: deviceOf(req),
      page: clean(String(body.page || '').split(/[?#]/)[0], 120),
      product: clean(body.product, 120),
      detail: clean(body.detail, 300),
      source: clean(body.source, 60),
    });
  }, (_error, _req, res, _next) => { res.status(400).end(); });
}

// One page of the log, newest first. The search matches the visitor id, the event's name and the line's own words.
export async function activityPage(db, search, page, perPage) {
  const pb = db();
  const q = String(search).trim().slice(0, 100);
  let filter = pb.filter('siteKey = {:s}', { s: siteKey() });
  if (q) {
    const named = Object.entries(EVENT_NAMES).filter(([, name]) => name.toLowerCase().includes(q.toLowerCase()));
    const any = [
      pb.filter('visitorId ~ {:q} || product ~ {:q} || detail ~ {:q} || page ~ {:q} || source ~ {:q} || device ~ {:q} || orderId ~ {:q}', { q }),
      ...named.map(([event]) => pb.filter('event = {:e}', { e: event })),
    ];
    filter += ` && (${any.join(' || ')})`;
  }
  const found = await pb.collection(ACTIVITY).getList(page, perPage, { filter, sort: '-created', fields: 'id,created,visitorId,event,page,product,detail,source,device,orderId,amount' });
  return { rows: found.items, total: found.totalItems };
}

export function registerActivityPage(app, { db, requireEditor }) {
  app.get('/api/editor/logs', requireEditor, async (req, res) => {
    const page = Math.max(1, Math.floor(Number(req.query.page)) || 1);
    const perPage = PAGE_SIZES.includes(Number(req.query.perPage)) ? Number(req.query.perPage) : 25;
    try {
      res.set('Cache-Control', 'no-store').json(await activityPage(db, String(req.query.search || ''), page, perPage));
    } catch (error) {
      report('Logs error', error);
      res.status(502).json({ error: 'The logs could not be loaded. Try again.' });
    }
  });
}
