// Server side of the "automation adds a product with its picture" entry point, shared by every site that sells products.
// Server-only. Any automation can call it; nothing here depends on where the product came from.
//
// Switch it on in a site's server (after app.use(express.json())):
//   registerAutomationProducts(app, { db, requireEditor, syncStripe: syncStripeVariants });
// db returns the site's admin PocketBase client, requireEditor is the site's sign-in check, and syncStripe is the site's
// own Stripe update (null for a site that does not sell through Stripe).
//
// Each site's key is made on its Automation screen (the automation sends it as X-Automation-Key). Only a fingerprint of
// it is kept, in PocketBase web_automation_keys, one row per site. Settings from the server environment: STRAPI_URL,
// STRAPI_API_KEY, SITE_KEY.
//
// GET  /api/editor/automation      (signed-in editor)  ->  { key: { keyEnd, madeAt, lastUsedAt } }, or { key: null } with no key
// DELETE /api/editor/automation/key (signed-in editor) ->  { ok }, after which the products entry point answers 401
// POST /api/editor/automation/key  (signed-in editor)  ->  { key }, replacing any earlier key
//
// POST /api/automation/products  { name, description, price, pictureUrl }  ->  { product }
// Sending the same name, price and description again returns the product already saved.
//
// With a permanent product number: { number, name, description, price, pictureUrl, pictureId }  ->  { product, added }
// The product of this site with that number is updated (name, description, price, picture, shown) or, when there is none,
// added under it. pictureId is the sender's own id for the picture: the same one again is not downloaded again. Needs the
// text field "productNumber" on the Strapi product; a site that never sends a number does not use it.
//
// POST /api/automation/products/order  { order: [{ id, position }] }  ->  { products, changed }
// Sets the order this site's products show in; nothing else about a product changes and Stripe is not touched.
// id is the product's id from the answer above; position is a whole number, 1 shows first. Every other product of this site
// (not listed, or with no position) goes after all the numbered ones. Send the whole list each time.
//
// Only for a site that passes `stock` (see stock.js):
// POST /api/automation/products/stock  { stock: [{ number, quantity }] }  ->  { products, changed }
// quantity is a whole number, or null for a product that is not counted (sold as pre-order).

import crypto from 'node:crypto';
import dns from 'node:dns';
import https from 'node:https';
import net from 'node:net';
import { uploadSiteImage } from './media.js';

const env = (name) => process.env[name] || '';
const ready = () => !!(env('STRAPI_URL') && env('STRAPI_API_KEY') && env('SITE_KEY'));

const NOT_AVAILABLE = 'Products are not available right now.';
const BAD_ADDRESS = 'The picture address is not allowed.';
const NO_PICTURE = 'The picture could not be downloaded.';
const TOO_LARGE = 'The picture is too large. Use one of 20 MB or less.';
const MAX_PICTURE = 20 * 1024 * 1024;
const NO_ORDER = 'The product order could not be read.';
const KEYS = 'web_automation_keys';
const fingerprint = (key) => crypto.createHash('sha256').update(key).digest('hex');

class Invalid extends Error {}
// The product was saved on the site but Stripe could not be updated; sending it again retries.
class StripeSync extends Error {}

// The picture address comes from outside, so it must never reach this server's own machine or private network.
const blocked4 = new net.BlockList();
for (const [address, prefix] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12],
  ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24],
  ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4],
]) blocked4.addSubnet(address, prefix, 'ipv4');
// IPv6: only ordinary public addresses (2000::/3), less the ranges inside it that can wrap a private IPv4 address.
const global6 = new net.BlockList();
global6.addSubnet('2000::', 3, 'ipv6');
const blocked6 = new net.BlockList();
for (const [address, prefix] of [['2001::', 32], ['2001:db8::', 32], ['2002::', 16]]) blocked6.addSubnet(address, prefix, 'ipv6');

function isPublic(address) {
  const family = net.isIP(address);
  if (family === 4) return !blocked4.check(address, 'ipv4');
  if (family === 6) return global6.check(address, 'ipv6') && !blocked6.check(address, 'ipv6');
  return false;
}

// Checked at the moment of connecting, so a name cannot pass the check and then point somewhere else.
function publicLookup(hostname, options, callback) {
  dns.lookup(hostname, { ...options, all: true }, (error, addresses) => {
    if (error) return callback(error);
    if (!addresses.length || !addresses.every((a) => isPublic(a.address))) return callback(new Invalid(BAD_ADDRESS));
    if (options.all) return callback(null, addresses);
    callback(null, addresses[0].address, addresses[0].family);
  });
}

