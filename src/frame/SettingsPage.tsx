// Shared Settings page, the same three-card layout in every app: a heading, an Account card (the person's picture, then
// labeled Name and Email lines), any extra cards the app supplies between Account and Delete (for example Subscription),
// and a separate Delete my account card with its own description and a full-width-on-phone red button. The button opens
// a confirmation dialog before anything happens. The app does the actual deletion in onDeleteAccount (it may return a
// promise); while that runs the confirm button shows the busy wording and the dialog stays open, and if it throws, the
// dialog stays open with deleteError (or the thrown message) shown. The Delete card and dialog wording is FIXED in deleteWording.ts
// so every app shows the same words; only an app with company owners passes the optional deleteHint and confirmDescription
// (built by ownerDeleteWording). Other wording comes from props.
// Everything sits in ONE centered column: full width with side padding on a phone, a readable width centered on desktop.
// Optional picture: the person's photo address, shown in a stock Avatar; when it is missing or fails to load, the Avatar
// shows the first letter of the name (or email).
// Optional Subscription card: pass plan (the plan name to show) and a card titled Subscription appears right under Account
// with a labeled Plan line in the same style as Name and Email; without plan the card is not rendered. Optional planActions
// (for example a Manage subscription button) renders inside that card under the plan line. Wording props: subscriptionTitle,
// subscriptionDescription, planLabel.
// Optional children: extra cards rendered between the Subscription card and the Delete my account card, set off from the shared
// top part by a thin stock Separator line (shown only when children are passed).
// Radix apps import this page from @robosouth/ui/settings (Base UI apps from ./frame).
// Links row: the last element of the centered column shows three stock link Buttons, Privacy Policy, Terms of Use and Support,
// identical in every app (hideTerms leaves
// Terms of Use out for an app that has no Terms page yet, so there is never a dead link). They go to privacyHref, termsHref and supportHref (defaults /privacy, /terms, /support) by setting
// window.location.href, so any router works. Apps cannot change the labels or hide the other links.
// Optional version: the app's version number, small muted text centered under the links.
// The confirm button is a stock Button with variant="destructive" (not AlertDialogAction, whose props differ between the
// Base UI and Radix shadcn styles), so it type-checks and shows the theme's red in both styles.
// Stock shadcn components: Card, Button, Label, AlertDialog, Avatar (apps without it: npx shadcn@latest add avatar).
import { useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Separator } from '@/components/ui/separator';
import { Label } from '@/components/ui/label';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { DELETE_WORDING } from './deleteWording';
import { SubscriptionCard } from './SubscriptionCard';

interface SettingsPageProps {
  name: string;
  email: string;
  // Optional photo address for the Avatar; without it the Avatar shows the first initial.
  picture?: string | null;
  onDeleteAccount: () => void | Promise<void>;
  // Plan name to show in the Subscription card; when undefined the card is not rendered.
  plan?: string | null;
  // Shown inside the Subscription card under the plan line, for example a Manage subscription button.
  planActions?: ReactNode;
  subscriptionTitle?: string;
  subscriptionDescription?: string;
  planLabel?: string;
  // Optional: when access started and when it ends (shown as Signed up and Expires in the Subscription card), and the time zone
  // they are shown in (without it the viewer's own zone is used). Apps that show their own dates inside planActions leave these out.
  signedUpAt?: string | null;
  expiresAt?: string | null;
  timeZone?: string;
  title?: string;
  accountTitle?: string;
  accountDescription?: string;
  // Shown inside the dialog when the app reports the deletion failed.
  deleteError?: string | null;
  // Extra cards shown between the Account card and the Delete my account card.
  children?: ReactNode;
  // Where the three links go. Pass only if the app's pages live on other paths.
  privacyHref?: string;
  termsHref?: string;
  supportHref?: string;
  // The app has no Terms of Use page yet.
  hideTerms?: boolean;
  // Optional version number shown at the bottom of the page.
  version?: string;
  // Optional: replace the Delete card text and the confirmation text (for an app where the person can own a company). Without them the fixed words are shown.
  deleteHint?: string;
  confirmDescription?: string;
}

