// "Customer list" block for the website editor: the saved customers of the Shipping label block, with search, the
// shared table footer, editing, and deleting behind a confirm box. Signed in owner or editor only (the site's server
// checks again); a visitor who is not signed in sees only the site's sign-in page. Stock shadcn in site colors.
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import type { ComponentConfig } from '@puckeditor/core';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TablePager } from '../frame/TablePager';
import { addressLine, searchCustomers, type Customer } from './customerBook';
import type { ShippingAdapter } from './ShippingLabel';

export interface CustomerListProps {
  title: string;
}

const big = 'h-12 text-base md:text-base';

const EDIT_FIELDS: { key: Exclude<keyof Customer, 'id'>; label: string; required?: boolean; type?: string; maxLength?: number }[] = [
  { key: 'name', label: 'Name', required: true },
  { key: 'street1', label: 'Street address', required: true },
  { key: 'street2', label: 'Apartment or unit (optional)' },
  { key: 'city', label: 'City', required: true },
  { key: 'state', label: 'State (2 letters)', required: true, maxLength: 2 },
  { key: 'zip', label: 'ZIP code', required: true, maxLength: 10 },
  { key: 'email', label: 'Email (optional)', type: 'email' },
];

export function CustomerListView({ title, adapter, isEditing }: CustomerListProps & { adapter: ShippingAdapter; isEditing: boolean }) {
  const book = adapter.customers;
  const [access, setAccess] = useState<'loading' | 'ok' | 'signed-out' | 'not-allowed' | 'error'>(isEditing ? 'ok' : 'loading');
  const [customers, setCustomers] = useState<Customer[] | null>(isEditing ? [] : null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [words, setWords] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [editing, setEditing] = useState<Customer | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const failed = useCallback((err: unknown, show: (message: string) => void) => {
    const status = (err as { status?: number }).status;
    if (status === 401) setAccess('signed-out');
    else if (status === 403) setAccess('not-allowed');
    else show(err instanceof Error ? err.message : String(err));
  }, []);
  const load = useCallback(() => {
    if (!book) return;
    setLoadError(null);
    book.list().then(setCustomers).catch((e) => failed(e, setLoadError));
  }, [book, failed]);
  const check = useCallback(() => {
    if (isEditing) return;
    setAccess('loading');
    adapter.access().then((a) => { setAccess(a); if (a === 'ok') load(); }).catch(() => setAccess('error'));
  }, [adapter, isEditing, load]);
  useEffect(() => { check(); }, [check]);

  const change = async (work: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await work();
      setEditing(null);
      load();
    } catch (err) {
      failed(err, setError);
    } finally {
      setBusy(false);
    }
  };
  const save = (e: FormEvent) => {
    e.preventDefault();
    if (editing && book) change(() => book.save(editing));
  };

  if (access === 'signed-out') {
    return createPortal(<div className="fixed inset-0 z-[100]"><adapter.SignIn onSignedIn={check} /></div>, document.body);
  }

  const found = searchCustomers(customers ?? [], words);
  const current = Math.min(page, Math.max(1, Math.ceil(found.length / pageSize)));
  const shown = found.slice((current - 1) * pageSize, current * pageSize);

  return (
    <div className="site-colors mx-auto w-full max-w-2xl">
      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-3">
          <CardTitle className="site-heading text-2xl uppercase">{title}</CardTitle>
          {book && <a href={book.labelPage} className={buttonVariants({ variant: 'outline', className: 'h-12 text-base' })}>Back to labels</a>}
        </CardHeader>
        <CardContent>
          {access === 'loading' && <p className="text-muted-foreground">Loading…</p>}
          {access === 'error' && (
            <div className="space-y-4">
              <p className="text-destructive">Could not check your sign-in.</p>
              <Button type="button" className="h-12 w-full text-base" onClick={check}>Try again</Button>
            </div>
          )}
          {access === 'not-allowed' && (
            <div className="space-y-4">
              <p>This account cannot see customers.</p>
              <Button type="button" variant="outline" className="h-12 w-full text-base" onClick={() => { adapter.signOut(); check(); }}>Sign out</Button>
            </div>
          )}
          {access === 'ok' && (
            <div className="space-y-4">
              <Input aria-label="Search customers" placeholder="Search" autoComplete="off" className={big} value={words} onChange={(e) => { setWords(e.target.value); setPage(1); }} />
              <div className="rounded-md border">
                {loadError && (
                  <div className="space-y-3 p-4">
                    <p role="alert" className="text-destructive">{loadError}</p>
                    <Button type="button" variant="outline" onClick={load}>Try again</Button>
                  </div>
                )}
                {!loadError && !customers && <p className="p-4 text-muted-foreground">Loading…</p>}
                {!loadError && customers && !found.length && <p className="p-4 text-muted-foreground">No customers.</p>}
                {!loadError && shown.map((c) => (
                  <div key={c.id} className="flex items-center gap-3 border-b p-3 last:border-b-0">
                    <div className="min-w-0 flex-1 break-words">
                      <p className="font-bold">{c.name}</p>
                      <p className="text-sm">{addressLine(c)}</p>
                      {c.email && <p className="break-all text-sm text-muted-foreground">{c.email}</p>}
                    </div>
                    <Button type="button" variant="outline" className="h-11" onClick={() => { setError(null); setEditing(c); }}>Edit</Button>
                  </div>
                ))}
              </div>
              <TablePager page={current} pageSize={pageSize} total={found.length} onPageChange={setPage} onPageSizeChange={setPageSize} />
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!editing} onOpenChange={(open) => { if (!open && !busy) setEditing(null); }}>
        <DialogContent className="site-colors max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit customer</DialogTitle>
          </DialogHeader>
          {editing && (
            <form className="space-y-4" onSubmit={save}>
              {EDIT_FIELDS.map(({ key, label, ...input }) => (
                <div key={key} className="space-y-2">
                  <Label htmlFor={`customer-${key}`}>{label}</Label>
                  <Input id={`customer-${key}`} autoComplete="off" className={big} {...input} value={editing[key]} onChange={(e) => setEditing({ ...editing, [key]: e.target.value })} />
                </div>
              ))}
              {error && <p role="alert" className="text-destructive">{error}</p>}
              <Button type="submit" className="h-12 w-full text-base" disabled={busy}>{busy ? 'Working…' : 'Save'}</Button>
              <Button type="button" variant="destructive" className="h-12 w-full text-base" disabled={busy} onClick={() => setConfirming(true)}>Delete</Button>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent className="site-colors">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {editing?.name}?</AlertDialogTitle>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => { setConfirming(false); if (editing && book) change(() => book.remove(editing.id)); }}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export function createCustomerListBlock(adapter: ShippingAdapter): ComponentConfig<CustomerListProps> {
  return {
    label: 'Customer list V1',
    fields: { title: { type: 'text', label: 'Title' } },
    defaultProps: { title: 'Customers' },
    render: ({ title, puck }) => <CustomerListView title={title} adapter={adapter} isEditing={puck.isEditing} />,
  };
}
