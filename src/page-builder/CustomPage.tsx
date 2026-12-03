// Shared pages built from blocks: CustomPage is a user-made page (its menu name as the heading, then its blocks) and
// BlockHomePage is a Home page made of blocks (the app passes the heading; its blocks are saved under the page id
// "home" unless another is given). Same on phone and desktop. No shadcn components beyond BlockPage's.
import { BlockPage } from './BlockPage';

export function CustomPage({ pageId, title, keyPrefix, canEdit }: { pageId: string; title: string; keyPrefix?: string; canEdit: boolean }) {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <BlockPage pageId={pageId} keyPrefix={keyPrefix} canEdit={canEdit} />
    </div>
  );
}

export function BlockHomePage({ title, pageId = 'home', keyPrefix, canEdit }: { title: string; pageId?: string; keyPrefix?: string; canEdit: boolean }) {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <BlockPage pageId={pageId} keyPrefix={keyPrefix} canEdit={canEdit} />
    </div>
  );
}