export function SettingsPage({
  name,
  email,
  picture,
  onDeleteAccount,
  plan,
  planActions,
  subscriptionTitle = 'Subscription',
  subscriptionDescription = 'Your plan.',
  planLabel = 'Plan',
  signedUpAt,
  expiresAt,
  timeZone,
  title = 'Settings',
  accountTitle = 'Account',
  accountDescription = 'The account you are signed in with.',
  deleteError,
  children,
  privacyHref = '/privacy',
  termsHref = '/terms',
  supportHref = '/support',
  hideTerms,
  version,
  deleteHint,
  confirmDescription,
}: SettingsPageProps) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const confirm = async () => {
    setBusy(true);
    setFailure(null);
    try {
      await onDeleteAccount();
      setOpen(false);
    } catch (e) {
      setFailure(e instanceof Error ? e.message : 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const error = deleteError ?? failure;

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 p-4 md:p-6">
      <h1 className="text-xl font-semibold">{title}</h1>
      <Card className="w-full">
        <CardHeader>
          <CardTitle>{accountTitle}</CardTitle>
          <CardDescription>{accountDescription}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Avatar>
            {picture && <AvatarImage src={picture} alt={name} referrerPolicy="no-referrer" />}
            <AvatarFallback>{(name || email).trim().charAt(0).toUpperCase()}</AvatarFallback>
          </Avatar>
          {name && (
            <div className="flex flex-col gap-1">
              <Label>Name</Label>
              <p className="text-sm">{name}</p>
            </div>
          )}
          <div className="flex flex-col gap-1">
            <Label>Email</Label>
            <p className="text-sm">{email}</p>
          </div>
        </CardContent>
      </Card>
      {plan !== undefined && (
        <SubscriptionCard plan={plan ?? ''} signedUpAt={signedUpAt} expiresAt={expiresAt} timeZone={timeZone} subscriptionTitle={subscriptionTitle} subscriptionDescription={subscriptionDescription} planLabel={planLabel}>
          {planActions}
        </SubscriptionCard>
      )}
      {children && <Separator />}
      {children}
      <Card className="w-full">
        <CardHeader>
          <CardTitle>{DELETE_WORDING.deleteLabel}</CardTitle>
          <CardDescription>{deleteHint ?? DELETE_WORDING.deleteHint}</CardDescription>
        </CardHeader>
        <CardContent>
          <Button variant="destructive" className="w-full sm:w-auto" onClick={() => { setFailure(null); setOpen(true); }}>{DELETE_WORDING.deleteLabel}</Button>
        </CardContent>
      </Card>
      <div className="flex justify-center gap-1">
        <Button type="button" variant="link" size="sm" onClick={() => { window.location.href = privacyHref; }}>Privacy Policy</Button>
        {!hideTerms && <Button type="button" variant="link" size="sm" onClick={() => { window.location.href = termsHref; }}>Terms of Use</Button>}
        <Button type="button" variant="link" size="sm" onClick={() => { window.location.href = supportHref; }}>Support</Button>
      </div>
      {version && <p className="text-center text-xs text-muted-foreground">{version}</p>}
      <AlertDialog open={open} onOpenChange={(o) => { if (!busy) setOpen(o); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{DELETE_WORDING.confirmTitle}</AlertDialogTitle>
            <AlertDialogDescription>{confirmDescription ?? DELETE_WORDING.confirmDescription}</AlertDialogDescription>
          </AlertDialogHeader>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={busy}>{DELETE_WORDING.cancelLabel}</AlertDialogCancel>
            <Button variant="destructive" disabled={busy} onClick={() => { void confirm(); }}>
              {busy ? DELETE_WORDING.busyLabel : DELETE_WORDING.confirmLabel}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
