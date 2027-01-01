// Types for the server side of the site activity log (activityLog.js).
export interface ActivityLog {
  log: (entry: Record<string, unknown>) => void;
  sentToPayment: (req: any, orderId: string, amount: number, delivery: string) => void;
  paid: (orderId: string, mode: string) => void;
}
export function createActivityLog(options: { db: () => any; ordersCollection: string }): ActivityLog;
export function registerActivityLog(app: any, options: { log: ActivityLog['log']; bodyParser: any }): void;
export function activityPage(db: () => any, search: string, page: number, perPage: number): Promise<{ rows: any[]; total: number }>;
export function registerActivityPage(app: any, options: { db: () => any; requireEditor: any }): void;
