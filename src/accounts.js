// Account protection rule shared by every RoboSouth LA app's server (and its web app if needed).
// Kyle's own test accounts always use an @robosouthla.com email. Every other email belongs to a real person, so that
// account is marked Protected the moment it is created and can never be removed by an admin delete, a bulk delete or a
// cleanup. The person can still delete their own account from inside the app (Apple requires that).
// This file is plain JavaScript (with accounts.d.ts beside it) on purpose: several app servers run in plain Node, which
// cannot load TypeScript from a package.

export const TEST_ACCOUNT_DOMAIN = 'robosouthla.com';

// True when the email is not an @robosouthla.com address (trimmed, any letter case). An empty or malformed email counts
// as a real person, so it is protected too. Apple's hidden relay addresses are real people and are protected.
export function shouldAutoProtect(email) {
  const e = String(email ?? '').trim().toLowerCase();
  const at = e.lastIndexOf('@');
  if (at < 0) return true;
  return e.slice(at + 1) !== TEST_ACCOUNT_DOMAIN;
}

// The person's own "delete my account" is refused only for an @robosouthla.com account someone protected by hand
// (the app store reviewer logins). A real person's automatic protection never blocks deleting their own account.
export function protectionBlocksSelfDelete(email, isProtected) {
  return !!isProtected && !shouldAutoProtect(email);
}
