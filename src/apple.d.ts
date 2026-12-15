// Types for apple.js (the shared Sign in with Apple server rules).
export declare const NO_EMAIL_DOMAIN: '@apple-id.invalid';
export declare function isNoEmail(email: unknown): boolean;
export declare function internalAppleEmail(appleId: string): string;
export declare function shownEmail<T>(email: T): T | 'Signed in with Apple';
export declare function cleanAppleName(name: unknown): string;
export declare function verifyAppleIdentity(args: { idToken: string; bundleId: string; webClientId?: string | null }): Promise<{ appleId: string; email: string; audience: string; claims: Record<string, unknown> }>;
