// The orders screen (/edit?part=orders): the owner's orders, newest first. A site whose adapter gives `add` also gets an
// "Add order" form for orders taken by hand. A searchable list (25 per page
// by default, shared TablePager) with one card per order. Takes the site's call as a prop and never fetches on its own, so
// each site decides where its orders are kept. Stock shadcn Card, Button, Input, Label, Select, Badge and the
// shared TablePager.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { TablePager } from '../frame/TablePager';
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export interface OrderItem {
  id: string;
  // When the order was placed (ISO), or '' when none was written down; createdAt is when it was entered.
  date: string;
  createdAt: string;
  name: string;
  items: string;
  // Dollars, or null when not written down.
  amount: number | null;
  shipping: number | null;
  status: string;
  paid: boolean;
  waitingOn: string;
  // How an order taken by hand was paid; '' or missing when not written down.
  paidWith?: string;
  // 'Ship it' or 'Local pickup'; '' or missing when not written down.
  delivery?: string;
  phone: string;
  email: string;
  street: string;
  unit: string;
  city: string;
  state: string;
  zip: string;
  notes: string;
  // Whether this order can be deleted (only the site knows).
  canDelete?: boolean;
}

// The site's call to its own server. It throws with a readable message.
export interface OrdersAdapter {
  list: () => Promise<OrderItem[]>;
  // Saves an order taken by hand. Without it there is no "Add order" button.
  add?: (order: NewOrder) => Promise<void>;
  // The products the form picks from. Without it (or if it fails) items are typed.
  products?: () => Promise<OrderProduct[]>;
  // Deletes an order. Without it there is no "Delete" button.
  remove?: (id: string) => Promise<void>;
  // The shipping charge the form starts with for a shipped order, in dollars. Without it the form has no "Shipping" box.
  shippingDefault?: number;
}

export interface OrderProduct {
  name: string;
  price: number | null;
}

export interface NewOrder {
  name: string;
  phone: string;
  items: string;
  amount: string;
  paidWith: string;
  delivery: string;
  // The shipping charge, filled only when the order is shipped and the site has a Shipping box.
  shipping: string;
  // The address, filled only when the order is shipped.
  street: string;
  unit: string;
  city: string;
  state: string;
  zip: string;
}

const DELIVERY = ['Ship it', 'Local pickup'];
const ADDRESS = [['street', 'Street'], ['unit', 'Apartment or unit'], ['city', 'City'], ['state', 'State'], ['zip', 'ZIP code']] as const;
const PAID_WITH = ['Cash', 'Zelle', 'Venmo', 'Not paid yet'];
const EMPTY: NewOrder = { name: '', phone: '', items: '', amount: '', paidWith: '', delivery: '', shipping: '', street: '', unit: '', city: '', state: '', zip: '' };

interface Line { name: string; price: number | null; qty: string }
const count = (qty: string) => Math.max(1, Math.floor(Number(qty)) || 1);
// Written the same way website orders are: "1 Product name; 2 Other name", so sales can be counted by name.
const written = (lines: Line[]) => lines.map((l) => `${count(l.qty)} ${l.name}`).join('; ');
const total = (lines: Line[]) => {
  const sum = lines.reduce((n, l) => n + (l.price ?? 0) * count(l.qty), 0);
  return sum > 0 ? sum.toFixed(2) : '';
};

