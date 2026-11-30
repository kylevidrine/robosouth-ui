// The "Flyers" list on the website editor's page list: every flyer for the site, active and expired, newest event date first.
// Each row shows the picture, name, event date and an Active or Expired badge, with a Delete button that asks first.
// A "Delete all expired" button asks first and says how many flyers will be removed.
// Phone and desktop: shown in a dialog that scrolls; rows stack the picture, text and button side by side on both widths.
// The search box sits above the list box and the shared TablePager is the footer (25 per page by default).
// Stock shadcn Dialog, Input, Button, Badge, AlertDialog, Select and Pagination (the last three through TablePager).
// Takes the site's functions as props; never fetches on its own.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { TablePager } from '../frame/TablePager';

// One flyer as the site's server reports it. eventDate is "YYYY-MM-DD"; expired is true when the flyer is hidden from the
// site or its event date has passed. pictureUrl is the small picture's full web address, or null when the flyer has none.
export type FlyerSummary = { id: string; title: string; eventDate: string; expired: boolean; pictureUrl: string | null };

interface FlyerListProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // Loads every flyer for the site, newest event date first; throws with a readable message when it fails.
  onListFlyers: () => Promise<FlyerSummary[]>;
  // Removes one flyer and its picture; throws with a readable message when it fails.
  onDeleteFlyer: (id: string) => Promise<void>;
  // Removes the given expired flyers and their pictures; resolves with how many were removed.
  onDeleteExpiredFlyers: (ids: string[]) => Promise<number>;
}

const formatDate = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
};

export function FlyerList({ open, onOpenChange, onListFlyers, onDeleteFlyer, onDeleteExpiredFlyers }: FlyerListProps) {
  const [flyers, setFlyers] = useState<FlyerSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [toDelete, setToDelete] = useState<FlyerSummary | null>(null);
  const [confirmExpired, setConfirmExpired] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setError(null);
    onListFlyers().then(setFlyers).catch((e) => setError(e instanceof Error ? e.message : 'The flyers could not be loaded. Try again.'));
  }, [onListFlyers]);

  useEffect(() => {
    if (!open) return;
    setFlyers(null);
    load();
  }, [open, load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (flyers || []).filter((f) => !q || f.title.toLowerCase().includes(q));
  }, [flyers, search]);
  const shown = filtered.slice((page - 1) * pageSize, page * pageSize);
  const expired = useMemo(() => (flyers || []).filter((f) => f.expired), [flyers]);

  const removeOne = async () => {
    if (!toDelete) return;
    setBusy(true);
    try {
      await onDeleteFlyer(toDelete.id);
      toast.success(`Deleted ${toDelete.title}`);
      setToDelete(null);
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not delete this flyer. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const removeExpired = async () => {
    setBusy(true);
    try {
      const count = await onDeleteExpiredFlyers(expired.map((f) => f.id));
      toast.success(`Deleted ${count} expired ${count === 1 ? 'flyer' : 'flyers'}`);
      setConfirmExpired(false);
      setPage(1);
      load();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not delete the expired flyers. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-3xl max-h-[90dvh] overflow-y-auto [&>*]:min-w-0">
          <DialogHeader>
            <DialogTitle>Flyers</DialogTitle>
            <DialogDescription>Every flyer for your site. Expired flyers are no longer shown to visitors.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full max-w-sm">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-muted-foreground" />
              <Input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search flyers" aria-label="Search flyers" className="pl-8" />
            </div>
            <Button variant="destructive" size="sm" disabled={expired.length === 0 || busy} onClick={() => setConfirmExpired(true)}>
              Delete all expired{expired.length > 0 ? ` (${expired.length})` : ''}
            </Button>
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          {!error && !flyers && <p className="text-sm text-muted-foreground">Loading…</p>}
          {flyers && filtered.length === 0 && (
            <p className="text-sm text-muted-foreground">{search ? 'Nothing matches your search.' : 'No flyers yet.'}</p>
          )}
          {shown.length > 0 && (
            <div className="rounded-lg border divide-y">
              {shown.map((f) => (
                <div key={f.id} className="flex items-center gap-3 p-3">
                  {f.pictureUrl
                    ? <img src={f.pictureUrl} alt={f.title} loading="lazy" className="size-16 shrink-0 rounded-md object-cover" />
                    : <div className="size-16 shrink-0 rounded-md bg-muted" />}
                  <div className="min-w-0 flex-1">
                    <p className="font-medium truncate">{f.title}</p>
                    <p className="text-xs text-muted-foreground">{formatDate(f.eventDate)}</p>
                    <Badge variant={f.expired ? 'secondary' : 'default'} className="mt-1">{f.expired ? 'Expired' : 'Active'}</Badge>
                  </div>
                  <Button variant="destructive" size="sm" className="shrink-0" onClick={() => setToDelete(f)}>Delete</Button>
                </div>
              ))}
            </div>
          )}
          {filtered.length > 0 && (
            <TablePager page={page} pageSize={pageSize} total={filtered.length} onPageChange={setPage}
              onPageSizeChange={(size) => { setPageSize(size); setPage(1); }} />
          )}
        </DialogContent>
      </Dialog>

      <AlertDialog open={toDelete !== null} onOpenChange={(o) => { if (!o && !busy) setToDelete(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {toDelete?.title}?</AlertDialogTitle>
            <AlertDialogDescription>The flyer and its picture will be removed. This can't be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" disabled={busy} onClick={removeOne}>{busy ? 'Deleting…' : 'Delete'}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={confirmExpired} onOpenChange={(o) => { if (!o && !busy) setConfirmExpired(false); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete all expired flyers?</AlertDialogTitle>
            <AlertDialogDescription>
              {expired.length} expired {expired.length === 1 ? 'flyer' : 'flyers'} and their pictures will be removed. This can't be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" disabled={busy} onClick={removeExpired}>
              {busy ? 'Deleting…' : `Delete ${expired.length}`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
