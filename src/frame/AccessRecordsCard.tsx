// Shared admin list of free-access records (the client portal's access service), including accounts that have since been
// deleted. Opt-in through AdminConsole's accessRecords prop. Search box, table (Email, Signed up, Expires, Clear), the
// shared pager (25 per page); one layout for phone and desktop. Clear removes the access record only, never the account
// or any billing. It asks first, and a special account (accounts.js) gets SpecialDeleteDialog.
// The app supplies authFetch and these admin-only server routes: GET /api/admin/access-records?search&page&perPage
// -> {items: [{user_id, first_login_at, access_expires_at}], totalItems}, and DELETE {email, confirmEmail}.
// Stock shadcn components of each app: Table, Input, Badge, Button, Card, AlertDialog, Spinner, sonner toast.
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { TablePager } from './TablePager';
import { SpecialDeleteDialog } from './SpecialDeleteDialog';
import { isSpecialAccount } from '../accounts';

interface AccessRecordRow {
  user_id: string;
  first_login_at: string | null;
  access_expires_at: string | null;
}

interface AccessRecordsCardProps {
  authFetch: (input: string, init?: RequestInit) => Promise<Response>;
  // Change this number to load the list again (for example after an account is deleted).
  refreshKey?: number;
  // Called after a record was cleared.
  onCleared?: () => void;
}

const URL_BASE = '/api/admin/access-records';
const when = (d: string | null) => (d ? new Date(d).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' }) : '-');

export function AccessRecordsCard({ authFetch, refreshKey = 0, onCleared }: AccessRecordsCardProps) {
  const [data, setData] = useState<{ items: AccessRecordRow[]; totalItems: number } | null>(null);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [reload, setReload] = useState(0);
  const [toClear, setToClear] = useState<string | null>(null);
  const [clearing, setClearing] = useState(false);
  const [clearError, setClearError] = useState('');

  useEffect(() => {
    let stale = false;
    const query = new URLSearchParams({ search: search.trim(), page: String(page), perPage: String(pageSize) });
    authFetch(`${URL_BASE}?${query}`)
      .then(async (r) => {
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d.error || `Free access records (${r.status})`);
        if (stale) return;
        setError('');
        // The last record of a page was cleared.
        if (!d.items.length && page > 1) setPage(page - 1);
        else setData(d);
      })
      .catch((err) => { if (!stale) setError(err.message); });
    return () => { stale = true; };
  }, [authFetch, search, page, pageSize, reload, refreshKey]);

  const confirmClear = async (confirmEmail?: string) => {
    if (!toClear) return;
    setClearing(true);
    setClearError('');
    try {
      const r = await authFetch(URL_BASE, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: toClear, confirmEmail }) });
      if (!r.ok) {
        const d = await r.json().catch(() => ({}));
        throw new Error(d.error || `Clear (${r.status})`);
      }
      setToClear(null);
      setReload((n) => n + 1);
      onCleared?.();
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setClearError(message);
      toast.error(message);
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="px-4 pb-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">Free access records {data && <Badge variant="secondary">{data.totalItems}</Badge>}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Input
            placeholder="Email"
            aria-label="Email"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
          {error && <p className="text-sm text-destructive">{error}</p>}
          {!data ? (
            !error && <div className="flex h-24 items-center justify-center"><Spinner className="size-8" /></div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Email</TableHead>
                    <TableHead>Signed up</TableHead>
                    <TableHead>Expires</TableHead>
                    <TableHead className="w-12"><span className="sr-only">Clear</span></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.items.map((r) => (
                    <TableRow key={r.user_id}>
                      <TableCell className="whitespace-normal break-all">{r.user_id}</TableCell>
                      <TableCell className="whitespace-normal">{when(r.first_login_at)}</TableCell>
                      <TableCell className="whitespace-normal">{when(r.access_expires_at)}</TableCell>
                      <TableCell>
                        <Button variant="destructive" size="sm" onClick={() => { setClearError(''); setToClear(r.user_id); }}>Clear</Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <TablePager page={page} pageSize={pageSize} total={data.totalItems} onPageChange={setPage} onPageSizeChange={setPageSize} compactOnPhone />
            </>
          )}
        </CardContent>
      </Card>
      <AlertDialog open={!!toClear && !isSpecialAccount(toClear)} onOpenChange={(o) => { if (!o && !clearing) setToClear(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Clear</AlertDialogTitle>
            <AlertDialogDescription className="break-all">{toClear}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={clearing}>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" disabled={clearing} onClick={(e) => { e.preventDefault(); void confirmClear(); }}>Clear</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <SpecialDeleteDialog
        email={toClear && isSpecialAccount(toClear) ? toClear : null}
        busy={clearing}
        error={clearError}
        confirmLabel="Clear"
        busyLabel="Clear"
        onCancel={() => setToClear(null)}
        onConfirm={(typed) => void confirmClear(typed)}
      />
    </div>
  );
}
