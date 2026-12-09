// Full-screen page for a signed-in account whose full access has ended and that has no plan: who is signed in, the plans
// (PlanList), then Privacy Policy, Terms of Use, Delete my account and Sign out. Nothing here needs a purchase: the person
// can always delete the account or sign out. The Terms of Use link shows only when termsHref is passed.
// Phone: one column with the plans stacked. Desktop: the plans side by side. The page scrolls itself.
// Deleting uses the same fixed confirmation wording as the shared Settings page; if onDeleteAccount throws, the dialog
// stays open with the thrown message.
// Stock shadcn components: Card (through PlanList), Button, AlertDialog.
import { useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { DELETE_WORDING } from '../frame/deleteWording';
import { PlanList, type PlanListProps } from './PlanList';

export type SubscriptionPageProps = PlanListProps & {
  logo?: ReactNode;
  appName: string;
  name?: string;
  email: string;
  title?: string;
  description?: string;
  notice?: string;
  error?: string | null;
  // Pass when the account already has a subscription record to fix (for example a card that stopped working).
  onManageSubscription?: () => void;
  onDeleteAccount: () => void | Promise<void>;
  onSignOut: () => void;
  privacyHref?: string;
  termsHref?: string;
  supportHref?: string;
};

export function SubscriptionPage({
  logo, appName, name, email, title = 'Choose a plan', description = 'Your full access has ended. Choose a plan to keep going.',
  notice, error, onManageSubscription, onDeleteAccount, onSignOut, privacyHref = '/privacy', termsHref, supportHref = '/support',
  ...planProps
}: SubscriptionPageProps) {
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [failure, setFailure] = useState('');

  const confirmDelete = async () => {
    setDeleting(true);
    setFailure('');
    try {
      await onDeleteAccount();
      setOpen(false);
    } catch (e) {
      setFailure(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
    } finally {
      setDeleting(false);
    }
  };

  const link = (label: string, href: string) => (
    <Button type="button" variant="link" size="sm" onClick={() => { window.location.href = href; }}>{label}</Button>
  );

  return (
    <div className="h-dvh w-full overflow-y-auto bg-background px-4 pb-8 pt-[calc(env(safe-area-inset-top)+2rem)] text-foreground">
      <div className="mx-auto flex w-full max-w-sm flex-col items-center gap-4 text-center md:max-w-3xl">
        {logo}
        <p className="text-sm font-semibold">{appName}</p>
        <h1 className="text-2xl font-bold">{title}</h1>
        <p className="text-base text-muted-foreground">{description}</p>
        <p className="text-sm text-muted-foreground break-all">Signed in as {name ? `${name}, ` : ''}{email}</p>
        {notice && <p className="text-sm">{notice}</p>}
        <PlanList {...planProps} />
        {error && <p className="text-sm text-destructive">{error}</p>}
        {onManageSubscription && (
          <Button type="button" variant="outline" className="w-full max-w-sm" onClick={onManageSubscription}>Manage subscription</Button>
        )}
        <Button type="button" variant="outline" className="w-full max-w-sm" onClick={onSignOut}>Sign out</Button>
        <Button type="button" variant="destructive" className="w-full max-w-sm" onClick={() => { setFailure(''); setOpen(true); }}>{DELETE_WORDING.deleteLabel}</Button>
        <div className="flex flex-wrap justify-center gap-1">
          {link('Privacy Policy', privacyHref)}
          {termsHref && link('Terms of Use', termsHref)}
          {link('Support', supportHref)}
        </div>
      </div>
      <AlertDialog open={open} onOpenChange={(o) => { if (!deleting) setOpen(o); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{DELETE_WORDING.confirmTitle}</AlertDialogTitle>
            <AlertDialogDescription>{DELETE_WORDING.confirmDescription}</AlertDialogDescription>
          </AlertDialogHeader>
          {failure && <p className="text-sm text-destructive">{failure}</p>}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>{DELETE_WORDING.cancelLabel}</AlertDialogCancel>
            <Button variant="destructive" disabled={deleting} onClick={() => { void confirmDelete(); }}>
              {deleting ? DELETE_WORDING.busyLabel : DELETE_WORDING.confirmLabel}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
