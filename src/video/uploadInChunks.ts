// Resumable chunked upload, matching the server's /status and /chunk routes. Passing the id of an unfinished upload (or
// choosing the same file again) carries on from what the server already has.
type Fetcher = (path: string, init?: RequestInit) => Promise<Response>;

const CHUNK = 8 * 1024 * 1024;

export async function uploadIdFor(file: File) {
  const data = new TextEncoder().encode(`${file.name}|${file.size}|${file.lastModified}`);
  if (globalThis.crypto?.subtle) {
    const hash = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('').slice(0, 40);
  }
  // Plain http (not localhost) has no crypto.subtle.
  let h = 0;
  for (const b of data) h = (Math.imul(h, 31) + b) >>> 0;
  return `${h.toString(16)}-${file.size}`;
}

export async function uploadInChunks<T = unknown>(file: File, { base, fetcher, onProgress, signal, uploadId }: { base: string; fetcher: Fetcher; onProgress?: (percent: number) => void; signal?: AbortSignal; uploadId?: string }): Promise<T> {
  const id = uploadId || await uploadIdFor(file);
  const fail = async (res: Response) => new Error((await res.json().catch(() => ({}))).error || 'The upload could not be saved. Please try again.');
  const status = await fetcher(`${base}/status?uploadId=${id}`, { signal });
  if (!status.ok) throw await fail(status);
  const first = await status.json();
  if (first.complete) return first as T;
  let offset = Number(first.received) || 0;
  let tries = 0;
  for (;;) {
    onProgress?.(Math.floor((offset / file.size) * 100));
    let res: Response;
    try {
      res = await fetcher(`${base}/chunk`, {
        method: 'POST',
        signal,
        headers: {
          'Content-Type': 'application/octet-stream',
          'x-upload-id': id,
          'x-file-name-encoded': encodeURIComponent(file.name),
          'x-upload-offset': String(offset),
          'x-upload-total': String(file.size),
        },
        body: file.slice(offset, offset + CHUNK),
      });
    } catch (e) {
      if (signal?.aborted || ++tries > 3) throw e;
      await new Promise((r) => setTimeout(r, 2000 * tries));
      continue;
    }
    const body = await res.clone().json().catch(() => ({}));
    // 409: the server has a different amount on disk, carry on from there.
    if (res.status === 409 && typeof body.received === 'number') { offset = body.received; continue; }
    if (!res.ok) throw await fail(res);
    tries = 0;
    if (body.complete) { onProgress?.(100); return body as T; }
    offset = body.received;
  }
}
