// The Payments page every app shares: a company chooses Stripe or Square (and test or live), connects its own account,
// switches between test and live (each keeps its own connection), can disconnect and reconnect, and sees its recent payments. A beta business is put straight on Stripe test mode by the
// service and never sees the choice. Phone: one column, full-width buttons. Desktop: a
// centered column. Stock shadcn Card, Badge, Button, Select, Switch, Label, Input, AlertDialog and the shared TablePager. Needs
// @stripe/connect-js and @stripe/react-connect-js in the app (see StripeConnectSection). The app gives it functions
// that call its own server; this piece never fetches, never stores anything and never names an app.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { TablePager } from '../frame/TablePager';
import { StripeConnectSection } from './StripeConnectSection';
import { StripeConnectToggle } from './StripeConnectToggle';

export type PaymentProvider = 'stripe' | 'square';
export type PaymentMode = 'test' | 'live';
type Availability = Record<PaymentProvider, Record<PaymentMode, boolean>>;

export type PaymentsStatus = {
  chosen: boolean;
  available: Availability;
  provider?: PaymentProvider | null;
  mode?: PaymentMode;
  paused?: boolean;
  stripe?: { hasAccount: boolean; detailsSubmitted: boolean; chargesEnabled: boolean; sharedTestAccount?: boolean };
  square?: { connected: boolean };
  // A beta business: already on Stripe test mode, nothing to choose or change.
  sharedTest?: boolean;
};

export type PaymentsSummary = {
  provider: PaymentProvider | null;
  mode: PaymentMode;
  businessName: string | null;
  country?: string | null;
  email?: string | null;
  locationName?: string | null;
  locationAddress?: string | null;
  recentPayments: { id: string; status: string; amount: number | null; currency: string; createdAt: string }[];
};

// What the app supplies. Each function calls the app's own server, which checks who is signed in and which company
// they manage. A failed call should throw an Error whose message is plain language.
export type PaymentsApi = {
  getStatus: () => Promise<PaymentsStatus>;
  chooseProvider: (provider: PaymentProvider, mode: PaymentMode) => Promise<void>;
  getStripeConfig: () => Promise<{ publishableKey: string }>;
  getStripeClientSecret: () => Promise<string>;
  setPaused: (paused: boolean) => Promise<void>;
  startSquare: () => Promise<{ url: string }>;
  disconnectSquare: () => Promise<void>;
  getSummary: () => Promise<PaymentsSummary>;
  // Switches the company between test and live. The app's server must check who is asking. Without it there is no switch.
  setMode?: (mode: PaymentMode) => Promise<void>;
};

const NAMES: Record<PaymentProvider, string> = { stripe: 'Stripe', square: 'Square' };
const MODE_LABEL: Record<PaymentMode, string> = { test: 'Test mode (no real money)', live: 'Live (real money)' };
const message = (e: unknown, fallback: string) => (e instanceof Error ? e.message : fallback);

