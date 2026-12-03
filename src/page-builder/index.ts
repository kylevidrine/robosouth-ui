// The in-app block page builder (moved from Robo Marketing): pages made of text, links, button, embed, table and tabs
// blocks, with Edit layout, drag reorder, nested tabs, a settings dialog per block and a delete confirm. Saved through
// the app's settings adapter, so wrap the app in UserSettingsProvider from '@robosouth/ui/menu'. Imported as
// '@robosouth/ui/page-builder'. This is separate from the website editor ('@robosouth/ui/editor', Puck).
// The app needs @dnd-kit/core, @dnd-kit/sortable, @dnd-kit/utilities and these shadcn components: badge, button,
// dialog, input, pagination, select, skeleton, table, tabs, textarea.
export { BLOCK_TYPES, createBlock, safeUrl, loadBlocks, saveBlocks } from './pageBlocks';
export type { Block, BlockType, TextBlock, LinksBlock, ButtonBlock, EmbedBlock, TableBlock, TabsBlock } from './pageBlocks';
export { BlockView } from './BlockView';
export { AddBlockDialog } from './AddBlockDialog';
export { BlockSettingsDialog } from './BlockSettingsDialog';
export { BlockList } from './BlockList';
export type { BlockListProps } from './BlockList';
export { BlockPage } from './BlockPage';
export type { BlockPageProps } from './BlockPage';
export { CustomPage, BlockHomePage } from './CustomPage';
