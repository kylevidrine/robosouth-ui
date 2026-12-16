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

// Accounts an admin can only delete after typing the email address: the app store reviewer logins and Kyle's own.
// This is an extra stop on top of Protected, not a ban. A person's own "delete my account" does not use it.
export const SPECIAL_ACCOUNT_EMAILS = [
  'applereview@robosouthla.com',
  'androidreview@robosouthla.com',
  'googlereview@robosouthla.com',
  'kylemvidrine@gmail.com',
  'kylevidrine@me.com',
  'kylevidrine@robosouthla.com',
];

const clean = (v) => String(v ?? '').trim().toLowerCase();

export function isSpecialAccount(email) {
  return SPECIAL_ACCOUNT_EMAILS.includes(clean(email));
}

// True when the delete may go ahead: the account is not special, or the typed text is its email address.
export function specialDeleteConfirmed(email, typed) {
  return !isSpecialAccount(email) || clean(typed) === clean(email);
}

// Deleting your own account when people can own companies (shared rule, apps without companies never use it).
// companies: one entry per company the person belongs to: { id, name, ownerId, protected, otherMemberEmails }
// (otherMemberEmails = the other real members, not hidden platform logins). The OWNER's delete removes the whole company,
// whoever else is in it. A non-owner's delete removes only that person and leaves the company untouched. A protected
// company the person owns blocks the delete (403) before anything changes, and so does a reviewer or owner login among
// the other members (409), because the company delete would need its email typed.
// Returns [{ company, deleteCompany }] or throws an Error with a status.
export function planAccountDelete(userId, companies) {
  return companies.map((company) => {
    if (company.ownerId !== userId) return { company, deleteCompany: false };
    if (company.protected) {
      throw Object.assign(new Error(`${company.name} is a protected company and cannot be deleted, so your account cannot be deleted either.`), { status: 403 });
    }
    const special = (company.otherMemberEmails || []).find((e) => isSpecialAccount(e));
    if (special) {
      throw Object.assign(new Error(`${company.name} has a protected team login (${special}). Remove it from the Team page first, then delete your account.`), { status: 409 });
    }
    return { company, deleteCompany: true };
  });
}
