// Delete pop-up for the special accounts (see accounts.js): the account's email, a box where that email has to be typed,
// Cancel, and a Delete button that stays off until it matches. Open while email is not empty. Phone and desktop: the
// stock dialog. The app does the deletion in onConfirm and passes what was typed to its server.
// Exported on its own (@robosouth/ui/special-delete) so an app can use it without the rest of the frame.
// The Delete button is a stock Button, not AlertDialogAction, whose props differ between the Base UI and Radix styles.
// Stock shadcn components: AlertDialog, Button, Input.
import { useEffect, useState } from 'react';
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface SpecialDeleteDialogProps {
  email: string | null | undefined;
  busy?: boolean;
  error?: string | null;
  onCancel: () => void;
  onConfirm: (typed: string) => void;
  // Button wording for actions other than deleting an account.
  confirmLabel?: string;
  busyLabel?: string;
}

export function SpecialDeleteDialog({ email, busy, error, onCancel, onConfirm, confirmLabel = 'Delete', busyLabel = 'Deleting…' }: SpecialDeleteDialogProps) {
  const [typed, setTyped] = useState('');
  useEffect(() => { setTyped(''); }, [email]);
  const matches = !!email && typed.trim().toLowerCase() === email.trim().toLowerCase();

  return (
    <AlertDialog open={!!email} onOpenChange={(open: boolean) => { if (!open && !busy) onCancel(); }}>
      <AlertDialogContent>
        <form
          className="flex min-w-0 flex-col gap-4"
          onSubmit={(e) => { e.preventDefault(); e.stopPropagation(); if (matches && !busy) onConfirm(typed.trim()); }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>Type the email address to confirm</AlertDialogTitle>
            <AlertDialogDescription className="break-all">{email}</AlertDialogDescription>
          </AlertDialogHeader>
          <Input
            type="email"
            aria-label="Type the email address to confirm"
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
          />
          {error && <p className="text-sm text-destructive">{error}</p>}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>Cancel</AlertDialogCancel>
            <Button type="submit" variant="destructive" disabled={!matches || busy}>{busy ? busyLabel : confirmLabel}</Button>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
