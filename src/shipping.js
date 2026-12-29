// Server side of the "Shipping label" website block (blocks/ShippingLabel.tsx), shared by every site that ships.
// Server-only. The browser never talks to the label automation: it calls these routes, which let through only the
// site's signed-in owner or editor, then add the automation's secret.
//
// Switch it on in a site's server (after app.use(express.json())):
//   registerShippingLabels(app, { requireEditor, renewSignIn });
// requireEditor is the site's sign-in check. renewSignIn(req) returns a fresh sign-in token, so a person who keeps using
// the page stays signed in.
//
// Settings from the server environment (runtime only): SHIPPING_WEBHOOK_URL, SHIPPING_WEBHOOK_SECRET.
//
// GET  /api/shipping/access  (signed-in editor)  ->  { token }
// POST /api/shipping/label   (signed-in editor)
//   without rate_id  ->  { ok, quote: true, shipment_id, rates } (prices only, nothing bought)
//   with rate_id     ->  { ok, message, reused, test, print, tracking_number, file_name, pdf }
// The browser never sends a price: the automation checks the picked rate against its own price list.

const env = (name) => process.env[name] || '';
const NOT_SET_UP = 'Shipping labels are not set up yet.';
const NO_ANSWER = 'No answer came back. Wait one minute, then try again. The same details will not buy a second label.';
const TEXT_FIELDS = ['name', 'street1', 'street2', 'city', 'state', 'zip', 'email', 'mailer', 'weight_oz', 'rate_id', 'shipment_id'];

export function registerShippingLabels(app, { requireEditor, renewSignIn }) {
  app.get('/api/shipping/access', requireEditor, (req, res) => {
    res.set('Cache-Control', 'no-store').json({ token: renewSignIn(req) });
  });

  app.post('/api/shipping/label', requireEditor, async (req, res) => {
    const url = env('SHIPPING_WEBHOOK_URL');
    const secret = env('SHIPPING_WEBHOOK_SECRET');
    if (!url || !secret) return res.status(503).json({ error: NOT_SET_UP });
    const input = {};
    for (const field of TEXT_FIELDS) {
      const value = req.body?.[field];
      input[field] = typeof value === 'string' ? value.trim() : '';
      if (input[field].length > 200) return res.status(400).json({ error: 'One of the entries is too long.' });
    }
    input.second_package = req.body?.second_package === true;
    input.print_again = req.body?.print_again === true;
    try {
      const answer = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Webhook-Secret': secret },
        body: JSON.stringify(input),
        signal: AbortSignal.timeout(90_000),
      });
      if (!answer.ok) throw new Error(`Label automation answered ${answer.status}`);
      const body = await answer.json();
      if (typeof body?.ok !== 'boolean' || typeof body?.message !== 'string') throw new Error('Label automation sent an unexpected answer');
      res.set('Cache-Control', 'no-store').json(body);
    } catch (error) {
      console.error('Shipping label error:', error instanceof Error ? error.message : error);
      res.status(502).json({ error: NO_ANSWER });
    }
  });
}