// Downloads one picture: https only, public hosts only, no redirects, image content only, 20 MB at most.
function downloadPicture(address) {
  let url;
  try { url = new URL(String(address)); } catch { throw new Invalid(BAD_ADDRESS); }
  const host = url.hostname.replace(/^\[|\]$/g, '');
  // A numeric address is never looked up, so it is checked here.
  if (url.protocol !== 'https:' || url.username || url.password || (net.isIP(host) && !isPublic(host))) throw new Invalid(BAD_ADDRESS);
  return new Promise((resolve, reject) => {
    const fail = (error) => reject(error instanceof Invalid ? error : new Invalid(NO_PICTURE));
    const request = https.get(url, { agent: false, lookup: publicLookup, signal: AbortSignal.timeout(30000), headers: { 'User-Agent': 'robosouth-automation' } }, (response) => {
      const type = String(response.headers['content-type'] || '').split(';')[0].trim().toLowerCase();
      const stop = (message) => { reject(new Invalid(message)); request.destroy(); };
      if (response.statusCode !== 200 || !type.startsWith('image/')) return stop(NO_PICTURE);
      if (Number(response.headers['content-length']) > MAX_PICTURE) return stop(TOO_LARGE);
      const chunks = [];
      let size = 0;
      response.on('data', (chunk) => {
        size += chunk.length;
        if (size > MAX_PICTURE) return stop(TOO_LARGE);
        chunks.push(chunk);
      });
      response.on('end', () => (response.complete && size ? resolve({ buffer: Buffer.concat(chunks), type }) : reject(new Invalid(NO_PICTURE))));
      response.on('error', fail);
    });
    request.on('error', fail);
  });
}

