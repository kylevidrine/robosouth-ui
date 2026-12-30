// The orders screen (/edit?part=orders): the owner's orders, newest first, to look at only. A searchable list (25 per page
// by default, shared TablePager) with one card per order. Takes the site's call as a prop and never fetches on its own, so
// each site decides where its orders are kept. Stock shadcn Card, Button, Input, Badge and the shared TablePager.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { TablePager } from '../frame/TablePager';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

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
  phone: string;
  email: string;
  street: string;
  unit: string;
  city: string;
  state: string;
  zip: string;
  notes: string;
}

// The site's call to its own server. It throws with a readable message.
export interface OrdersAdapter {
  list: () => Promise<OrderItem[]>;
}

const money = (n: number) => `$${n.toFixed(2)}`;

export function OrdersPage({ orders, onBack, timeZone = 'America/Chicago' }: { orders: OrdersAdapter; onBack: () => void; timeZone?: string }) {
  const [items, setItems] = useState<OrderItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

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

  return (
    <div className="min-h-dvh bg-background text-foreground flex justify-center px-4 py-10">
      <div className="w-full max-w-5xl flex flex-col gap-4">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-2xl font-bold">Orders</h1>
          <Button variant="outline" size="sm" onClick={onBack}>Back to pages</Button>
        </div>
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
                      {o.status && <Badge variant="secondary">{o.status}</Badge>}
                      {o.waitingOn && <Badge variant="outline">Waiting on {o.waitingOn.toLowerCase()}</Badge>}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
        <TablePager page={current} pageSize={pageSize} total={filtered.length} onPageChange={setPage} onPageSizeChange={(s) => { setPageSize(s); setPage(1); }} />
      </div>
    </div>
  );
}
