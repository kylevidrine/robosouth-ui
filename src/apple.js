// Sign in with Apple, the part every RoboSouth LA app server shares (RoboServe, AI Accountant, The Bar App).
// Only the pure rules live here: check Apple's signed token, trust only the email INSIDE that token (never an email
// the app sends), keep the optional name short, and give an account an internal address when Apple shares none.
// Each app keeps its own database steps (find, create or link the user, session, company).
// Plain JavaScript (with apple.d.ts beside it) because app servers run in plain Node. The server must have the
// "apple-signin-auth" package installed; it is loaded only when a token is checked.
import crypto from 'node:crypto';

// ".invalid" can never receive mail. An account with no Apple email is kept under an address made from the person's
// Apple ID. It identifies the account and is never shown to a person.
export const NO_EMAIL_DOMAIN = '@apple-id.invalid';

export const isNoEmail = (email) => String(email || '').toLowerCase().endsWith(NO_EMAIL_DOMAIN);

export const internalAppleEmail = (appleId) =>
  `${crypto.createHash('sha256').update(String(appleId)).digest('hex').slice(0, 32)}${NO_EMAIL_DOMAIN}`;

// What to show a person (or the platform owner) in place of an email address.
export const shownEmail = (email) => (isNoEmail(email) ? 'Signed in with Apple' : email);

// The optional name the app sent, trimmed and cut to 200 characters.
export const cleanAppleName = (name) => String(name || '').trim().slice(0, 200);

// Checks Apple's identity token. Accepts the app's bundle id and, when set, the web client id. Returns the Apple ID,
// the lower-case email from the signed token ('' when Apple left it out; a relay address is fine) and the audience.
// Throws when the token is not valid or has no Apple ID, so the caller answers "Apple sign-in failed".
export async function verifyAppleIdentity({ idToken, bundleId, webClientId }) {
  const { default: appleSignin } = await import('apple-signin-auth');
  const audience = [bundleId, webClientId].filter(Boolean);
  const claims = await appleSignin.verifyIdToken(idToken, { audience, ignoreExpiration: false });
  const appleId = String(claims.sub || '');
  if (!appleId) throw new Error('Apple token has no Apple ID');
  return { appleId, email: String(claims.email || '').trim().toLowerCase(), audience: String(claims.aud), claims };
}
