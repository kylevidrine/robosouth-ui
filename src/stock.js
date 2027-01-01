// Server side of inventory counts, shared by every site that sells some things from stock. Server-only, switched on per site.
//
// The site's own product list stays the authority. The counts kept here are the site's copy, pushed by the shop's
// automation (POST /api/automation/products/stock, see automation.js) and lowered when a paid order takes from stock. A
// product with no count is not tracked and is sold exactly as before. Nothing here ever stops a sale.
//
// Switch it on in a site's server:
//   const stock = createStock({ db, sell });
//   registerAutomationProducts(app, { db, requireEditor, syncStripe, stock });
// db returns the site's admin PocketBase client. sell([{ number, qty }]) lowers the counts in the owner's product list
// and answers { number: countNow }.
//
// PocketBase (admin-only rules): web_shop_stock { siteKey, number, quantity }, one row per tracked product, unique on
// siteKey + number; web_shop_stock_sales { siteKey, paymentId }, unique on siteKey + paymentId, so one payment takes
// from stock only once.

const COUNTS = 'web_shop_stock';
const SALES = 'web_shop_stock_sales';
const siteKey = () => {
  const key = process.env.SITE_KEY;
  if (!key) throw new Error('SITE_KEY must be set');
  return key;
};
const report = (what, error) => console.error(`${what}:`, error instanceof Error ? error.message : error);

// The lines of an order written "2 x Name (RR-0001); 1 x Other": how many of each product number.
export function stockLines(items) {
  return String(items ?? '').split('; ').flatMap((part) => {
    const found = /^(\d+) x .*\(([A-Za-z0-9-]+)\)$/.exec(part.trim());
    return found ? [{ number: found[2], qty: Number(found[1]) }] : [{ number: '', qty: 1 }];
  });
}

// The same product on several lines (two sizes) is one count.
function totals(lines) {
  const out = new Map();
  for (const { number, qty } of lines) out.set(number || '', (out.get(number || '') || 0) + qty);
  return out;
}

export function createStock({ db, sell }) {
  // Changes happen one at a time, so two sales (or a sale and a push) cannot overwrite each other.
  let queue = Promise.resolve();
  const inTurn = (task) => {
    const run = queue.catch(() => {}).then(task);
    queue = run;
    return run;
  };

  const rows = async () => {
    const pb = db();
    return pb.collection(COUNTS).getFullList({ filter: pb.filter('siteKey = {:s}', { s: siteKey() }) });
  };

  // { number -> count }. Empty when the counts cannot be read, which sells everything as before.
  async function counts() {
    try { return new Map((await rows()).map((r) => [r.number, r.quantity])); } catch (error) {
      report('Stock read error', error);
      return new Map();
    }
  }

  // 'all' = every product ordered is fully covered by its count, 'some' = at least one is, '' = none.
  async function coverage(lines) {
    if (!lines.length) return '';
    const have = await counts();
    const covered = [...totals(lines)].map(([number, qty]) => Boolean(number) && have.get(number) >= qty);
    return covered.every(Boolean) ? 'all' : covered.some(Boolean) ? 'some' : '';
  }

  // Writes the given counts; a null count stops tracking that product. Products not listed are left alone.
  async function apply(entries, have) {
    const pb = db();
    let changed = 0;
    for (const { number, quantity } of entries) {
      const row = have.get(number);
      if (quantity === null) {
        if (!row) continue;
        await pb.collection(COUNTS).delete(row.id);
      } else if (!row) await pb.collection(COUNTS).create({ siteKey: siteKey(), number, quantity });
      else if (row.quantity !== quantity) await pb.collection(COUNTS).update(row.id, { quantity });
      else continue;
      changed++;
    }
    return changed;
  }
  const byNumber = async () => new Map((await rows()).map((r) => [r.number, r]));

  const save = (entries) => inTurn(async () => apply(entries, await byNumber()));

  // A paid order takes from stock. Only products with a count above zero are sent to the owner's list. Never throws.
  function sold(paymentId, lines) {
    return inTurn(async () => {
      const have = await byNumber();
      const items = [...totals(lines)].filter(([number]) => number && have.get(number)?.quantity > 0).map(([number, qty]) => ({ number, qty }));
      if (!items.length) return;
      // The mark goes first: a second report of the same payment finds it and stops.
      await db().collection(SALES).create({ siteKey: siteKey(), paymentId });
      const now = await sell(items);
      await apply(Object.entries(now).map(([number, quantity]) => ({ number, quantity })), have);
    }).catch((error) => report(`Stock was not lowered for payment ${paymentId}`, error));
  }

  return { counts, coverage, save, sold };
}
