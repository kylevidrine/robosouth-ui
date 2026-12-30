// Stripe's own screens for a company's card payment account: sign-up questions, balance, payouts, bank account and
// sales tax. Phone and desktop: the screens stack in full-width cards. Needs the packages @stripe/connect-js and
// @stripe/react-connect-js in the app. Stock shadcn Card. Takes the app's functions as props; no fetching here.
import { useMemo, type ReactNode } from 'react';
import {
  ConnectAccountManagement, ConnectAccountOnboarding, ConnectBalances, ConnectComponentsProvider,
  ConnectNotificationBanner, ConnectPayouts, ConnectTaxRegistrations, ConnectTaxSettings,
} from '@stripe/react-connect-js';
import { loadConnectAndInitialize } from '@stripe/connect-js';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

// Stripe's screens sit in their own frame and cannot read the page's CSS variables, so each theme color is read from
// the page and turned into a plain rgb value. If the browser cannot give one, that color is left to Stripe.
function themeColor(variable: string): string | undefined {
  try {
    const probe = document.createElement('span');
    probe.style.color = `var(${variable})`;
    document.body.appendChild(probe);
    const resolved = getComputedStyle(probe).color;
    document.body.removeChild(probe);
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return undefined;
    ctx.fillStyle = resolved;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
    return a === 0 ? undefined : `rgb(${r}, ${g}, ${b})`;
  } catch {
    return undefined;
  }
}

// Also used by the Sales tax page so Stripe's screens match the app's theme there too.
export function stripeAppearance() {
  const pairs: [string, string][] = [['colorPrimary', '--primary'], ['colorBackground', '--card'], ['colorText', '--foreground'], ['colorDanger', '--destructive']];
  const variables: Record<string, string> = {};
  for (const [name, variable] of pairs) {
    const value = themeColor(variable);
    if (value) variables[name] = value;
  }
  // Corner rounding and font also come from the app's theme (--radius and the page font), like The Bar App's screens.
  try {
    const radius = getComputedStyle(document.documentElement).getPropertyValue('--radius').trim();
    const probe = document.createElement('div');
    probe.style.width = radius || '0';
    document.body.appendChild(probe);
    const px = getComputedStyle(probe).width;
    document.body.removeChild(probe);
    if (radius && px.endsWith('px')) variables.borderRadius = px;
    const font = getComputedStyle(document.body).fontFamily;
    if (font) variables.fontFamily = font;
  } catch { /* left to Stripe */ }
  return { overlays: 'dialog' as const, variables };
}

export function StripeConnectSection({ publishableKey, getClientSecret, chargesEnabled, onExit, afterPayouts }: {
  publishableKey: string;
  getClientSecret: () => Promise<string>;
  chargesEnabled: boolean;
  onExit: () => void;
  // Shown directly under Payouts (or under the sign-up questions while the account is not ready).
  afterPayouts?: ReactNode;
}) {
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
        {!chargesEnabled && (
          <Card><CardHeader><CardTitle>Set up Stripe</CardTitle></CardHeader><CardContent><ConnectAccountOnboarding onExit={onExit} /></CardContent></Card>
        )}
        {!chargesEnabled && afterPayouts}
        {chargesEnabled && (
          <>
            <Card><CardHeader><CardTitle>Balance</CardTitle></CardHeader><CardContent><ConnectBalances /></CardContent></Card>
            <Card><CardHeader><CardTitle>Payouts</CardTitle></CardHeader><CardContent><ConnectPayouts /></CardContent></Card>
            {afterPayouts}
            <Card><CardHeader><CardTitle>Bank account</CardTitle></CardHeader><CardContent><ConnectAccountManagement /></CardContent></Card>
            <Card><CardHeader><CardTitle>Sales tax settings</CardTitle></CardHeader><CardContent><ConnectTaxSettings /></CardContent></Card>
            <Card><CardHeader><CardTitle>Sales tax registrations</CardTitle></CardHeader><CardContent><ConnectTaxRegistrations /></CardContent></Card>
          </>
        )}
      </div>
    </ConnectComponentsProvider>
  );
}
