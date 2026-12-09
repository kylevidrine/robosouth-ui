// Pop-ups shown on launch and sign-in (welcome, notifications, announcements), one at a time, each closed with "Got it".
// The app passes the ones not yet dismissed and records a dismissal in onDismiss, so a dismissed one never returns.
// Same dialog on phone and desktop.
// Stock shadcn components: AlertDialog, Button.
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

export type AccessPopup = { id: string; title: string; message: string };

export function AccessPopups({ items, onDismiss, buttonLabel = 'Got it' }: { items: AccessPopup[]; onDismiss: (id: string) => void; buttonLabel?: string }) {
  const current = items[0];
  if (!current) return null;
  return (
    <AlertDialog key={current.id} open>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{current.title}</AlertDialogTitle>
          <AlertDialogDescription className="whitespace-pre-line">{current.message}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <Button type="button" onClick={() => onDismiss(current.id)}>{buttonLabel}</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
