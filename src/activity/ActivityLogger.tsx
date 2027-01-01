// Logs each page a visitor sees and starts the screen listening. Shows nothing, on phone or desktop. The site puts it
// inside its router and passes the current address as pageKey.
import { useEffect } from 'react';
import type { ActivityTracker } from './createActivityTracker';

export function ActivityLogger({ tracker, pageKey }: { tracker: ActivityTracker; pageKey: string }) {
  useEffect(() => {
    tracker.watchScreen();
    tracker.trackPage(pageKey);
  }, [tracker, pageKey]);
  return null;
}
