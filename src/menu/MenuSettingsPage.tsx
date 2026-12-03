// Shared Menu Settings page: one card row per menu item, grouped under the menu's headings. Drag the grip to reorder
// within a group (mouse, touch and keyboard), rename in place (Enter saves, Escape cancels), Reset name after a
// rename, delete a user-made page, and a show/hide switch per item (pinned items say "Always on"). Above the list: a
// "start with the left menu expanded" switch and an Add page button (opens the shared AddEditDialog). One column,
// max-w-xl, so it reads the same on a phone and on desktop. Wording comes from props (defaults below).
// Stock shadcn Button, Input, Label, Switch and Dialog; drag and drop needs @dnd-kit/core, @dnd-kit/sortable and
// @dnd-kit/utilities in the app.
import { useState, type ReactNode } from 'react';
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { AddEditDialog } from '../kit/AddEditDialog';
import { customPageId, type MenuGroup, type MenuNavItem } from './menuModel';
import type { MenuState } from './useMenuState';

function RowBody({ item, menu, grip }: { item: MenuNavItem; menu: MenuState; grip?: ReactNode }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(item.label);
  const [error, setError] = useState<string | null>(null);
  const pinned = menu.pinnedLast.includes(item.id);
  const renamed = item.label !== item.defaultLabel;
  const pageId = customPageId(item.id);

  function commit() {
    const problem = menu.rename(item.id, draft);
    setError(problem);
    if (!problem) setEditing(false);
  }

  return (
    <div className="flex flex-col gap-1 rounded-lg border bg-card px-3 py-2 text-card-foreground">
      <div className="flex items-center gap-2">
        {pinned ? <span className="w-4" /> : grip}
        {editing ? (
          <Input
            autoFocus
            value={draft}
            aria-label="Menu item name"
            className="h-8 flex-1"
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commit();
              if (e.key === 'Escape') {
                setEditing(false);
                setError(null);
              }
            }}
          />
        ) : (
          <span className="flex-1 truncate font-medium">{item.label}</span>
        )}
        {editing ? (
          <Button size="sm" onClick={commit}>
            Save
          </Button>
        ) : (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Rename ${item.label}`}
            onClick={() => {
              setDraft(item.label);
              setEditing(true);
            }}
          >
            <Pencil />
          </Button>
        )}
        {renamed && !editing && (
          <Button variant="ghost" size="icon-sm" aria-label={`Reset name of ${item.label}`} onClick={() => menu.resetName(item.id)}>
            <RotateCcw />
          </Button>
        )}
        {pageId && (
          <Button variant="ghost" size="icon-sm" aria-label={`Delete ${item.label}`} onClick={() => menu.removePage(pageId)}>
            <Trash2 />
          </Button>
        )}
        {pinned || !item.setting ? (
          <span className="w-10 text-right text-xs text-muted-foreground">Always on</span>
        ) : (
          <Switch
            aria-label={`Show ${item.label}`}
            checked={menu.settings[item.setting] !== false}
            onCheckedChange={(on) => menu.setVisible(item.setting!, on)}
          />
        )}
      </div>
      {error && <p className="pl-6 text-sm text-destructive">{error}</p>}
    </div>
  );
}

function SortableRow({ item, menu }: { item: MenuNavItem; menu: MenuState }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.6 : 1 }}>
      <RowBody
        item={item}
        menu={menu}
        grip={
          <span {...attributes} {...listeners} aria-label={`Drag ${item.label}`} className="cursor-grab touch-none text-muted-foreground">
            <GripVertical className="size-4" />
          </span>
        }
      />
    </div>
  );
}

function GroupList({ group, menu }: { group: MenuGroup; menu: MenuState }) {
  const movable = group.items.filter((i) => !menu.pinnedLast.includes(i.id));
  const pinned = group.items.filter((i) => menu.pinnedLast.includes(i.id));
  const ids = movable.map((i) => i.id);
  // Each list gets its own DndContext, placed outside the rows.
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function onDragEnd(e: DragEndEvent) {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const from = ids.indexOf(String(active.id));
    const to = ids.indexOf(String(over.id));
    if (from === -1 || to === -1) return;
    menu.reorder(group.id, arrayMove(ids, from, to));
  }

  return (
    <section className="flex flex-col gap-2">
      {group.label && <h2 className="text-sm font-medium text-muted-foreground">{group.label}</h2>}
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={ids} strategy={verticalListSortingStrategy}>
          {movable.map((item) => (
            <SortableRow key={item.id} item={item} menu={menu} />
          ))}
        </SortableContext>
      </DndContext>
      {pinned.map((item) => (
        <RowBody key={item.id} item={item} menu={menu} />
      ))}
    </section>
  );
}

export interface MenuSettingsPageProps {
  menu: MenuState;
  title?: string;
  description?: string;
  startExpandedLabel?: string;
  startExpandedHint?: string;
  addPageLabel?: string;
}

export function MenuSettingsPage({
  menu,
  title = 'Menu Settings',
  description = 'Drag to reorder, rename, or turn menu items on and off.',
  startExpandedLabel = 'Start with the left menu expanded',
  startExpandedHint = 'When on, the left menu is open every time the app loads. When off, it starts collapsed to icons.',
  addPageLabel = 'Add page',
}: MenuSettingsPageProps) {
  const [adding, setAdding] = useState(false);
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{title}</h1>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {menu.saveError && <p className="text-sm text-destructive">Not saved: {menu.saveError}</p>}
      <div className="flex items-center justify-between gap-4 rounded-lg border bg-card px-3 py-3 text-card-foreground">
        <div className="flex flex-col gap-1">
          <Label htmlFor="menu-start-expanded" className="font-medium">
            {startExpandedLabel}
          </Label>
          <p className="text-sm text-muted-foreground">{startExpandedHint}</p>
        </div>
        <Switch id="menu-start-expanded" checked={menu.startExpanded} onCheckedChange={menu.setStartExpanded} />
      </div>
      <div>
        <Button onClick={() => setAdding(true)}>
          <Plus /> {addPageLabel}
        </Button>
      </div>
      {menu.groups.map((group) => (
        <GroupList key={group.id} group={group} menu={menu} />
      ))}
      <AddEditDialog
        open={adding}
        onOpenChange={setAdding}
        title={addPageLabel}
        fields={[{ key: 'title', label: 'Page name', placeholder: 'For example: Links' }]}
        initial={null}
        onSave={(v) => {
          const problem = menu.addPage(v.title);
          if (problem) throw new Error(problem);
        }}
      />
    </div>
  );
}
