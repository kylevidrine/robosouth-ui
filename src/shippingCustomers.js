// Server side of the saved customer list used by the "Shipping label" and "Customer list" website blocks
// (blocks/ShippingLabel.tsx, blocks/CustomerList.tsx). Server-only. Customers are added by the label automation when a
// label is made; these routes read, edit and delete them through the same automation and the same secret as
// shipping.js. Only the site's signed-in owner or editor gets through.
//
// Switch it on beside registerShippingLabels:
//   registerShippingCustomers(app, { requireEditor });
//
// GET    /api/shipping/customers      ->  { ok, customers }
// PUT    /api/shipping/customers/:id  ->  { ok, message }
// DELETE /api/shipping/customers/:id  ->  { ok, message }

const env = (name) => process.env[name] || '';
const FIELDS = ['name', 'street1', 'street2', 'city', 'state', 'zip', 'email'];
const ID = /^rec[A-Za-z0-9]{14}$/;

async function automation(res, body, failed) {
  const url = env('SHIPPING_WEBHOOK_URL');
  const secret = env('SHIPPING_WEBHOOK_SECRET');
  if (!url || !secret) return res.status(503).json({ error: 'Shipping labels are not set up yet.' });
  try {
    const answer = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Webhook-Secret': secret },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30_000),
    });
    if (!answer.ok) throw new Error(`Label automation answered ${answer.status}`);
    const result = await answer.json();
    if (typeof result?.ok !== 'boolean') throw new Error('Label automation sent an unexpected answer');
    if (body.action === 'customers' && !Array.isArray(result.customers)) throw new Error('Label automation sent no customer list');
    res.set('Cache-Control', 'no-store').json(result);
  } catch (error) {
    console.error('Customer list error:', error instanceof Error ? error.message : error);
    res.status(502).json({ error: failed });
  }
}

export function registerShippingCustomers(app, { requireEditor }) {
  app.get('/api/shipping/customers', requireEditor, (_req, res) =>
    automation(res, { action: 'customers' }, 'The customers could not be loaded. Try again.'));

  app.put('/api/shipping/customers/:id', requireEditor, (req, res) => {
    if (!ID.test(req.params.id)) return res.status(404).json({ error: 'Customer not found.' });
    const input = { action: 'customer-save', id: req.params.id };
    for (const field of FIELDS) {
      const value = req.body?.[field];
      input[field] = typeof value === 'string' ? value.trim() : '';
      if (input[field].length > 200) return res.status(400).json({ error: 'One of the entries is too long.' });
    }
    return automation(res, input, 'The customer could not be saved. Try again.');
  });

  app.delete('/api/shipping/customers/:id', requireEditor, (req, res) => {
    if (!ID.test(req.params.id)) return res.status(404).json({ error: 'Customer not found.' });
    return automation(res, { action: 'customer-delete', id: req.params.id }, 'The customer could not be deleted. Try again.');
  });
}
