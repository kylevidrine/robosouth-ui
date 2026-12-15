// Decides whether an account may keep using an app, the same way in every RoboSouth LA app.
// The shared access service (client portal) keeps each account's days of free access and its paid state; an app adds its
// own grants (an administrator, a protected account, a paid plan) and only supplies its own data calls:
//   load(key)           the account the key stands for: { exempt, paid, tier, askId, savedState, savedExpiresAt }, or null when
//                       there is no such account. exempt: always allowed. paid: the app's own paid flag. askId: what the shared
//                       service knows the person as (their email). savedState / savedExpiresAt: the last answer kept on the account.
//   ask(askId)          the shared service's sign-in answer: { status, has_access, tier, subscription_tier, access_expires_at,
//                       days_left, stripe_checkout_enabled }. Throws when the service cannot be reached.
//   save(key, answer)   keeps { state, expiresAt } on the account (best effort).
// When the service cannot be reached nobody who had access is locked out: the saved answer is used (paid, or the saved end
// date is still ahead), and an account the service has never answered for is let in.
// Plain JavaScript (with access-lock.d.ts beside it) on purpose: several app servers run in plain Node.

export const ACCESS_REQUIRED = 'access_required';

const GOOD_FOR_MS = 60 * 1000;
const FAILED_FOR_MS = 15 * 1000;
const DAY_MS = 86400000;

export function createAccessLock({ load, ask, save, onError = console.error }) {
  const cache = new Map();
  const pending = new Map();

  async function answerFor(askId, fresh) {
    const hit = cache.get(askId);
    if (!fresh && hit && hit.until > Date.now()) return hit.answer;
    let answer = null;
    try {
      answer = await ask(askId);
    } catch (e) {
      onError('Access service unreachable:', e?.message || e);
    }
    cache.set(askId, { until: Date.now() + (answer ? GOOD_FOR_MS : FAILED_FOR_MS), answer });
    return answer;
  }

  async function check(key, fresh) {
    const account = await load(key);
    const none = { allowed: false, status: 'none', tier: null, daysLeft: 0, checkoutEnabled: false, expiresAt: null };
    if (!account) return none;
    if (account.exempt) return { allowed: true, status: 'paid', tier: account.tier ?? null, daysLeft: 0, checkoutEnabled: false, expiresAt: null };
    if (account.paid) return { allowed: true, status: 'paid', tier: account.tier ?? null, daysLeft: 0, checkoutEnabled: false, expiresAt: null };
    if (!account.askId) return none;

    const answer = await answerFor(account.askId, fresh);
    if (answer) {
      const expires = answer.access_expires_at || '';
      if (account.savedState !== answer.status || (account.savedExpiresAt || '') !== expires) {
        try {
          await save(key, { state: answer.status, expiresAt: expires });
        } catch (e) {
          onError('Could not save the access answer:', e?.message || e);
        }
      }
      return {
        allowed: Boolean(answer.has_access),
        status: answer.status,
        tier: answer.status === 'paid' ? answer.subscription_tier : answer.tier,
        daysLeft: answer.days_left || 0,
        checkoutEnabled: Boolean(answer.stripe_checkout_enabled),
        expiresAt: answer.access_expires_at || null,
      };
    }

    // No answer from the service: the last one saved on the account is used.
    const base = { tier: null, checkoutEnabled: true, expiresAt: account.savedExpiresAt || null };
    if (!account.savedState) return { ...base, allowed: true, status: 'free', daysLeft: 0 };
    if (account.savedState === 'paid') return { ...base, allowed: true, status: 'paid', daysLeft: 0 };
    const left = (Date.parse(account.savedExpiresAt || '') || 0) - Date.now();
    return left > 0
      ? { ...base, allowed: true, status: 'free', daysLeft: Math.ceil(left / DAY_MS) }
      : { ...base, allowed: false, status: 'expired', daysLeft: 0 };
  }

  // Requests for the same account that arrive together share one check.
  function accessFor(key, { fresh = false } = {}) {
    const running = pending.get(key);
    if (running && !fresh) return running;
    const run = check(key, fresh).finally(() => { if (pending.get(key) === run) pending.delete(key); });
    pending.set(key, run);
    return run;
  }

  return { accessFor, forget: (key) => { pending.delete(key); } };
}
