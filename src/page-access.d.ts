import type { Express, RequestHandler } from 'express';

export type PageAccess = 'everyone' | 'admin';
export function pageAccess(data: unknown): PageAccess;
export function withPageAccess<T>(data: T, access: unknown): T;
export function hidePagesFromMenu<T>(headerData: T, slugs: string[]): T;
export function registerPageAccess(app: Express, options: {
  base: string;
  requireEditor: RequestHandler;
  loadPage: (slug: string) => Promise<unknown | null>;
  savePage: (slug: string, data: unknown) => Promise<void>;
}): void;
