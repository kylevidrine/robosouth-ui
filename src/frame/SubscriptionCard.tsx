// Shared Subscription card, the same in every app: a card titled Subscription ("Your plan."), a labeled Plan line, then
// (optionally) two labeled lines: when access started (Signed up) and when it ends (Expires). SettingsPage shows it between
// Account and the extra cards; an app whose Settings is its own page renders it directly (import from @robosouth/ui/subscription
// in apps on Radix shadcn, from ./frame in apps on Base UI).
// Props: plan (the plan name), signedUpAt / expiresAt (ISO or "YYYY-MM-DD HH:MM:SS" text; a line is left out when empty),
// timeZone (e.g. America/Chicago; without it the viewer's own zone is used), children (shown under the lines, for example
// a Manage subscription button), and the wording props subscriptionTitle, subscriptionDescription, planLabel.
// Stock shadcn components only: Card, Label.
import type { ReactNode } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';

// "Dec 8, 2026, 6:47 PM". The stored dates may separate date and time with a space, which Safari does not read.
export function formatAccessDate(value: string, timeZone?: string): string {
  return new Date(value.replace(' ', 'T')).toLocaleString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', ...(timeZone ? { timeZone } : {}),
  });
}

interface SubscriptionCardProps {
  plan: string;
  signedUpAt?: string | null;
  expiresAt?: string | null;
  timeZone?: string;
  children?: ReactNode;
  subscriptionTitle?: string;
  subscriptionDescription?: string;
  planLabel?: string;
  signedUpLabel?: string;
  expiresLabel?: string;
}

export function SubscriptionCard({
  plan,
  signedUpAt,
  expiresAt,
  timeZone,
  children,
  subscriptionTitle = 'Subscription',
  subscriptionDescription = 'Your plan.',
  planLabel = 'Plan',
  signedUpLabel = 'Signed up',
  expiresLabel = 'Expires',
}: SubscriptionCardProps) {
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>{subscriptionTitle}</CardTitle>
        <CardDescription>{subscriptionDescription}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <Label>{planLabel}</Label>
          <p className="text-sm">{plan}</p>
        </div>
        {signedUpAt && (
          <div className="flex flex-col gap-1">
            <Label>{signedUpLabel}</Label>
            <p className="text-sm">{formatAccessDate(signedUpAt, timeZone)}</p>
          </div>
        )}
        {expiresAt && (
          <div className="flex flex-col gap-1">
            <Label>{expiresLabel}</Label>
            <p className="text-sm">{formatAccessDate(expiresAt, timeZone)}</p>
          </div>
        )}
        {children}
      </CardContent>
    </Card>
  );
}