async function strapi(pathAndQuery, init = {}) {
  const res = await fetch(`${env('STRAPI_URL')}${pathAndQuery}`, {
    ...init,
    headers: { Authorization: `Bearer ${env('STRAPI_API_KEY')}`, 'Content-Type': 'application/json' },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    // Strapi's own reason goes into the server log only, never to the caller.
    throw new Error(`Strapi ${init.method || 'GET'} ${pathAndQuery.split('?')[0]} failed (${res.status})${body.error ? `: ${body.error.message || ''} ${JSON.stringify(body.error.details || {}).slice(0, 300)}` : ''}`);
  }
  return body;
}

function toProduct(row) {
  const first = Array.isArray(row.image) ? row.image[0] : row.image;
  return {
    id: row.documentId,
    name: row.name,
    description: row.description ?? '',
    price: row.price,
    choices: Array.isArray(row.choices) ? row.choices : [],
    colors: Array.isArray(row.colors) ? row.colors : [],
    imageId: first ? String(first.id) : null,
    imageUrl: first ? (first.url.startsWith('http') ? first.url : `${env('STRAPI_URL')}${first.url}`) : null,
    active: row.active !== false,
    sortOrder: row.sortOrder ?? 0,
    ...(row.productNumber ? { number: row.productNumber } : {}),
  };
}

function checkedNumber(value) {
  if (value === undefined) return null;
  const number = typeof value === 'string' ? value.trim() : '';
  if (!/^[A-Za-z0-9-]{1,40}$/.test(number)) throw new Invalid('The product number could not be read.');
  return number;
}

function checked({ name, description, price }) {
  const trimmed = typeof name === 'string' ? name.trim() : '';
  if (!trimmed) throw new Invalid('Enter the product name.');
  if (typeof description !== 'string') throw new Invalid('The description could not be read. Try again.');
  if (typeof price !== 'number' || !Number.isFinite(price) || price < 0) throw new Invalid('Enter the price in dollars, 0 or more.');
  return { name: trimmed, description: description.trim(), price: Math.round(price * 100) / 100, choices: [], colors: [], active: true, sortOrder: 0 };
}

export function registerAutomationProducts(app, { db, requireEditor, syncStripe, stock } = {}) {
  if (!app || typeof db !== 'function' || typeof requireEditor !== 'function' || (syncStripe !== null && typeof syncStripe !== 'function')) {
    throw new Error('registerAutomationProducts needs app, db, requireEditor and syncStripe (a function, or null)');
  }

  // This site's saved key row, or undefined before the first key is made.
  const savedKey = async () => {
    const pb = db();
    const rows = await pb.collection(KEYS).getFullList({ filter: pb.filter('siteKey = {:s}', { s: env('SITE_KEY') }) });
    return rows[0];
  };

  app.get('/api/editor/automation', requireEditor, async (_req, res) => {
    if (!env('SITE_KEY')) return res.status(503).json({ error: NOT_AVAILABLE });
    try {
      const row = await savedKey();
      // Only the last 4 characters and the times leave the server, never the key or its fingerprint.
      const time = (value) => (value ? new Date(value).toISOString() : null);
      const info = row ? { keyEnd: row.keyEnd || null, madeAt: time(row.madeAt), lastUsedAt: time(row.lastUsedAt) } : null;
      res.set('Cache-Control', 'no-store').json({ key: info });
    } catch (error) {
      console.error('[automation] key time:', error instanceof Error ? error.message : error);
      res.status(500).json({ error: 'The key details could not be loaded. Try again.' });
    }
  });

  app.post('/api/editor/automation/key', requireEditor, async (_req, res) => {
    if (!env('SITE_KEY')) return res.status(503).json({ error: NOT_AVAILABLE });
    try {
      const key = crypto.randomBytes(32).toString('hex');
      const row = await savedKey();
      const saved = { keyHash: fingerprint(key), keyEnd: key.slice(-4), madeAt: new Date().toISOString(), lastUsedAt: '' };
      if (row) await db().collection(KEYS).update(row.id, saved);
      else await db().collection(KEYS).create({ siteKey: env('SITE_KEY'), ...saved });
      res.set('Cache-Control', 'no-store').json({ key });
    } catch (error) {
      console.error('[automation] key:', error instanceof Error ? error.message : error);
      res.status(500).json({ error: 'The key could not be made. Try again.' });
    }
  });

  app.delete('/api/editor/automation/key', requireEditor, async (_req, res) => {
    if (!env('SITE_KEY')) return res.status(503).json({ error: NOT_AVAILABLE });
    try {
      const row = await savedKey();
      if (row) await db().collection(KEYS).delete(row.id);
      res.json({ ok: true });
    } catch (error) {
      console.error('[automation] key delete:', error instanceof Error ? error.message : error);
      res.status(500).json({ error: 'The key could not be deleted. Try again.' });
    }
  });

  const toStripe = async (product, previous) => {
    if (!syncStripe) return;
    try { await syncStripe(product, previous); } catch (error) {
      console.error('[products] Stripe sync:', error instanceof Error ? error.message : error);
      throw new StripeSync(`The product was saved, but it could not be updated in Stripe${error instanceof Error && error.message ? `: ${error.message}` : ''}. Save it again to retry.`);
    }
  };

  // True when the request carries this site's key.
  const allowed = async (req) => {
    const given = String(req.headers['x-automation-key'] || '');
    const row = given ? await savedKey() : undefined;
    if (!row || !crypto.timingSafeEqual(Buffer.from(fingerprint(given)), Buffer.from(row.keyHash))) return false;
    // A failure to note the time must not stop the request.
    await db().collection(KEYS).update(row.id, { lastUsedAt: new Date().toISOString() })
      .catch((error) => console.error('[automation] last used:', error instanceof Error ? error.message : error));
    return true;
  };

  app.post('/api/automation/products/order', async (req, res) => {
    if (!ready()) return res.status(503).json({ error: NOT_AVAILABLE });
    try {
      if (!(await allowed(req))) return res.status(401).json({ error: 'Not allowed.' });
      const order = req.body?.order;
      if (!Array.isArray(order)) throw new Invalid(NO_ORDER);
      const wanted = new Map();
      for (const entry of order) {
        const { id, position } = entry || {};
        if (typeof id !== 'string' || !Number.isSafeInteger(position) || position < 1) continue;
        wanted.set(id, Math.min(position, wanted.get(id) ?? position));
      }
      // Only rows carrying this site's key are read, so only those can ever be changed.
      const rows = [];
      for (let page = 1; ; page++) {
        const query = new URLSearchParams({ 'filters[siteKey][$eq]': env('SITE_KEY'), 'fields[0]': 'sortOrder', 'sort[0]': 'createdAt:asc', 'pagination[page]': String(page), 'pagination[pageSize]': '100' });
        const body = await strapi(`/api/products?${query}`);
        rows.push(...(body.data || []));
        if (page >= (body.meta?.pagination?.pageCount ?? 1)) break;
      }
      const last = rows.reduce((max, row) => Math.max(max, wanted.get(row.documentId) ?? 0), 0);
      let changed = 0;
      for (const row of rows) {
        const sortOrder = wanted.get(row.documentId) ?? (last ? last + 1 : 0);
        if (row.sortOrder === sortOrder) continue;
        await strapi(`/api/products/${row.documentId}`, { method: 'PUT', body: JSON.stringify({ data: { sortOrder } }) });
        changed++;
      }
      res.json({ products: rows.length, changed });
    } catch (error) {
      if (error instanceof Invalid) return res.status(400).json({ error: error.message });
      console.error('[products] order:', error instanceof Error ? error.message : error);
      res.status(500).json({ error: 'The product order could not be saved. Try again.' });
    }
  });

  if (stock) app.post('/api/automation/products/stock', async (req, res) => {
    if (!ready()) return res.status(503).json({ error: NOT_AVAILABLE });
    try {
      if (!(await allowed(req))) return res.status(401).json({ error: 'Not allowed.' });
      const sent = req.body?.stock;
      if (!Array.isArray(sent)) throw new Invalid('The stock counts could not be read.');
      const entries = sent.filter((e) => e?.number).map((e) => ({
        number: checkedNumber(e.number),
        // Below zero counts as none; a blank stays blank.
        quantity: typeof e.quantity === 'number' && Number.isFinite(e.quantity) ? Math.max(0, Math.floor(e.quantity)) : null,
      }));
      res.json({ products: entries.length, changed: await stock.save(entries) });
    } catch (error) {
      if (error instanceof Invalid) return res.status(400).json({ error: error.message });
      console.error('[products] stock:', error instanceof Error ? error.message : error);
      res.status(500).json({ error: 'The stock counts could not be saved. Try again.' });
    }
  });

  // One at a time per number, so the same product sent twice at once cannot be added twice.
  const busy = new Map();
  const oneAtATime = (number, task) => {
    const run = (busy.get(number) || Promise.resolve()).catch(() => {}).then(task);
    busy.set(number, run);
    return run.finally(() => { if (busy.get(number) === run) busy.delete(number); });
  };

  const picture = async (address, label) => {
    const got = await downloadPicture(address);
    const [file] = await uploadSiteImage(got.buffer, `${label}.${got.type.split('/')[1]}`, got.type);
    if (!file) throw new Error('Strapi upload returned no file');
    return file.id;
  };

  // Updates this site's product carrying the number, or adds it. Sizes, colors and the position are left as they are.
  const saveNumbered = async (number, data, body) => {
    const siteKey = env('SITE_KEY');
    const query = new URLSearchParams({ 'filters[siteKey][$eq]': siteKey, 'filters[productNumber][$eq]': number, populate: 'image', 'sort[0]': 'createdAt:asc', 'pagination[pageSize]': '1' });
    const existing = (await strapi(`/api/products?${query}`)).data?.[0];
    const pictureId = typeof body.pictureId === 'string' ? body.pictureId.replace(/[^A-Za-z0-9]/g, '').slice(0, 60) : '';
    const label = `product-${number}-${pictureId || Date.now()}`;
    let saved;
    if (existing) {
      const images = [existing.image].flat().filter(Boolean);
      const same = pictureId && images[0]?.name?.startsWith(`${label}.`);
      const changes = { name: data.name, description: data.description, price: data.price, active: true };
      if (!same && body.pictureUrl) changes.image = [await picture(body.pictureUrl, label)];
      saved = (await strapi(`/api/products/${existing.documentId}?populate=image`, { method: 'PUT', body: JSON.stringify({ data: changes }) })).data;
    } else {
      const image = [await picture(body.pictureUrl, label)];
      saved = (await strapi('/api/products?populate=image', { method: 'POST', body: JSON.stringify({ data: { ...data, image, siteKey, productNumber: number } }) })).data;
    }
    await toStripe(toProduct(saved), existing ? toProduct(existing) : undefined);
    return { product: toProduct(saved), added: !existing };
  };

  app.post('/api/automation/products', async (req, res) => {
    if (!ready()) return res.status(503).json({ error: NOT_AVAILABLE });
    try {
      if (!(await allowed(req))) return res.status(401).json({ error: 'Not allowed.' });
      const body = req.body || {};
      const data = checked(body);
      const number = checkedNumber(body.number);
      if (number) return res.json(await oneAtATime(number, () => saveNumbered(number, data, body)));
      const siteKey = env('SITE_KEY');
      const query = new URLSearchParams({ 'filters[siteKey][$eq]': siteKey, 'filters[name][$eq]': data.name, populate: 'image', 'pagination[pageSize]': '100' });
      const same = (await strapi(`/api/products?${query}`)).data?.find((row) => row.price === data.price && (row.description ?? '') === data.description);
      if (same) {
        await toStripe(toProduct(same));
        return res.json({ product: toProduct(same) });
      }
      const image = [await picture(body.pictureUrl, `product-${Date.now()}`)];
      const created = (await strapi('/api/products?populate=image', { method: 'POST', body: JSON.stringify({ data: { ...data, image, siteKey } }) })).data;
      await toStripe(toProduct(created));
      res.json({ product: toProduct(created) });
    } catch (error) {
      if (error instanceof Invalid) return res.status(400).json({ error: error.message });
      if (error instanceof StripeSync) return res.status(502).json({ error: error.message });
      console.error('[products]', error instanceof Error ? error.message : error);
      res.status(500).json({ error: 'The products could not be saved or loaded. Try again.' });
    }
  });
}
