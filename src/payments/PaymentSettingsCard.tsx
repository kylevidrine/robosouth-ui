// The "Payment setup" box for an app's Settings page: which payment service the company uses (Stripe or Square), whether
// it is connected, a Disconnect / Reconnect button, and a link to the full Payments page. A company that has not chosen yet,
// or a beta business on the shared test account, only gets the link (the Payments page handles first-time setup).
// Stock shadcn Card, Select, Label, Button and Badge. The app gives it the same PaymentsApi the Payments page uses.
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { StripeConnectToggle } from './StripeConnectToggle';
import type { PaymentProvider, PaymentsApi, PaymentsStatus } from './PaymentsPage';

const NAMES: Record<PaymentProvider, string> = { stripe: 'Stripe', square: 'Square' };
const message = (e: unknown, fallback: string) => (e instanceof Error ? e.message : fallback);

export function PaymentSettingsCard({ api, onOpenPayments }: { api: PaymentsApi; onOpenPayments: () => void }) {
  const [status, setStatus] = useState<PaymentsStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    try { setStatus(await api.getStatus()); setError(null); } catch (e) { setError(message(e, 'Could not load your payment settings.')); }
  }, [api]);
  useEffect(() => { void refresh(); }, [refresh]);

  const provider = status?.chosen ? status.provider ?? null : null;
  const sharedTest = Boolean(status?.sharedTest || status?.stripe?.sharedTestAccount);
  const connected = provider === 'stripe' ? Boolean(status?.stripe?.chargesEnabled) : provider === 'square' ? Boolean(status?.square?.connected) : false;
  const hasAccount = Boolean(status?.stripe?.hasAccount || status?.square?.connected);
  const mode = status?.mode;
  const options = status && mode ? (['stripe', 'square'] as PaymentProvider[]).filter((p) => status.available[p][mode]) : [];

  const change = async (next: PaymentProvider) => {
    if (!mode || next === provider) return;
    setBusy(true);
    try { await api.chooseProvider(next, mode); await refresh(); } catch (e) { toast.error(message(e, 'Could not save your choice.')); } finally { setBusy(false); }
  };
  const setPaused = async (paused: boolean) => {
    try { await api.setPaused(paused); await refresh(); toast.success(paused ? 'Payments disconnected.' : 'Payments reconnected.'); } catch (e) { toast.error(message(e, 'Could not update your payments.')); }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2">
          Payment setup
          {status?.mode === 'test' && <Badge variant="secondary">Test mode</Badge>}
          {provider && (connected ? <Badge>Connected</Badge> : <Badge variant="outline">Setup not finished</Badge>)}
        </CardTitle>
        <CardDescription>Choose how invoices you send collect card payments.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && <p className="text-sm text-destructive">{error}</p>}
        {!status && !error && <p className="text-sm text-muted-foreground">Loading...</p>}
        {status && !provider && <p className="text-sm text-muted-foreground">Payments are not set up yet.</p>}
        {provider && !sharedTest && options.length > 1 && (
          <div className="space-y-1.5">
            <Label htmlFor="payment-provider">Payment provider</Label>
            <Select
              items={options.map((p) => ({ value: p, label: NAMES[p] }))}
              value={provider}
              onValueChange={(v) => void change(v as PaymentProvider)}
              disabled={busy}
            >
              <SelectTrigger id="payment-provider" className="w-full sm:w-72"><SelectValue /></SelectTrigger>
              <SelectContent>{options.map((p) => <SelectItem key={p} value={p}>{NAMES[p]}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        )}
        {provider && hasAccount && <StripeConnectToggle providerName={NAMES[provider]} paused={Boolean(status?.paused)} onSetPaused={setPaused} />}
        {status && <Button type="button" variant="outline" className="w-full sm:w-auto" onClick={onOpenPayments}>{provider ? 'Open Payments' : 'Set up payments'}</Button>}
      </CardContent>
    </Card>
  );
}
