// Shared "Sign in with Apple" flow for every RoboSouth LA app: the Apple button, the browser Apple
// sign-in, and the small details form shown only when the server asks for it.
// Behavior: if Apple shares the email and name, sign-in continues by itself. If the email is hidden or the
// name is missing, the server answers 403 {needsDetails, hiddenEmail}; the form then asks for the name and,
// only when the email is hidden, the real email, and sends the sign-in again.
// On the iPhone app the app passes nativeSignIn (Apple's own sheet); in a browser the Apple script is loaded
// and its popup is used. Same layout on phone and desktop (full-width column).
// Uses the app's stock shadcn Button and Input (through the "@" alias) and AppleSignInButton from this package.
// Props only: the app passes its login URL, its Apple web client id and what to do with the signed-in answer.
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AppleSignInButton } from './SignInButtons';

declare global {
  interface Window { AppleID?: any; }
}

let appleScriptPromise: Promise<void> | null = null;
const loadAppleScript = () => {
  if (!appleScriptPromise) {
    appleScriptPromise = new Promise<void>((resolve, reject) => {
      const el = document.createElement('script');
      el.src = 'https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js';
      el.onload = () => resolve();
      el.onerror = () => { appleScriptPromise = null; reject(new Error('Apple script failed to load')); };
      document.head.appendChild(el);
    });
  }
  return appleScriptPromise;
};

export type AppleNativeResult = {
  idToken: string;
  authorizationCode?: string | null;
  email?: string | null;
  // Full name already joined, or null when Apple did not share it.
  name?: string | null;
};

type Pending = { idToken: string; authorizationCode: string | null; email: string | null; hiddenEmail: boolean };

export type AppleSignInFlowProps = {
  // Address the app's server answers Apple sign-in on.
  loginUrl: string;
  // Apple's web client id from the app's server; null or empty hides the button in a browser.
  appleWebClientId: string | null;
  // Only on the iPhone app: opens Apple's own sheet and returns what Apple shared.
  nativeSignIn?: () => Promise<AppleNativeResult>;
  // Called with the server's JSON answer after a successful sign-in; the app stores the token.
  onSignedIn: (data: any) => void | Promise<void>;
  // Shows or clears a message in the app's sign-in error area.
  onError: (message: string) => void;
  // Shared busy state so the app's other buttons are disabled while this runs.
  busy: boolean;
  onBusyChange: (busy: boolean) => void;
};

export function AppleSignInFlow({ loginUrl, appleWebClientId, nativeSignIn, onSignedIn, onError, busy, onBusyChange }: AppleSignInFlowProps) {
  const [pending, setPending] = useState<Pending | null>(null);
  const [form, setForm] = useState({ name: '', email: '' });

  if (!nativeSignIn && !appleWebClientId) return null;

  const send = async (idToken: string, authorizationCode: string | null, email: string | null, name: string | null, contactEmail: string | null) => {
    const response = await fetch(loginUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken, authorizationCode, email, name, contactEmail }),
    });
    const data = await response.json().catch(() => ({}));
    if (data.needsDetails) {
      setPending({ idToken, authorizationCode, email, hiddenEmail: !!data.hiddenEmail });
      setForm((f) => ({ name: name || f.name, email: f.email }));
      onError(contactEmail !== null || name ? data.error : '');
      return;
    }
    if (!response.ok) { onError(data.error || 'Something went wrong.'); return; }
    await onSignedIn(data);
    setPending(null);
  };

  const start = async () => {
    onError('');
    onBusyChange(true);
    try {
      if (nativeSignIn) {
        const r = await nativeSignIn();
        await send(r.idToken, r.authorizationCode || null, r.email || null, r.name || null, null);
      } else {
        await loadAppleScript();
        window.AppleID.auth.init({ clientId: appleWebClientId, scope: 'name email', redirectURI: `${window.location.origin}/`, usePopup: true });
        const result = await window.AppleID.auth.signIn();
        const name = [result.user?.name?.firstName, result.user?.name?.lastName].filter(Boolean).join(' ') || null;
        await send(result.authorization.id_token, result.authorization.code || null, result.user?.email || null, name, null);
      }
    } catch (err: any) {
      const cancelled = err?.message === 'The user canceled the authorization attempt.' || err?.error === 'popup_closed_by_user' || err?.error === 'user_cancelled_authorize' || err?.code === '1001';
      if (!cancelled) onError('Apple sign-in did not finish. Try again.');
    } finally {
      onBusyChange(false);
    }
  };

  const submitDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pending) return;
    onError('');
    onBusyChange(true);
    try {
      await send(pending.idToken, pending.authorizationCode, pending.email, form.name.trim(), form.email.trim() || null);
    } catch {
      onError('Could not reach the server. Try again.');
    } finally {
      onBusyChange(false);
    }
  };

  if (!pending) return <AppleSignInButton disabled={busy} busy={busy} onClick={start} />;

  return (
    <form onSubmit={submitDetails} className="w-full flex flex-col gap-3 mb-3 text-left">
      <p className="text-sm text-muted-foreground text-center">Create your account. After this you can enter a beta code or buy.</p>
      <Input id="apple-name" placeholder="Your name" autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
      {pending.hiddenEmail && (
        <Input id="apple-email" type="email" placeholder="Your real email address" autoComplete="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
      )}
      <Button type="submit" size="lg" className="w-full h-12 text-base font-bold" disabled={busy}>
        {busy ? 'Creating account…' : 'Create account'}
      </Button>
      <Button type="button" variant="ghost" className="w-full" onClick={() => { setPending(null); onError(''); }}>Cancel</Button>
    </form>
  );
}
