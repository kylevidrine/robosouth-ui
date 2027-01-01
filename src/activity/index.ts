// The browser side of the site activity log. Imported as '@robosouth/ui/activity'; needs no shadcn components. A site
// that does not import it logs nothing. The cart listener is '@robosouth/ui/activity-cart', the screen '@robosouth/ui/logs'.
export { createActivityTracker } from './createActivityTracker';
export type { ActivityTracker, ActivityTrackerOptions, ActivityDetails } from './createActivityTracker';
export { ActivityLogger } from './ActivityLogger';
