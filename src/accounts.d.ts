// Types for accounts.js (the shared account protection rule).
export declare const TEST_ACCOUNT_DOMAIN: 'robosouthla.com';
export declare function shouldAutoProtect(email: unknown): boolean;
export declare function protectionBlocksSelfDelete(email: unknown, isProtected: unknown): boolean;
