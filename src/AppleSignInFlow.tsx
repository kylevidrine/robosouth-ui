// Shared "Sign in with Apple" flow for every RoboSouth LA app: the Apple button and the browser Apple sign-in.
// Behavior: sign-in goes straight into the app. Nothing is asked after Apple (App Review Guideline 4): the
// server trusts only the email inside Apple's signed token (a relay address is fine) and the name is optional.
// On the iPhone app the app passes nativeSignIn (Apple's own sheet); in a browser the Apple script is loaded
// and its popup is used. Same layout on phone and desktop (full-width column).
// Uses AppleSignInButton from this package.
// Props only: the app passes its login URL, its Apple web client id and what to do with the signed-in answer.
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
  // Full name already joined, or null when Apple did not share it.
  name?: string | null;
};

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
  if (!nativeSignIn && !appleWebClientId) return null;

  const send = async (idToken: string, authorizationCode: string | null, name: string | null) => {
    const response = await fetch(loginUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ idToken, authorizationCode, name }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) { onError(data.error || 'Something went wrong.'); return; }
    await onSignedIn(data);
  };

  const start = async () => {
    onError('');
    onBusyChange(true);
    try {
      if (nativeSignIn) {
        const r = await nativeSignIn();
        await send(r.idToken, r.authorizationCode || null, r.name || null);
      } else {
        await loadAppleScript();
        window.AppleID.auth.init({ clientId: appleWebClientId, scope: 'name email', redirectURI: `${window.location.origin}/`, usePopup: true });
        const result = await window.AppleID.auth.signIn();
        const name = [result.user?.name?.firstName, result.user?.name?.lastName].filter(Boolean).join(' ') || null;
        await send(result.authorization.id_token, result.authorization.code || null, name);
      }
    } catch (err: any) {
      const cancelled = err?.message === 'The user canceled the authorization attempt.' || err?.error === 'popup_closed_by_user' || err?.error === 'user_cancelled_authorize' || err?.code === '1001';
      if (!cancelled) onError('Apple sign-in did not finish. Try again.');
    } finally {
      onBusyChange(false);
    }
  };

  return <AppleSignInButton disabled={busy} busy={busy} onClick={start} />;
}
