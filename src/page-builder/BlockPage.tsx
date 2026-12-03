// Shared block page: the page's blocks with an "Edit layout" / "Done editing" toggle at the top right. Every change
// is saved straight away through the app's settings adapter (UserSettingsProvider from '@robosouth/ui/menu'), in
// order, and a failed save shows "Not saved: <reason>". Empty and not editing: a short hint. Same on phone and
// desktop. canEdit false (not the admin): no Edit layout button and no hint, only the blocks. Stock shadcn Button,
// plus BlockList's components.
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { saveMessage, useUserSettings } from '../menu/userSettings';
import { BlockList } from './BlockList';
import { loadBlocks, saveBlocks, type Block } from './pageBlocks';

export interface BlockPageProps {
  pageId: string;
  keyPrefix?: string; // setting name prefix for this page's blocks; default matches the menu's default keys
  emptyText?: string;
  canEdit: boolean; // only the admin may change the layout
}

export function BlockPage({ pageId, keyPrefix, emptyText = 'No blocks yet. Choose Edit layout to add some.', canEdit }: BlockPageProps) {
  const { settings, save } = useUserSettings();
  const [blocks, setBlocks] = useState<Block[]>(() => loadBlocks(settings, pageId, keyPrefix));
  const [editing, setEditing] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  function change(next: Block[]) {
    setBlocks(next);
    setSaveError(null);
    saveBlocks(save, pageId, next, keyPrefix).catch((e: unknown) => setSaveError(saveMessage(e)));
  }

  return (
    <div className="flex flex-col gap-4">
      {canEdit && (
        <div className="flex items-center justify-end">
          <Button variant={editing ? 'default' : 'outline'} size="sm" onClick={() => setEditing(!editing)}>
            {editing ? 'Done editing' : 'Edit layout'}
          </Button>
        </div>
      )}
      {saveError && <p className="text-sm text-destructive">Not saved: {saveError}</p>}
      {canEdit && blocks.length === 0 && !editing && <p className="text-sm text-muted-foreground">{emptyText}</p>}
      <BlockList blocks={blocks} editing={canEdit && editing} onChange={change} />
    </div>
  );
}
