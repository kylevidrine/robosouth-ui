// The owner's reports screen (/edit?part=reports), times in Central time. Each report is its own component under the
// "Reports" title; today there is one, "To order", which prints as a check-off list (every line, whatever is on screen).
// Same on phone and desktop: one column. The site's adapter supplies the calls; server side in reports.js. Its own entry
// ('@robosouth/ui/reports') so sites without it do not need its components. Stock shadcn AlertDialog, Button, Checkbox,
// Input, Table and the shared TablePager.
import { useCallback, useEffect, useState } from 'react';
import { TablePager } from '../frame/TablePager';
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export type ToOrderReport = { rows: { item: string; qty: number }[]; total: number; from: string | null; to: string; orderIds: string[] };
// The site's calls to its own server. They throw with a readable message.
export interface ReportsAdapter {
  toOrder: () => Promise<ToOrderReport>;
  markOrdered: (orderIds: string[]) => Promise<void>;
}

export function ReportsPage({ reports, onBack }: { reports: ReportsAdapter; onBack: () => void }) {
  // The editor screens are dark. For paper, the theme's light colors are used while printing (the Print button or the browser's own print).
  useEffect(() => {
    const root = document.documentElement;
    let wasDark = false;
    const before = () => { if (root.classList.contains('dark')) { wasDark = true; root.classList.remove('dark'); } };
    const after = () => { if (wasDark) { root.classList.add('dark'); wasDark = false; } };
    window.addEventListener('beforeprint', before);
    window.addEventListener('afterprint', after);
    return () => { window.removeEventListener('beforeprint', before); window.removeEventListener('afterprint', after); };
  }, []);
  return (
    <div className="min-h-dvh bg-background text-foreground flex justify-center px-4 py-10 print:min-h-0 print:p-0">
      <div className="w-full max-w-2xl flex flex-col gap-6">
        <div className="flex items-center justify-between gap-4 print:hidden">
          <h1 className="text-2xl font-bold">Reports</h1>
          <Button variant="outline" size="sm" onClick={onBack}>Back to pages</Button>
        </div>
        <ToOrder reports={reports} />
      </div>
    </div>
  );
}

const when = (iso: string) => new Date(iso).toLocaleString('en-US', { timeZone: 'America/Chicago', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
const message = (e: unknown, fallback: string) => (e instanceof Error && e.message ? e.message : fallback);

// Search and the pager are for the screen; printing always prints every line.
function ToOrder({ reports }: { reports: ReportsAdapter }) {
  const [report, setReport] = useState<ToOrderReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [markError, setMarkError] = useState<string | null>(null);

  const load = useCallback(() => {
    setError(null);
    setReport(null);
    reports.toOrder().then(setReport).catch((e) => setError(message(e, 'The report could not be loaded. Try again.')));
  }, [reports]);
  useEffect(() => { load(); }, [load]);

  const mark = () => {
    if (!report) return;
    setBusy(true);
    setMarkError(null);
    reports.markOrdered(report.orderIds)
      .then(() => { setConfirming(false); setSearch(''); setPage(1); load(); })
      .catch((e) => setMarkError(message(e, 'Could not mark as ordered. Try again.')))
      .finally(() => setBusy(false));
  };

  const q = search.trim().toLowerCase();
  const filtered = (report?.rows ?? []).filter((r) => r.item.toLowerCase().includes(q));
  const current = Math.min(page, Math.max(1, Math.ceil(filtered.length / pageSize)));
  const onScreen = new Set(filtered.slice((current - 1) * pageSize, current * pageSize));

  return (
    <section className="flex flex-col gap-4 print:gap-2">
      <div>
        <h2 className="text-lg font-semibold">To order</h2>
        {report?.from && <p className="text-sm text-muted-foreground">{when(report.from)} – {when(report.to)}</p>}
      </div>
      {error && (
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-destructive">{error}</p>
          <Button size="sm" onClick={load}>Try again</Button>
        </div>
      )}
      {!error && !report && <p className="text-muted-foreground">Loading…</p>}
      {report && report.rows.length === 0 && <p className="text-muted-foreground">Nothing to order.</p>}
      {report && report.rows.length > 0 && (
        <>
          <div className="flex flex-wrap gap-2 print:hidden">
            <Button onClick={() => window.print()}>Print</Button>
            <Button variant="outline" onClick={() => { setMarkError(null); setConfirming(true); }}>Mark as ordered</Button>
          </div>
          <Input className="print:hidden" placeholder="Search items" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          <Table className="print:text-xs">
            <TableHeader>
              <TableRow>
                <TableHead className="hidden w-8 print:table-cell print:h-6" />
                <TableHead className="w-16 print:h-6">Qty</TableHead>
                <TableHead className="print:h-6">Item</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {report.rows.map((r) => (
                <TableRow key={r.item} className={onScreen.has(r) ? 'break-inside-avoid print:transition-none' : 'hidden break-inside-avoid print:table-row print:transition-none'}>
                  <TableCell className="hidden print:table-cell print:py-0"><Checkbox className="align-middle print:size-3 print:rounded-none print:border-foreground print:transition-none" aria-label={r.item} /></TableCell>
                  <TableCell className="align-top print:py-0">{r.qty}</TableCell>
                  <TableCell className="whitespace-normal break-words print:py-0">{r.item}</TableCell>
                </TableRow>
              ))}
            </TableBody>
            {/* A table footer repeats on every printed page; kept as a plain row group so the total prints once, at the end. */}
            <TableFooter className="print:table-row-group">
              <TableRow>
                <TableCell className="hidden print:table-cell print:py-1" />
                <TableCell className="print:py-1">{report.total}</TableCell>
                <TableCell className="print:py-1">Total</TableCell>
              </TableRow>
            </TableFooter>
          </Table>
          <div className="print:hidden">
            <TablePager page={current} pageSize={pageSize} total={filtered.length} onPageChange={setPage} onPageSizeChange={(s) => { setPageSize(s); setPage(1); }} />
          </div>
        </>
      )}
      <AlertDialog open={confirming} onOpenChange={(open) => { if (!open && !busy) setConfirming(false); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Mark as ordered?</AlertDialogTitle>
          </AlertDialogHeader>
          {markError && <p className="text-destructive">{markError}</p>}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <Button disabled={busy} onClick={mark}>{busy ? 'Saving…' : 'Mark as ordered'}</Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
