// Types for accounts.js (the shared account protection rule).
export declare const TEST_ACCOUNT_DOMAIN: 'robosouthla.com';
export declare function shouldAutoProtect(email: unknown): boolean;
export declare function protectionBlocksSelfDelete(email: unknown, isProtected: unknown): boolean;
export declare const SPECIAL_ACCOUNT_EMAILS: string[];
export declare function isSpecialAccount(email: unknown): boolean;
export declare function specialDeleteConfirmed(email: unknown, typed: unknown): boolean;
export interface AccountDeleteCompany { id: string; name: string; ownerId: string; protected: boolean; otherMemberEmails: string[]; }
export declare function planAccountDelete<T extends AccountDeleteCompany>(userId: string, companies: T[]): { company: T; deleteCompany: boolean }[];