function ChooseService({ status, busy, onChoose }: { status: PaymentsStatus; busy: boolean; onChoose: (p: PaymentProvider, m: PaymentMode) => void }) {
  const providers = (['stripe', 'square'] as PaymentProvider[]).filter((p) => status.available[p].test || status.available[p].live);
  const [provider, setProvider] = useState<PaymentProvider | ''>('');
  const [mode, setMode] = useState<PaymentMode | ''>('');
  const modes = provider ? (['test', 'live'] as PaymentMode[]).filter((m) => status.available[provider][m]) : [];

  if (!providers.length) return <p className="text-sm text-muted-foreground">Online payments are not available yet. Please check back soon.</p>;
  return (
    <div className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="payments-service">How do you want to take card payments?</Label>
        <Select onValueChange={(v) => { setProvider(v as PaymentProvider); setMode(''); }}>
          <SelectTrigger id="payments-service" className="w-full sm:w-72"><SelectValue placeholder="Choose a payment service">{provider ? NAMES[provider] : undefined}</SelectValue></SelectTrigger>
          <SelectContent>{providers.map((p) => <SelectItem key={p} value={p}>{NAMES[p]}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="payments-mode">Do you want to try it first?</Label>
        <Select key={provider || 'none'} onValueChange={(v) => setMode(v as PaymentMode)} disabled={!provider}>
          <SelectTrigger id="payments-mode" className="w-full sm:w-72"><SelectValue placeholder="Choose test or live">{mode ? MODE_LABEL[mode] : undefined}</SelectValue></SelectTrigger>
          <SelectContent>{modes.map((m) => <SelectItem key={m} value={m}>{MODE_LABEL[m]}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <Button type="button" className="w-full sm:w-auto" disabled={!provider || !mode || busy} onClick={() => provider && mode && onChoose(provider, mode)}>Continue</Button>
    </div>
  );
}

export function RecentPayments({ summary }: { summary: PaymentsSummary }) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    return summary.recentPayments.filter((p) => !term || [new Date(p.createdAt).toLocaleDateString(), p.status, p.amount !== null ? p.amount.toFixed(2) : ''].some((v) => v.toLowerCase().includes(term)));
  }, [summary, search]);
  const shown = rows.slice((page - 1) * pageSize, page * pageSize);

  return (
    <div>
      <p className="mb-2 text-sm font-medium">Recent payments</p>
      {summary.recentPayments.length === 0 ? (
        <p className="text-sm text-muted-foreground">No payments yet.</p>
      ) : (
        <>
          <Input className="mb-3" placeholder="Search payments" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
          {rows.length === 0 && <p className="text-sm text-muted-foreground">No payments match your search.</p>}
          <ul className="divide-y text-sm">
            {shown.map((p) => (
              <li key={p.id} className="flex justify-between gap-3 py-2">
                <span>{new Date(p.createdAt).toLocaleDateString()} · {p.status.toLowerCase()}</span>
                <span className="font-medium">{p.amount !== null ? `$${p.amount.toFixed(2)} ${p.currency}` : '—'}</span>
              </li>
            ))}
          </ul>
          <TablePager page={page} pageSize={pageSize} total={rows.length} onPageChange={setPage} onPageSizeChange={setPageSize} />
        </>
      )}
    </div>
  );
}

export function PaymentsPage({ api, title = 'Payments', description = 'Take card payments from your customers into your own account.', stripeDescription = 'Connect your Stripe account, then check your balance, payouts and bank account.', squareResult, onBack }: {
  api: PaymentsApi;
  onBack?: () => void;
  title?: string;
  description?: string;
  // The subtitle once Stripe is the chosen service (same wording as The Bar App).
  stripeDescription?: string;
  // Set by the app from the address Square sends the person back to ("connected" or "error"); shown once.
  squareResult?: 'connected' | 'error' | null;
}) {
  const [status, setStatus] = useState<PaymentsStatus | null>(null);
  const [summary, setSummary] = useState<PaymentsSummary | null>(null);
  const [publishableKey, setPublishableKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [changing, setChanging] = useState(false);
  const [confirmSquare, setConfirmSquare] = useState(false);
  const [confirmLive, setConfirmLive] = useState(false);

  const refresh = useCallback(async () => {
    try { setStatus(await api.getStatus()); setError(null); } catch (e) { setError(message(e, 'Could not load your payment settings.')); }
  }, [api]);

  useEffect(() => {
    api.getStatus().then((s) => { setStatus(s); setError(null); }).catch((e) => setError(message(e, 'Could not load your payment settings.')));
  }, [api]);
  useEffect(() => {
    if (squareResult === 'connected') toast.success('Square is connected.');
    if (squareResult === 'error') toast.error('Square could not be connected. Please try again.');
  }, [squareResult]);

  const provider = status?.chosen ? status.provider ?? null : null;
  const hasAccount = Boolean(status?.stripe?.hasAccount || status?.square?.connected);
  const sharedTest = Boolean(status?.sharedTest || status?.stripe?.sharedTestAccount);

  // Stripe's public key is only needed once Stripe is the chosen service and is not switched off.
  useEffect(() => {
    if (provider !== 'stripe' || status?.paused || publishableKey) return;
    api.getStripeConfig().then((c) => setPublishableKey(c.publishableKey)).catch((e) => setError(message(e, 'Could not load Stripe.')));
  }, [api, provider, status?.paused, publishableKey]);

  // Recent payments once an account is connected (Stripe also shows its own balance and payouts screens above them).
  const ready = (provider === 'square' && Boolean(status?.square?.connected)) || (provider === 'stripe' && Boolean(status?.stripe?.hasAccount));
  useEffect(() => {
    if (!ready) return;
    let current = true;
    api.getSummary().then((s) => { if (current) setSummary(s); }).catch((e) => { if (current) setError(message(e, 'Could not load your payments.')); });
    return () => { current = false; };
  }, [api, ready, status?.paused, status?.mode]);

  const run = async (work: () => Promise<void>, failed: string) => {
    setBusy(true);
    try { await work(); setError(null); } catch (e) { toast.error(message(e, failed)); } finally { setBusy(false); }
  };

  const choose = (p: PaymentProvider, m: PaymentMode) => run(async () => { await api.chooseProvider(p, m); setPublishableKey(null); setChanging(false); await refresh(); }, 'Could not save your choice.');
  const setPaused = async (paused: boolean) => { try { await api.setPaused(paused); await refresh(); toast.success(paused ? 'Payments disconnected.' : 'Payments reconnected.'); } catch (e) { toast.error(message(e, 'Could not update your payments.')); } };

  // Everything on screen belongs to one side, so it is all loaded again after a switch.
  const switchMode = (m: PaymentMode) => run(async () => {
    await api.setMode?.(m);
    const next = await api.getStatus();
    setSummary(null);
    setPublishableKey(null);
    setStatus(next);
    toast.success(m === 'live' ? 'Switched to Live.' : 'Switched to Test.');
  }, 'Could not switch between test and live.');

  const stripeDone = Boolean(status?.stripe?.chargesEnabled);
  const connected = provider === 'stripe' ? stripeDone : Boolean(status?.square?.connected);
  const stripeBadge = provider !== 'stripe' || !status ? null
    : status.paused ? <Badge variant="outline">Stripe disconnected</Badge>
      : stripeDone ? <Badge>Stripe connected</Badge>
        : status.stripe?.detailsSubmitted ? <Badge variant="secondary">Stripe is reviewing your account</Badge>
          : <Badge variant="outline">Setup not finished</Badge>;

  const recent = summary && ready && !status?.paused ? (
    <Card>
      <CardHeader><CardTitle>Recent payments</CardTitle></CardHeader>
      <CardContent><RecentPayments summary={summary} /></CardContent>
    </Card>
  ) : null;

  // Same layout as The Bar App's Payments page: title and subtitle with the Stripe badge on the right, then Stripe's
  // notification banner, Balance, Payouts, Recent payments, Bank account, Sales tax settings and Sales tax registrations, one box each.
  return (
    <div className="max-w-4xl p-4 sm:p-8">
      <div className="mb-8 flex items-start justify-between gap-4">
        <div>
          <h1>{title}</h1>
          <p className="mt-1 text-muted-foreground">{provider === 'stripe' && !changing ? stripeDescription : description}</p>
        </div>
        {(onBack || (status?.chosen && !changing && provider)) && (
          <div className="flex flex-wrap justify-end gap-2">
            {status?.chosen && !changing && provider && (
              <>
                {status.mode === 'test' && <Badge variant="secondary">Test mode</Badge>}
                {stripeBadge}
              </>
            )}
            {onBack && <Button variant="outline" size="sm" onClick={onBack}>Back to pages</Button>}
          </div>
        )}
      </div>
      <div className="space-y-6">
      {error && <p className="text-sm text-destructive">{error}</p>}
      {!status && !error && <p className="text-sm text-muted-foreground">Loading...</p>}

      {status && !sharedTest && (!status.chosen || changing) && (
        <Card>
          <CardHeader><CardTitle>Set up payments</CardTitle></CardHeader>
          <CardContent>
            <ChooseService status={status} busy={busy} onChoose={(p, m) => void choose(p, m)} />
            {changing && <Button type="button" variant="ghost" className="mt-3 w-full sm:w-auto" onClick={() => setChanging(false)}>Cancel</Button>}
          </CardContent>
        </Card>
      )}

      {api.setMode && status?.chosen && provider && !sharedTest && !changing && (
        <Card>
          <CardHeader>
            <CardTitle>Test or Live</CardTitle>
            <CardDescription>
              {status.mode === 'live'
                ? connected ? 'Live: your customers are charged real money.' : "Live: customers can't pay online until your live account is set up and approved."
                : 'Test: nothing here moves real money.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3">
              <Label htmlFor="payments-live">Test</Label>
              <Switch id="payments-live" checked={status.mode === 'live'} disabled={busy} onCheckedChange={(on: boolean) => { if (on) setConfirmLive(true); else void switchMode('test'); }} />
              <Label htmlFor="payments-live">Live</Label>
            </div>
          </CardContent>
        </Card>
      )}

      {status?.chosen && (!changing || sharedTest) && provider === 'stripe' && (
        <>
          {!status.paused && publishableKey && (
            <StripeConnectSection
              publishableKey={publishableKey}
              getClientSecret={api.getStripeClientSecret}
              chargesEnabled={stripeDone}
              onExit={() => void refresh()}
              afterPayouts={recent}
            />
          )}
          {/* While Stripe's screens are not on the page yet, the list still shows. */}
          {!publishableKey && recent}
          {!sharedTest && !hasAccount && (
            <Button type="button" variant="outline" className="w-full sm:w-auto" onClick={() => setChanging(true)}>Change payment service</Button>
          )}
          {!sharedTest && hasAccount && (
            <Card>
              <CardHeader><CardTitle>Online payments</CardTitle></CardHeader>
              <CardContent><StripeConnectToggle providerName="Stripe" paused={Boolean(status.paused)} onSetPaused={setPaused} /></CardContent>
            </Card>
          )}
        </>
      )}

      {status?.chosen && !changing && provider === 'square' && (
        <>
          <Card>
            <CardHeader>
              <CardTitle className="flex flex-wrap items-center gap-2">
                {NAMES[provider]}
                {status.paused && <Badge variant="outline">Disconnected</Badge>}
              </CardTitle>
              <CardDescription>{status.mode === 'test' ? 'Nothing you do here moves real money.' : 'Payments here move real money.'}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {hasAccount && <StripeConnectToggle providerName={NAMES[provider]} paused={Boolean(status.paused)} onSetPaused={setPaused} />}
              {!hasAccount && (
                <Button type="button" variant="outline" className="w-full sm:w-auto" onClick={() => setChanging(true)}>Change payment service</Button>
              )}
              {!status.square?.connected && (
                <div className="space-y-2">
                  <p className="text-sm text-muted-foreground">Connect your own Square account so customers can pay you online.</p>
                  <Button type="button" className="w-full sm:w-auto" disabled={busy} onClick={() => void run(async () => { window.location.href = (await api.startSquare()).url; }, 'Could not start the Square connection.')}>Connect with Square</Button>
                </div>
              )}
              {status.square?.connected && (
                <>
                  <p className="text-sm text-muted-foreground">Square is connected.</p>
                  <Button type="button" variant="outline" className="w-full sm:w-auto" disabled={busy} onClick={() => setConfirmSquare(true)}>Remove Square connection</Button>
                </>
              )}
            </CardContent>
          </Card>

          {summary && ready && !status.paused && (
            <Card>
              <CardHeader>
                <CardTitle>Your account</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-2 gap-y-2 text-sm">
                  <span className="text-muted-foreground">Business name</span><span>{summary.businessName || '—'}</span>
                  {summary.locationName && (<><span className="text-muted-foreground">Location</span><span>{summary.locationName}</span></>)}
                  {summary.locationAddress && (<><span className="text-muted-foreground">Address</span><span>{summary.locationAddress}</span></>)}
                  {summary.email && (<><span className="text-muted-foreground">Account email</span><span className="break-all">{summary.email}</span></>)}
                  {summary.country && (<><span className="text-muted-foreground">Country</span><span>{summary.country}</span></>)}
                </div>
                <RecentPayments summary={summary} />
              </CardContent>
            </Card>
          )}
        </>
      )}
      </div>

      <AlertDialog open={confirmLive} onOpenChange={setConfirmLive}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Switch to Live?</AlertDialogTitle>
            <AlertDialogDescription>Customers will be charged real money. Until your live account is set up and approved, they are told online payments are not available. Your test setup is kept.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => { setConfirmLive(false); void switchMode('live'); }}>Switch to Live</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={confirmSquare} onOpenChange={setConfirmSquare}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove the Square connection?</AlertDialogTitle>
            <AlertDialogDescription>Customers will not be offered a way to pay online until you connect Square again.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => { setConfirmSquare(false); void run(async () => { await api.disconnectSquare(); await refresh(); }, 'Could not remove the Square connection.'); }}>Remove</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
