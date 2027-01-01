// Types for the server entry points that let an automation add products and set their order (automation.js).
export interface AutomationProduct {
  id: string; name: string; description: string; price: number;
  choices: { name: string; price: number }[]; colors: string[];
  imageId: string | null; imageUrl: string | null; active: boolean; sortOrder: number;
  number?: string;
}
// One entry of what POST /api/automation/products/order takes, as { order: AutomationOrderEntry[] }. No position: after the numbered ones.
export interface AutomationOrderEntry { id: string; position?: number | null }
export function registerAutomationProducts(app: any, options: { db: () => any; requireEditor: any; syncStripe: ((product: AutomationProduct, previous?: AutomationProduct) => Promise<unknown>) | null; stock?: import('./stock').Stock }): void;
