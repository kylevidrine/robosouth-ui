// The owner's log screen (/edit?part=logs): what visitors did on the site, newest first, Central time, searchable, 25 per
// page by default. Same on phone and desktop: one column, three table columns that wrap. The site's adapter supplies the
// call; server side in activityLog.js. Its own entry ('@robosouth/ui/logs') so sites without it do not need its
// components. Stock shadcn Button, Input, Table and the shared TablePager.
import { useCallback, useEffect, useState } from 'react';
import { TablePager } from '../frame/TablePager';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { EVENT_NAMES } from '../activityEvents';

export type ActivityLine = { id: string; created: string; visitorId: string; event: string; page: string; product: string; detail: string; source: string; device: string; orderId: string; amount: number };

// The site's call to its own server. It throws with a readable message.
export interface LogsAdapter {
  list: (query: { search: string; page: number; perPage: number }) => Promise<{ rows: ActivityLine[]; total: number }>;
}

const when = (iso: string) => new Date(iso).toLocaleString('en-US', { timeZone: 'America/Chicago', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit' });
const pageName = (path: string) => (path === '/' ? 'Home page' : path);
const about = (l: ActivityLine) => [
  l.product,
  l.detail,
  l.event === 'page_view' || l.event === 'visit' ? pageName(l.page) : '',
  l.source && `From ${l.source}`,
  l.event === 'visit' ? l.device : '',
  l.amount ? `$${l.amount.toFixed(2)}` : '',
  l.orderId && `Order ${l.orderId}`,
].filter(Boolean).join(' · ');

export function LogsPage({ logs, onBack }: { logs: LogsAdapter; onBack: () => void }) {
  const [lines, setLines] = useState<{ rows: ActivityLine[]; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [tries, setTries] = useState(0);
  const retry = useCallback(() => setTries((n) => n + 1), []);

  useEffect(() => {
    let live = true;
    setError(null);
    // Waits for a pause in typing before searching.
    const timer = window.setTimeout(() => {
      logs.list({ search, page, perPage: pageSize })
        .then((r) => { if (live) setLines(r); })
        .catch((e) => { if (live) setError(e instanceof Error && e.message ? e.message : 'The logs could not be loaded. Try again.'); });
    }, search ? 300 : 0);
    return () => { live = false; window.clearTimeout(timer); };
  }, [logs, search, page, pageSize, tries]);

  return (
    <div className="min-h-dvh bg-background text-foreground flex justify-center px-4 py-10">
      <div className="w-full max-w-3xl flex flex-col gap-4">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-2xl font-bold">Logs</h1>
          <Button variant="outline" size="sm" onClick={onBack}>Back to pages</Button>
        </div>
        <div className="flex items-center gap-2">
          <Input placeholder="Search logs" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          <Button variant="outline" onClick={retry}>Refresh</Button>
        </div>
        {error && (
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-destructive">{error}</p>
            <Button size="sm" onClick={retry}>Try again</Button>
          </div>
        )}
        {!error && !lines && <p className="text-muted-foreground">Loading…</p>}
        {lines && lines.rows.length === 0 && <p className="text-muted-foreground">{search ? 'No logs match your search.' : 'No logs yet.'}</p>}
        {lines && lines.rows.length > 0 && (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Time</TableHead>
                  <TableHead>Visitor</TableHead>
                  <TableHead>Event</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {lines.rows.map((l) => (
                  <TableRow key={l.id}>
                    <TableCell className="w-24 whitespace-normal align-top sm:w-44">{when(l.created)}</TableCell>
                    <TableCell className="w-20 align-top font-mono">{l.visitorId.slice(0, 6) || '—'}</TableCell>
                    <TableCell className="whitespace-normal break-words align-top [overflow-wrap:anywhere]">
                      <p className="font-medium">{EVENT_NAMES[l.event] ?? l.event}</p>
                      <p className="text-muted-foreground">{about(l)}</p>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <TablePager page={page} pageSize={pageSize} total={lines.total} onPageChange={setPage} onPageSizeChange={(s) => { setPageSize(s); setPage(1); }} />
          </>
        )}
      </div>
    </div>
  );
}
