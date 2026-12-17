// Uploads live here, above the pages, so they keep going while the person moves around the app (the portal's pattern).
// After a reload the server still has the part that arrived: it is listed again, and choosing the same file carries on
// from there. A browser cannot reopen a file by itself.
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { uploadIdFor, uploadInChunks } from './uploadInChunks';

export type UploadJob = { key: string; name: string; size: number; percent: number; status: 'queued' | 'uploading' | 'failed' | 'stopped'; error: string };
type Fetcher = (path: string, init?: RequestInit) => Promise<Response>;
type Uploads = {
  jobs: UploadJob[];
  finished: number;
  addUpload: (file: File) => void;
  resume: (key: string, file: File) => void;
  retry: (key: string) => void;
  discard: (key: string) => void;
};

const UploadContext = createContext<Uploads | null>(null);
export const useUploads = () => {
  const value = useContext(UploadContext);
  if (!value) throw new Error('UploadProvider is missing');
  return value;
};

export function UploadProvider({ base, fetcher, enabled = true, onUploaded, onError, children }: {
  // Where the server's /unfinished, /status, /chunk and /partial routes live.
  base: string;
  // fetch that adds the sign-in.
  fetcher: Fetcher;
  // False for people who cannot upload, so nothing is asked of the server.
  enabled?: boolean;
  onUploaded?: (name: string, result: unknown) => void;
  onError?: (message: string) => void;
  children: ReactNode;
}) {
  const [jobs, setJobs] = useState<UploadJob[]>([]);
  const [finished, setFinished] = useState(0);
  const files = useRef(new Map<string, File>());
  const running = useRef<{ key: string; controller: AbortController } | null>(null);
  const callbacks = useRef({ fetcher, onUploaded, onError });
  callbacks.current = { fetcher, onUploaded, onError };

  const patch = useCallback((key: string, change: Partial<UploadJob>) => setJobs((list) => list.map((j) => (j.key === key ? { ...j, ...change } : j))), []);

  useEffect(() => {
    if (!enabled) return undefined;
    let current = true;
    callbacks.current.fetcher(`${base}/unfinished`)
      .then(async (res) => (res.ok ? (await res.json()).uploads as { uploadId: string; name: string; size: number; received: number }[] : []))
      .then((found) => {
        if (!current) return;
        setJobs((list) => [...list, ...found.filter((f) => !list.some((j) => j.key === f.uploadId)).map((f) => ({
          key: f.uploadId, name: f.name, size: f.size, percent: Math.floor((f.received / f.size) * 100), status: 'stopped' as const, error: '',
        }))]);
      })
      .catch(() => {});
    return () => { current = false; };
  }, [base, enabled]);

  // Leaving the signed-in app stops the running upload; the server keeps what arrived.
  useEffect(() => () => running.current?.controller.abort(), []);

  // One file at a time.
  useEffect(() => {
    if (running.current) return;
    const next = jobs.find((j) => j.status === 'queued');
    const file = next && files.current.get(next.key);
    if (!next || !file) return;
    const controller = new AbortController();
    running.current = { key: next.key, controller };
    patch(next.key, { status: 'uploading', error: '' });
    uploadInChunks(file, { base, uploadId: next.key, fetcher: (p, i) => callbacks.current.fetcher(p, i), signal: controller.signal, onProgress: (percent) => patch(next.key, { percent }) })
      .then((result) => {
        running.current = null;
        files.current.delete(next.key);
        setJobs((list) => list.filter((j) => j.key !== next.key));
        setFinished((n) => n + 1);
        callbacks.current.onUploaded?.(next.name, result);
      })
      .catch((e) => {
        running.current = null;
        if (controller.signal.aborted) {
          setJobs((list) => [...list]);
          return;
        }
        const message = e instanceof TypeError ? 'The connection dropped. Press Retry.' : (e as Error).message;
        patch(next.key, { status: 'failed', error: message });
        callbacks.current.onError?.(`${next.name}: ${message}`);
      });
  }, [jobs, base, patch]);

  const busy = jobs.some((j) => j.status === 'uploading' || j.status === 'queued');
  useEffect(() => {
    if (!busy) return undefined;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [busy]);

  const queue = useCallback((key: string, file: File) => {
    files.current.set(key, file);
    setJobs((list) => {
      const old = list.find((j) => j.key === key);
      if (old?.status === 'uploading') return list;
      const job: UploadJob = { key, name: file.name, size: file.size, percent: old?.percent || 0, status: 'queued', error: '' };
      return old ? list.map((j) => (j.key === key ? job : j)) : [...list, job];
    });
  }, []);

  const addUpload = useCallback((file: File) => {
    // The same file as an unfinished one carries on (matched by name and size: phones change a file's date).
    const unfinished = jobs.find((j) => j.name === file.name && j.size === file.size);
    if (unfinished) queue(unfinished.key, file);
    else void uploadIdFor(file).then((key) => queue(key, file));
  }, [jobs, queue]);

  const resume = useCallback((key: string, file: File) => {
    const job = jobs.find((j) => j.key === key);
    if (!job) return;
    if (job.name !== file.name || job.size !== file.size) {
      callbacks.current.onError?.(`That is a different file. Choose ${job.name} to carry on.`);
      return;
    }
    queue(key, file);
  }, [jobs, queue]);

  const retry = useCallback((key: string) => { if (files.current.has(key)) patch(key, { status: 'queued', error: '' }); }, [patch]);

  const discard = useCallback((key: string) => {
    files.current.delete(key);
    if (running.current?.key === key) running.current.controller.abort();
    setJobs((list) => list.filter((j) => j.key !== key));
    void callbacks.current.fetcher(`${base}/partial?uploadId=${encodeURIComponent(key)}`, { method: 'DELETE' }).catch(() => {});
  }, [base]);

  return <UploadContext.Provider value={{ jobs, finished, addUpload, resume, retry, discard }}>{children}</UploadContext.Provider>;
}
