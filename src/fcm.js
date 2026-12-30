// Android notifications through Google's Firebase Cloud Messaging, the part every RoboSouth LA app server can share.
// Server only. Plain JavaScript (with fcm.d.ts beside it) because app servers run in plain Node. No dependencies.
// The caller passes the Firebase service account file, base64 encoded, from its own server setting.
// A phone that no longer exists is reported with statusCode 404 so the app can forget that device.
import crypto from 'node:crypto';

const b64url = (value) => Buffer.from(value).toString('base64url');

export function createFcmSender(serviceAccountBase64) {
  const account = JSON.parse(Buffer.from(serviceAccountBase64, 'base64').toString('utf8'));
  let cached = null;

  const accessToken = async () => {
    const now = Math.floor(Date.now() / 1000);
    if (cached && cached.expires > now + 60) return cached.token;
    const unsigned = `${b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))}.${b64url(JSON.stringify({
      iss: account.client_email,
      scope: 'https://www.googleapis.com/auth/firebase.messaging',
      aud: account.token_uri,
      iat: now,
      exp: now + 3600,
    }))}`;
    const signature = crypto.sign('RSA-SHA256', Buffer.from(unsigned), account.private_key).toString('base64url');
    const res = await fetch(account.token_uri, {
      method: 'POST',
      body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${unsigned}.${signature}` }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error_description || data.error || 'Notification service sign-in failed');
    cached = { token: data.access_token, expires: now + data.expires_in };
    return cached.token;
  };

  return async ({ token, title, body }) => {
    const res = await fetch(`https://fcm.googleapis.com/v1/projects/${account.project_id}/messages:send`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${await accessToken()}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: { token, notification: { title, body }, android: { priority: 'HIGH' } } }),
    });
    if (res.ok) return;
    const data = await res.json().catch(() => ({}));
    const error = new Error(data.error?.message || `Notification failed (${res.status})`);
    if (data.error?.details?.some((d) => d.errorCode === 'UNREGISTERED')) error.statusCode = 404;
    throw error;
  };
}
