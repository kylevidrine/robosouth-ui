// Types for the server entry point that lets an automation add products (automation.js).
export interface AutomationProduct {
  id: string; name: string; description: string; price: number;
  choices: { name: string; price: number }[]; colors: string[];
  imageId: string | null; imageUrl: string | null; active: boolean; sortOrder: number;
}
export function registerAutomationProducts(app: any, options: { db: () => any; requireEditor: any; syncStripe: ((product: AutomationProduct) => Promise<unknown>) | null }): void;
