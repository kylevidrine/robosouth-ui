// Shared block page data model: a page is an ordered list of blocks (plain JSON) saved as one setting per page through
// the app's settings adapter. Block types: text, links, button, embed, table and tabs (each tab holds its own blocks).
// No shadcn components.
import { newId } from '../kit/newId';
import { blocksKey, DEFAULT_MENU_KEYS } from '../menu/userSettings';

export type BlockType = 'text' | 'links' | 'button' | 'embed' | 'table' | 'tabs';

export interface TextBlock {
  id: string;
  type: 'text';
  title: string;
  body: string;
}
export interface LinksBlock {
  id: string;
  type: 'links';
  title: string;
  links: { label: string; url: string }[];
}
export interface ButtonBlock {
  id: string;
  type: 'button';
  label: string;
  url: string;
}
export interface EmbedBlock {
  id: string;
  type: 'embed';
  title: string;
  url: string;
  height: number;
}
// A table with columns the person defines (kept as plain text rows; shown through the shared LocalDataTable).
export interface TableBlock {
  id: string;
  type: 'table';
  title: string;
  columns: string[];
  rows: string[][];
}
export interface TabsBlock {
  id: string;
  type: 'tabs';
  tabs: { id: string; title: string; blocks: Block[] }[];
}

export type Block = TextBlock | LinksBlock | ButtonBlock | EmbedBlock | TableBlock | TabsBlock;

export const BLOCK_TYPES: { type: BlockType; label: string; hint: string }[] = [
  { type: 'text', label: 'Text', hint: 'A heading and a paragraph.' },
  { type: 'links', label: 'Links', hint: 'A list of links.' },
  { type: 'button', label: 'Button', hint: 'One button that opens a link.' },
  { type: 'embed', label: 'Embed', hint: 'Shows another web page inside this one.' },
  { type: 'table', label: 'Table', hint: 'A table with columns you choose.' },
  { type: 'tabs', label: 'Tabs', hint: 'Tabs that each hold their own blocks.' },
];

export function createBlock(type: BlockType): Block {
  const id = newId();
  switch (type) {
    case 'text':
      return { id, type, title: 'New text', body: '' };
    case 'links':
      return { id, type, title: 'Links', links: [] };
    case 'button':
      return { id, type, label: 'Open', url: '' };
    case 'embed':
      return { id, type, title: '', url: '', height: 400 };
    case 'table':
      return { id, type, title: 'Table', columns: ['Name', 'Notes'], rows: [] };
    case 'tabs':
      return {
        id,
        type,
        tabs: [
          { id: newId(), title: 'Tab 1', blocks: [] },
          { id: newId(), title: 'Tab 2', blocks: [] },
        ],
      };
  }
}

// Only web links are opened or embedded.
export function safeUrl(url: string): string | null {
  try {
    const u = new URL(url);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.toString() : null;
  } catch {
    return null;
  }
}

// A page's blocks from the saved settings. Nothing saved = no blocks.
export function loadBlocks(saved: Record<string, unknown>, pageId: string, keyPrefix: string = DEFAULT_MENU_KEYS.pageBlocksPrefix): Block[] {
  const key = blocksKey(pageId, keyPrefix);
  return key in saved ? (saved[key] as Block[]) : [];
}

// Saves go through one queue so they always land in the order they were made, even if a save is slow.
let queue: Promise<unknown> = Promise.resolve();
export function saveBlocks(
  save: (key: string, value: unknown) => Promise<void>,
  pageId: string,
  blocks: Block[],
  keyPrefix: string = DEFAULT_MENU_KEYS.pageBlocksPrefix,
): Promise<void> {
  const job = queue.then(() => save(blocksKey(pageId, keyPrefix), blocks));
  queue = job.catch(() => undefined); // a failed save must not block the next one
  return job;
}
