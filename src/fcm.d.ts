// Types for fcm.js (the shared Android notification sender).
export declare function createFcmSender(serviceAccountBase64: string): (message: { token: string; title: string; body: string }) => Promise<void>;
