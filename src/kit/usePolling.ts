// Shared polling hook: runs a refresh on a timer while the page is mounted and the browser tab is visible (same on
// phone and desktop; a hidden tab or a locked phone stops the timer, coming back refreshes if it is due).
// A failure doubles the wait (up to maxBackoffMs); a rate-limit failure pauses for rateLimitPauseMs; a success goes back
// to intervalMs. Never overlaps two runs. `restart()` makes the next run a full interval from now (use it after a save).
// No shadcn components.
import { useCallback, useEffect, useRef } from 'react';

export interface PollingOptions {
  enabled: boolean;
  run: () => Promise<void>; // the refresh; throw on failure
  skip?: () => boolean; // true while something else is busy (a save, an open dialog)
  intervalMs?: number;
  maxBackoffMs?: number;
  rateLimitPauseMs?: number;
}

// Meta's rate-limit error codes; any error whose message mentions a rate limit counts too.
const RATE_LIMIT_CODES = [4, 17, 32, 613];

export function isRateLimit(e: unknown): boolean {
  const code = (e as { code?: unknown } | null)?.code;
  if (typeof code === 'number' && RATE_LIMIT_CODES.includes(code)) return true;
  const text = e instanceof Error ? e.message : '';
  return /rate limit|too many calls/i.test(text);
}

export function usePolling({ enabled, run, skip, intervalMs = 30_000, maxBackoffMs = 300_000, rateLimitPauseMs = 300_000 }: PollingOptions) {
  const runRef = useRef(run);
  const skipRef = useRef(skip);
  runRef.current = run;
  skipRef.current = skip;
  const restartRef = useRef<() => void>(() => {});

  useEffect(() => {
    if (!enabled) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let delay = intervalMs;
    let last = Date.now(); // the page's own load counts as the first refresh
    let blockedUntil = 0;
    let running = false;
    let stopped = false;

    const clear = () => {
      if (timer) clearTimeout(timer);
      timer = undefined;
    };
    const schedule = (ms: number) => {
      clear();
      if (!stopped) timer = setTimeout(tick, ms);
    };

    async function tick() {
      timer = undefined;
      if (stopped || document.visibilityState !== 'visible') return; // the visibility handler starts it again
      if (running || skipRef.current?.()) {
        schedule(intervalMs);
        return;
      }
      running = true;
      try {
        await runRef.current();
        delay = intervalMs;
      } catch (e) {
        if (isRateLimit(e)) {
          delay = rateLimitPauseMs;
          blockedUntil = Date.now() + rateLimitPauseMs;
        } else {
          delay = Math.min(delay * 2, maxBackoffMs);
        }
      } finally {
        running = false;
        last = Date.now();
        schedule(delay);
      }
    }

    function onVisibility() {
      if (document.visibilityState !== 'visible') {
        clear();
        return;
      }
      const age = Date.now() - last;
      if (Date.now() < blockedUntil) schedule(blockedUntil - Date.now());
      else if (age >= intervalMs) void tick();
      else schedule(Math.max(delay - age, 0));
    }

    restartRef.current = () => {
      last = Date.now();
      delay = intervalMs;
      blockedUntil = 0;
      if (document.visibilityState === 'visible') schedule(intervalMs);
    };

    document.addEventListener('visibilitychange', onVisibility);
    if (document.visibilityState === 'visible') schedule(intervalMs);
    return () => {
      stopped = true;
      clear();
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [enabled, intervalMs, maxBackoffMs, rateLimitPauseMs]);

  return { restart: useCallback(() => restartRef.current(), []) };
}
