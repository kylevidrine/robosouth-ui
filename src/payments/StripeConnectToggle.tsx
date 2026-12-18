// Disconnect / Reconnect button for a company's payment account (Stripe or Square). The account is kept either way;
// while disconnected, no pay links are made. Phone: full-width button. Stock shadcn Button and AlertDialog.
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';

export function StripeConnectToggle({ providerName, paused, onSetPaused }: {
  providerName: string;
  paused: boolean;
  onSetPaused: (paused: boolean) => Promise<void>;
}) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);

  const run = async (next: boolean) => {
    setBusy(true);
    try { await onSetPaused(next); } finally { setBusy(false); setAsking(false); }
  };

  return (
    <div className="space-y-3">
      {paused && <p className="text-sm text-muted-foreground">{providerName} is disconnected. Customers are not offered a way to pay online.</p>}
      <Button type="button" size="sm" variant={paused ? 'default' : 'destructive'} className="w-full sm:w-auto" disabled={busy} onClick={() => (paused ? void run(false) : setAsking(true))}>
        {paused ? `Reconnect ${providerName}` : `Disconnect ${providerName}`}
      </Button>
      <AlertDialog open={asking} onOpenChange={setAsking}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Disconnect {providerName}?</AlertDialogTitle>
            <AlertDialogDescription>Customers will not be offered a way to pay online until you reconnect. Your {providerName} account is kept.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => void run(true)}>Disconnect</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
