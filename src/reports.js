// Server side of the owner's reports screen (editor/ReportsPage.tsx), shared by every site that sells products. Server-only.
//
// Switch it on in a site's server (after app.use(express.json())):
//   registerReports(app, { db, requireEditor, excludeName: /some name/i, firstDay: '2026-01-31T00:00:00-06:00' });
// db returns the site's admin PocketBase client and requireEditor is the site's sign-in check. Both settings are optional,
// per site: orders whose buyer name matches excludeName (the site's own test orders) and orders entered before firstDay
// are left out.
//
// Read from the PocketBase copy of the order list (web_shop_orders, only read here), one site's rows told apart by SITE_KEY
// from the server environment. "To order" adds up the items of every order not yet marked as ordered. What has been marked
// is kept as the orders' own ids (web_shop_report_marks), not as a time: an order can reach the copy minutes after it was
// placed, and a time cut-off would skip it. The Airtable record id is used because it stays the same when an order is
// copied again.
//
// GET  /api/editor/reports/to-order       (signed-in editor)  ->  { rows, total, from, to, orderIds }
// POST /api/editor/reports/to-order/mark  (signed-in editor)  { orderIds }  ->  { ok }

const ORDERS = 'web_shop_orders';
const MARKS = 'web_shop_report_marks';
const REPORT = 'to-order';
const siteKey = () => {
  const key = process.env.SITE_KEY;
  if (!key) throw new Error('SITE_KEY must be set');
  return key;
};

const orderId = (r) => r.airtableId || r.id;
const enteredAt = (r) => Date.parse(r.enteredAt || r.created);

async function allOrders(db) {
  const pb = db();
  return pb.collection(ORDERS).getFullList({ filter: pb.filter('siteKey = {:s}', { s: siteKey() }) });
}

async function markedIds(db) {
  const pb = db();
  const marks = await pb.collection(MARKS).getFullList({
    filter: pb.filter('siteKey = {:s} && report = {:r}', { s: siteKey(), r: REPORT }),
  });
  return new Set(marks.flatMap((m) => m.orderIds ?? []));
}

// Items are written "1 Name; 2 Other name"; one written without a number counts as 1.
function addUp(orders) {
  const totals = new Map();
  for (const order of orders) {
    for (const part of String(order.items ?? '').split(/[;\n]+/)) {
      const text = part.replace(/\s+/g, ' ').trim();
      if (!text) continue;
      const counted = /^(\d+) (.+)$/.exec(text);
      const qty = counted ? Number(counted[1]) : 1;
      const item = counted ? counted[2] : text;
      const key = item.toLowerCase();
      const line = totals.get(key);
      if (line) line.qty += qty; else totals.set(key, { item, qty });
    }
  }
  return [...totals.values()].sort((a, b) => a.item.localeCompare(b.item, 'en', { sensitivity: 'base' }));
}

export function registerReports(app, { db, requireEditor, excludeName, firstDay }) {
  const first = firstDay ? Date.parse(firstDay) : null;
  if (Number.isNaN(first)) throw new Error('The first day of the reports is not a date');
  app.get('/api/editor/reports/to-order', requireEditor, async (_req, res) => {
    try {
      const [rows, marked] = await Promise.all([allOrders(db), markedIds(db)]);
      // Empty rows in the list are not orders.
      const included = rows.filter((r) => (r.name || r.items) && !excludeName?.test(r.name) && (first === null || enteredAt(r) >= first) && !marked.has(orderId(r)));
      const lines = addUp(included);
      res.set('Cache-Control', 'no-store').json({
        rows: lines,
        total: lines.reduce((sum, l) => sum + l.qty, 0),
        from: included.length ? new Date(Math.min(...included.map(enteredAt))).toISOString() : null,
        to: new Date().toISOString(),
        orderIds: included.map(orderId),
      });
    } catch (error) {
      console.error('Report error:', error instanceof Error ? error.message : error);
      res.status(502).json({ error: 'The report could not be loaded. Try again.' });
    }
  });

  // Marks exactly the orders that were in the report on screen.
  app.post('/api/editor/reports/to-order/mark', requireEditor, async (req, res) => {
    const sent = req.body?.orderIds;
    if (!Array.isArray(sent) || !sent.length || !sent.every((id) => typeof id === 'string')) {
      return res.status(400).json({ error: 'There is nothing to mark.' });
    }
    try {
      const known = new Set((await allOrders(db)).map(orderId));
      const orderIds = sent.filter((id) => known.has(id));
      if (orderIds.length) await db().collection(MARKS).create({ siteKey: siteKey(), report: REPORT, orderIds });
      res.json({ ok: true });
    } catch (error) {
      console.error('Report mark error:', error instanceof Error ? error.message : error);
      res.status(502).json({ error: 'Could not mark as ordered. Try again.' });
    }
  });
}