function AddOrder({ add, products, shippingDefault, onSaved, onCancel }: { add: (order: NewOrder) => Promise<void>; products?: () => Promise<OrderProduct[]>; shippingDefault?: number; onSaved: () => void; onCancel: () => void }) {
  const [order, setOrder] = useState<NewOrder>(() => ({ ...EMPTY, shipping: shippingDefault === undefined ? '' : String(shippingDefault) }));
  const hasShipping = shippingDefault !== undefined;
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [list, setList] = useState<OrderProduct[]>([]);
  const [lines, setLines] = useState<Line[]>([]);
  const [find, setFind] = useState('');
  // The amount follows the picked prices until the owner types their own.
  const [typedAmount, setTypedAmount] = useState(false);
  const set = (field: keyof NewOrder) => (value: string) => setOrder((o) => ({ ...o, [field]: value }));
  useEffect(() => { products?.().then(setList).catch((e) => setError(e instanceof Error && e.message ? e.message : 'The products could not be loaded.')); }, [products]);
  const change = (next: Line[]) => {
    setLines(next);
    setOrder((o) => ({ ...o, items: written(next), amount: typedAmount ? o.amount : total(next) }));
  };
  const pick = (name: string, price: number | null) => {
    const at = lines.findIndex((l) => l.name === name);
    change(at < 0 ? [...lines, { name, price, qty: '1' }] : lines.map((l, i) => (i === at ? { ...l, qty: String(count(l.qty) + 1) } : l)));
    setFind('');
  };
  const typed = find.trim().replace(/;/g, ',');
  const matches = typed ? list.filter((p) => p.name.toLowerCase().includes(find.trim().toLowerCase())).slice(0, 8) : [];
  const listed = list.some((p) => p.name.toLowerCase() === typed.toLowerCase());
  const ready = Boolean(order.name.trim() && order.items.trim() && order.amount.trim() && order.paidWith
    && (order.delivery === 'Local pickup' || (order.delivery === 'Ship it' && (!hasShipping || order.shipping.trim()) && ADDRESS.every(([f]) => f === 'unit' || order[f].trim()))));
  const save = () => {
    setBusy(true);
    setError(null);
    add(order.delivery === 'Ship it' ? order : { ...order, shipping: '' })
      .then(onSaved)
      .catch((e) => { setError(e instanceof Error && e.message ? e.message : 'The order could not be saved. Try again.'); setBusy(false); });
  };
  return (
    <div className="min-h-dvh bg-background text-foreground flex justify-center px-4 py-10">
      <form className="w-full max-w-md flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); if (ready && !busy) save(); }}>
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-2xl font-bold">Add order</h1>
          <Button type="button" variant="outline" size="sm" onClick={onCancel}>Cancel</Button>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="order-name">Name</Label>
          <Input id="order-name" value={order.name} onChange={(e) => set('name')(e.target.value)} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="order-phone">Phone</Label>
          <Input id="order-phone" type="tel" inputMode="tel" value={order.phone} onChange={(e) => set('phone')(e.target.value)} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="order-items">Items</Label>
          {lines.map((l, i) => (
            <div key={l.name} className="flex items-center gap-2">
              <span className="min-w-0 flex-1 break-words text-sm">{l.name}</span>
              <Input type="number" inputMode="numeric" min="1" step="1" className="w-16" aria-label={`Quantity of ${l.name}`} value={l.qty}
                onChange={(e) => change(lines.map((x, j) => (j === i ? { ...x, qty: e.target.value } : x)))} />
              <Button type="button" variant="outline" size="sm" onClick={() => change(lines.filter((_, j) => j !== i))}>Remove</Button>
            </div>
          ))}
          <Input id="order-items" placeholder="Search products" value={find} onChange={(e) => setFind(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') e.preventDefault(); }} />
          {matches.map((p) => (
            <Button key={p.name} type="button" variant="outline" className="h-auto justify-between gap-2 whitespace-normal py-2 text-left" onClick={() => pick(p.name, p.price)}>
              <span className="min-w-0 break-words">{p.name}</span>
              {p.price !== null && <span>{money(p.price)}</span>}
            </Button>
          ))}
          {typed && !listed && (
            <Button type="button" variant="secondary" className="h-auto whitespace-normal py-2" onClick={() => pick(typed, null)}>Add “{typed}”</Button>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="order-amount">Amount</Label>
          <Input id="order-amount" type="number" inputMode="decimal" min="0" step="0.01" value={order.amount} onChange={(e) => { setTypedAmount(e.target.value !== ''); set('amount')(e.target.value); }} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="order-paid-with">How they paid</Label>
          <Select value={order.paidWith} onValueChange={(v) => set('paidWith')(String(v ?? ''))}>
            <SelectTrigger id="order-paid-with" className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              {PAID_WITH.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="order-delivery">Delivery</Label>
          <Select value={order.delivery} onValueChange={(v) => set('delivery')(String(v ?? ''))}>
            <SelectTrigger id="order-delivery" className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              {DELIVERY.map((d) => <SelectItem key={d} value={d}>{d}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        {order.delivery === 'Ship it' && hasShipping && (
          <div className="flex flex-col gap-2">
            <Label htmlFor="order-shipping">Shipping</Label>
            <Input id="order-shipping" type="number" inputMode="decimal" min="0" step="0.01" value={order.shipping} onChange={(e) => set('shipping')(e.target.value)} />
          </div>
        )}
        {order.delivery === 'Ship it' && ADDRESS.map(([field, label]) => (
          <div key={field} className="flex flex-col gap-2">
            <Label htmlFor={`order-${field}`}>{label}</Label>
            <Input id={`order-${field}`} value={order[field]} maxLength={field === 'state' ? 2 : undefined} inputMode={field === 'zip' ? 'numeric' : undefined}
              onChange={(e) => set(field)(field === 'state' ? e.target.value.toUpperCase() : e.target.value)} />
          </div>
        ))}
        {error && <p className="text-destructive">{error}</p>}
        <Button type="submit" disabled={!ready || busy}>{busy ? 'Saving…' : 'Add order'}</Button>
      </form>
    </div>
  );
}

const money = (n: number) => `$${n.toFixed(2)}`;

export function OrdersPage({ orders, onBack, timeZone = 'America/Chicago' }: { orders: OrdersAdapter; onBack: () => void; timeZone?: string }) {
  const [items, setItems] = useState<OrderItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [adding, setAdding] = useState(false);

  const [deleting, setDeleting] = useState<OrderItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    orders.list()
      .then(setItems)
      .catch((e) => setError(e instanceof Error && e.message ? e.message : 'The orders could not be loaded. Try again.'));
  }, [orders]);
  useEffect(() => { load(); }, [load]);

  const sorted = useMemo(
    () => [...(items || [])].sort((a, b) => Date.parse(b.date || b.createdAt) - Date.parse(a.date || a.createdAt)),
    [items],
  );
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sorted.filter((o) => !q || [o.name, o.items, o.phone, o.email, o.street, o.city, o.zip, o.status, o.notes].join(' ').toLowerCase().includes(q));
  }, [sorted, search]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pageCount);
  const shown = filtered.slice((current - 1) * pageSize, current * pageSize);
  const when = (iso: string) => new Date(iso).toLocaleString('en-US', { timeZone, month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });

  const confirmDelete = () => {
    if (!deleting || !orders.remove) return;
    const { id } = deleting;
    setBusy(true);
    setDeleteError(null);
    orders.remove(id)
      .then(() => { setItems((list) => (list || []).filter((o) => o.id !== id)); setDeleting(null); })
      .catch((e) => setDeleteError(e instanceof Error && e.message ? e.message : 'The order could not be deleted. Try again.'))
      .finally(() => setBusy(false));
  };

  if (adding && orders.add) {
    return <AddOrder add={orders.add} products={orders.products} shippingDefault={orders.shippingDefault} onCancel={() => setAdding(false)} onSaved={() => { setAdding(false); setSearch(''); setPage(1); load(); }} />;
  }

  return (
    <div className="min-h-dvh bg-background text-foreground flex justify-center px-4 py-10">
      <div className="w-full max-w-5xl flex flex-col gap-4">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-2xl font-bold">Orders</h1>
          <Button variant="outline" size="sm" onClick={onBack}>Back to pages</Button>
        </div>
        {orders.add && <Button className="self-start" onClick={() => setAdding(true)}>Add order</Button>}
        <Input placeholder="Search orders" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        {error && (
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-destructive">{error}</p>
            <Button size="sm" onClick={load}>Try again</Button>
          </div>
        )}
        {!error && !items && <p className="text-muted-foreground">Loading…</p>}
        {items && items.length === 0 && <p className="text-muted-foreground">No orders yet.</p>}
        {items && items.length > 0 && filtered.length === 0 && <p className="text-muted-foreground">No orders match your search.</p>}
        <div className="flex flex-col gap-2">
          {shown.map((o) => {
            const street = [o.street, o.unit].filter(Boolean).join(', ');
            const town = [o.city, [o.state, o.zip].filter(Boolean).join(' ')].filter(Boolean).join(', ');
            return (
              <Card key={o.id} size="sm">
                <CardContent className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                  <div className="min-w-0 break-words">
                    <p className="font-medium">{o.name}</p>
                    {o.date && <p className="text-sm text-muted-foreground">{when(o.date)}</p>}
                    <p className="whitespace-pre-line">{o.items}</p>
                    {street && <p className="text-sm">{street}</p>}
                    {town && <p className="text-sm">{town}</p>}
                    {o.phone && <p className="text-sm"><a href={`tel:${o.phone}`} className="underline">{o.phone}</a></p>}
                    {o.email && <p className="text-sm">{o.email}</p>}
                    {o.notes && <p className="text-sm text-muted-foreground whitespace-pre-line">{o.notes}</p>}
                  </div>
                  <div className="flex flex-col gap-1 sm:shrink-0 sm:items-end">
                    {o.amount !== null && <p className="font-medium">{money(o.amount)}</p>}
                    {o.shipping !== null && <p className="text-sm text-muted-foreground">Shipping {money(o.shipping)}</p>}
                    <div className="flex flex-wrap gap-1 sm:justify-end">
                      <Badge variant={o.paid ? 'default' : 'destructive'}>{o.paid ? 'Paid' : 'Not paid'}</Badge>
                      {o.paidWith && o.paid && <Badge variant="outline">{o.paidWith}</Badge>}
                      {o.delivery && <Badge variant="outline">{o.delivery}</Badge>}
                      {(o.canDelete || o.notes.startsWith('Website order')) && <Badge variant="outline">{o.canDelete ? 'By hand' : 'Website'}</Badge>}
                      {o.status && <Badge variant="secondary">{o.status}</Badge>}
                      {o.waitingOn && <Badge variant="outline">Waiting on {o.waitingOn.toLowerCase()}</Badge>}
                    </div>
                    {orders.remove && o.canDelete && <Button variant="destructive" size="sm" className="self-start sm:self-end" onClick={() => { setDeleteError(null); setDeleting(o); }}>Delete</Button>}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
        <TablePager page={current} pageSize={pageSize} total={filtered.length} onPageChange={setPage} onPageSizeChange={(s) => { setPageSize(s); setPage(1); }} />
        <AlertDialog open={deleting !== null} onOpenChange={(open) => { if (!open && !busy) setDeleting(null); }}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this order?</AlertDialogTitle>
              <AlertDialogDescription>{deleting ? [deleting.name, deleting.items].filter(Boolean).join(': ') : ''}</AlertDialogDescription>
            </AlertDialogHeader>
            {deleteError && <p className="text-destructive">{deleteError}</p>}
            <AlertDialogFooter>
              <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
              <Button variant="destructive" disabled={busy} onClick={confirmDelete}>{busy ? 'Deleting…' : 'Delete'}</Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </div>
  );
}
