// Types for the server side of inventory counts (stock.js).
export interface StockLine { number?: string | null; qty: number }
export interface Stock {
  counts(): Promise<Map<string, number>>;
  coverage(lines: StockLine[]): Promise<'all' | 'some' | ''>;
  save(entries: { number: string; quantity: number | null }[]): Promise<number>;
  sold(paymentId: string, lines: StockLine[]): Promise<void>;
}
export function stockLines(items: string): { number: string; qty: number }[];
export function createStock(options: { db: () => any; sell: (items: { number: string; qty: number }[]) => Promise<Record<string, number>> }): Stock;
