// Unique id that also works on plain http pages (crypto.randomUUID only exists on https and localhost), so a
// phone opening the app over the local network still gets ids. No shadcn components.
export function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}
