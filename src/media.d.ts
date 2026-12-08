// Types for the server picture library (media.js).
export interface StrapiFile {
  id: number; documentId?: string; name: string; mime: string; url: string;
  formats?: Record<string, { url: string } | undefined> | null;
}
export interface SiteImage { id: string; name: string; url: string; thumbnailUrl: string }
export class MediaFolderError extends Error {}
export function siteMediaFolderId(): Promise<number>;
export function siteImages(): Promise<StrapiFile[]>;
export function uploadSiteImage(buffer: Uint8Array, name: string, type: string): Promise<StrapiFile[]>;
export function deleteSiteImage(id: number): Promise<boolean>;
export function toImage(file: StrapiFile): SiteImage;
export function registerSiteMedia(app: any, options: { express: any; base: string; requireEditor: any; notSetUpMessage?: string }): void;
