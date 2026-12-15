// Types for access-lock.js (the shared "may this account keep using the app" decision).
export declare const ACCESS_REQUIRED: 'access_required';

export type AccessServiceAnswer = {
  status: 'paid' | 'free' | 'expired';
  has_access: boolean;
  tier: string | null;
  subscription_tier: string | null;
  access_expires_at: string | null;
  days_left: number;
  stripe_checkout_enabled: boolean;
};

export type LockedAccount = {
  exempt: boolean;
  paid: boolean;
  tier?: string | null;
  askId: string | null;
  savedState: string;
  savedExpiresAt: string;
};

export type AccessDecision = {
  allowed: boolean;
  status: 'paid' | 'free' | 'expired' | 'none';
  tier: string | null;
  daysLeft: number;
  checkoutEnabled: boolean;
  expiresAt: string | null;
};

export declare function createAccessLock(hooks: {
  load: (key: string) => Promise<LockedAccount | null>;
  ask: (askId: string) => Promise<AccessServiceAnswer>;
  save: (key: string, answer: { state: string; expiresAt: string }) => Promise<void>;
  onError?: (...args: unknown[]) => void;
}): {
  accessFor: (key: string, options?: { fresh?: boolean }) => Promise<AccessDecision>;
  forget: (key: string) => void;
};
