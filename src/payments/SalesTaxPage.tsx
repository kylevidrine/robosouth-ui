// The shared Sales tax page: Stripe's own screens for a company's sales tax, its tax settings (head office address,
// default product tax code, whether prices include tax) and its tax registrations (the states where it collects tax).
// Stripe Tax uses these to work out the tax on each sale. Phone: one column of full-width cards. Desktop: one
// left-aligned column, same as The Bar App. Stock shadcn Card and Button. Needs @stripe/connect-js and @stripe/react-connect-js in the app. Takes the
// app's functions (the same ones the Payments page uses) as props; never fetches on its own and never names an app.
import { useEffect, useMemo, useState } from 'react';
import { ConnectComponentsProvider, ConnectNotificationBanner, ConnectTaxRegistrations, ConnectTaxSettings } from '@stripe/react-connect-js';
import { loadConnectAndInitialize } from '@stripe/connect-js';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { PaymentsApi, PaymentsStatus } from './PaymentsPage';
import { stripeAppearance } from './StripeConnectSection';

export type SalesTaxApi = Pick<PaymentsApi, 'getStatus' | 'getStripeConfig' | 'getStripeClientSecret'>;

const message = (e: unknown, fallback: string) => (e instanceof Error ? e.message : fallback);

function TaxScreens({ publishableKey, getClientSecret }: { publishableKey: string; getClientSecret: () => Promise<string> }) {
  const connectInstance = useMemo(
    () => loadConnectAndInitialize({ publishableKey, fetchClientSecret: getClientSecret, appearance: stripeAppearance() }),
    // The function is the app's; a new copy on every render must not restart Stripe's screens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [publishableKey],
  );
  return (
    <ConnectComponentsProvider connectInstance={connectInstance}>
      <div className="space-y-6">
        <ConnectNotificationBanner />
        <Card>
          <CardHeader><CardTitle>Sales tax settings</CardTitle></CardHeader>
          <CardContent><ConnectTaxSettings /></CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Sales tax registrations</CardTitle></CardHeader>
          <CardContent><ConnectTaxRegistrations /></CardContent>
        </Card>
      </div>
    </ConnectComponentsProvider>
  );
}

export function SalesTaxPage({ api, onOpenPayments, title = 'Sales tax', description = 'Set up the sales tax your customers are charged.', onBack }: {
  api: SalesTaxApi;
  // Takes the person to the app's Payments page, shown when Stripe is not connected yet.
  onOpenPayments?: () => void;
  onBack?: () => void;
  title?: string;
  description?: string;
}) {
  const [status, setStatus] = useState<PaymentsStatus | null>(null);
  const [publishableKey, setPublishableKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api.getStatus().then((s) => { setStatus(s); setError(null); }).catch((e) => setError(message(e, 'Could not load your payment settings.')));
  }, [api]);

  // Sales tax is worked out by Stripe on the company's own Stripe account, so it needs Stripe connected and turned on.
  const ready = Boolean(status?.chosen && status.provider === 'stripe' && !status.paused && status.stripe?.chargesEnabled);
  useEffect(() => {
    if (!ready || publishableKey) return;
    api.getStripeConfig().then((c) => setPublishableKey(c.publishableKey)).catch((e) => setError(message(e, 'Could not load Stripe.')));
  }, [api, ready, publishableKey]);

  const reason = !status ? null
    : status.chosen && status.provider === 'square' ? 'Sales tax is worked out by Stripe. Your payments use Square, so set your sales tax up in Square.'
      : status.chosen && status.provider === 'stripe' && status.paused ? 'Your Stripe account is disconnected. Reconnect it on the Payments page to manage sales tax.'
        : 'Connect your Stripe account on the Payments page first. Sales tax is set up there once Stripe is ready.';

  return (
    <div className="max-w-4xl p-4 sm:p-8">
      {/* Same header and box layout as The Bar App's pages. */}
      <div className="mb-8 flex items-start justify-between gap-4">
        <div>
          <h1>{title}</h1>
          <p className="mt-1 text-muted-foreground">{description}</p>
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          {status?.chosen && status.provider === 'stripe' && status.mode === 'test' && <Badge variant="secondary">Test mode</Badge>}
          {onBack && <Button variant="outline" size="sm" onClick={onBack}>Back to pages</Button>}
        </div>
      </div>
      <div className="space-y-6">
      {error && <p className="text-sm text-destructive">{error}</p>}
      {!status && !error && <p className="text-sm text-muted-foreground">Loading...</p>}

      {status && !ready && (
        <Card>
          <CardHeader><CardTitle>Sales tax is not set up yet</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground">{reason}</p>
            {onOpenPayments && status.provider !== 'square' && (
              <Button type="button" className="w-full sm:w-auto" onClick={onOpenPayments}>Go to Payments</Button>
            )}
          </CardContent>
        </Card>
      )}

      {ready && publishableKey && <TaxScreens publishableKey={publishableKey} getClientSecret={api.getStripeClientSecret} />}
      </div>
    </div>
  );
}
