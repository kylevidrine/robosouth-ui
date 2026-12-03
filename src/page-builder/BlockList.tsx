// Shared list of blocks for the block page builder. Viewing: the blocks one under another (tabs show their own nested
// lists). Editing: each block gets a bordered card with a drag grip (mouse, touch and keyboard), its type, a settings
// button and a delete button that asks "Delete this block?" first; tabs hold nested lists that are edited the same
// way; an Add block button sits under the list. Same on phone and desktop.
// Stock shadcn Button, Dialog and Tabs; drag and drop needs @dnd-kit/core, @dnd-kit/sortable and @dnd-kit/utilities.
import { useState } from 'react';
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Settings, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AddBlockDialog } from './AddBlockDialog';
import { BlockSettingsDialog } from './BlockSettingsDialog';
import { BlockView } from './BlockView';
import type { Block } from './pageBlocks';

export interface BlockListProps {
  blocks: Block[];
  editing: boolean;
  onChange: (blocks: Block[]) => void;
}

function SortableBlock({ block, editing, onChange, onDelete }: {
  block: Block;
  editing: boolean;
  onChange: (b: Block) => void;
  onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: block.id });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const body =
    block.type === 'tabs' ? (
      <Tabs defaultValue={block.tabs[0]?.id}>
        <TabsList>
          {block.tabs.map((t) => (
            <TabsTrigger key={t.id} value={t.id}>
              {t.title}
            </TabsTrigger>
          ))}
        </TabsList>
        {block.tabs.map((t, ti) => (
          <TabsContent key={t.id} value={t.id} className="pt-3">
            {/* every nested list has its own DndContext (inside BlockList) */}
            <BlockList
              blocks={t.blocks}
              editing={editing}
              onChange={(nested) => onChange({ ...block, tabs: block.tabs.map((x, i) => (i === ti ? { ...x, blocks: nested } : x)) })}
            />
          </TabsContent>
        ))}
      </Tabs>
    ) : (
      <BlockView block={block} />
    );

  if (!editing) return <div>{body}</div>;

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.6 : 1 }}
      className="flex flex-col gap-3 rounded-lg border p-3"
    >
      <div className="flex items-center gap-2">
        <span {...attributes} {...listeners} aria-label="Drag block" className="cursor-grab touch-none text-muted-foreground">
          <GripVertical className="size-4" />
        </span>
        <span className="flex-1 text-xs uppercase tracking-wide text-muted-foreground">{block.type}</span>
        <Button variant="ghost" size="icon-sm" aria-label="Block settings" onClick={() => setSettingsOpen(true)}>
          <Settings />
        </Button>
        <Button variant="ghost" size="icon-sm" aria-label="Delete block" onClick={() => setConfirmOpen(true)}>
          <Trash2 />
        </Button>
      </div>
      {body}
      <BlockSettingsDialog block={block} open={settingsOpen} onOpenChange={setSettingsOpen} onSave={onChange} />
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete this block?</DialogTitle>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>
              No
            </Button>
            <Button variant="destructive" onClick={onDelete}>
              Yes, delete
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function BlockList({ blocks, editing, onChange }: BlockListProps) {
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const ids = blocks.map((b) => b.id);

  function onDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const from = ids.indexOf(String(active.id));
    const to = ids.indexOf(String(over.id));
    if (from === -1 || to === -1) return;
    onChange(arrayMove(blocks, from, to));
  }

  return (
    <div className="flex flex-col gap-4">
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={ids} strategy={verticalListSortingStrategy}>
          {blocks.map((block) => (
            <SortableBlock
              key={block.id}
              block={block}
              editing={editing}
              onChange={(b) => onChange(blocks.map((x) => (x.id === b.id ? b : x)))}
              onDelete={() => onChange(blocks.filter((x) => x.id !== block.id))}
            />
          ))}
        </SortableContext>
      </DndContext>
      {editing && (
        <div>
          <AddBlockDialog onAdd={(b) => onChange([...blocks, b])} />
        </div>
      )}
    </div>
  );
}
