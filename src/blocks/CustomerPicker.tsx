// The saved-customer picker on the Shipping label form: a button that opens a searchable list. Picking one hands the
// customer back so the form can fill itself in. Stock shadcn Button, Input, Dialog.
import { useState } from 'react';
import { Button, buttonVariants } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { addressLine, searchCustomers, type Customer, type CustomerBook } from './customerBook';

export function CustomerPicker({ book, onPick }: { book: CustomerBook; onPick: (customer: Customer) => void }) {
  const [open, setOpen] = useState(false);
  const [customers, setCustomers] = useState<Customer[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [words, setWords] = useState('');

  // Read each time it opens, so someone saved a moment ago is there.
  const change = (next: boolean) => {
    setOpen(next);
    if (!next) return;
    setWords('');
    setError(null);
    book.list().then(setCustomers).catch((e: Error) => setError(e.message));
  };
  const found = searchCustomers(customers ?? [], words);

  return (
    <div className="flex gap-2">
      <Button type="button" variant="outline" className="h-12 flex-1 text-base" onClick={() => change(true)}>Saved customers</Button>
      <Dialog open={open} onOpenChange={change}>
        <DialogContent className="site-colors top-4 max-h-[calc(100dvh-2rem)] translate-y-0 content-start overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Saved customers</DialogTitle>
          </DialogHeader>
          <Input aria-label="Search customers" placeholder="Search" autoComplete="off" className="h-12 text-base md:text-base" value={words} onChange={(e) => setWords(e.target.value)} />
          {error && <p role="alert" className="text-destructive">{error}</p>}
          {!error && !customers && <p className="text-muted-foreground">Loading…</p>}
          {customers && !found.length && <p className="text-muted-foreground">No customers.</p>}
          <div className="grid gap-2">
            {found.map((c) => (
              <Button key={c.id} type="button" variant="outline" className="h-auto min-h-14 w-full flex-col items-start gap-0 whitespace-normal px-4 py-2 text-left text-base"
                onClick={() => { onPick(c); setOpen(false); }}>
                <span className="font-bold">{c.name}</span>
                <span className="text-sm">{addressLine(c)}</span>
              </Button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
      <a href={book.listPage} className={buttonVariants({ variant: 'outline', className: 'h-12 text-base' })}>Customers</a>
    </div>
  );
}
