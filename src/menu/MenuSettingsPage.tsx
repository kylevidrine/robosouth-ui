// Shared Menu Settings page: one card row per menu item, grouped under the menu's headings. Drag the grip to reorder
// within a group (mouse, touch and keyboard), rename in place (Enter saves, Escape cancels), Reset name after a
// rename, delete a user-made page, and a show/hide switch per item (pinned items say "Always on"). Above the list: a
// "start with the left menu expanded" switch and an Add page button (opens the shared AddEditDialog). One column,
// max-w-xl, so it reads the same on a phone and on desktop. Wording comes from props (defaults below).
// Optional, off unless asked for: `manageHeadings` (move a heading up or down, rename it, switch it off, and a
// "Move to" drop-down on every item, full width on a phone), `pageChoices` (Add page then picks one of the app's own
// pages, a menu name and a heading), `renderItemExtra`, `confirmRemove` and `showStartExpanded={false}`.
// Stock shadcn AlertDialog, Badge, Button, Input, Label, Select, Switch and Dialog; drag and drop needs
// @dnd-kit/core, @dnd-kit/sortable and @dnd-kit/utilities in the app.
import { useState, type ReactNode } from 'react';
import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ArrowDown, ArrowUp, GripVertical, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { AddEditDialog } from '../kit/AddEditDialog';
import { customPageId, type MenuGroup, type MenuNavItem } from './menuModel';
import type { MenuState } from './useMenuState';

export interface MenuPageChoice {
  value: string; // the app's own name for the page
  label: string;
  publicOnly?: boolean; // may not go under an admin-only heading
}

interface RowOptions {
  manageHeadings?: boolean;
  renderItemExtra?: (item: MenuNavItem) => ReactNode;
  onRemove?: (pageId: string, label: string) => void;
  adminOnlyLabel: string;
  moveToLabel: string;
}

const groupName = (g: MenuGroup) => g.label || g.title || g.id;

// `items` lets the closed drop-down show the label in apps whose Select is built on Base UI.
function Pick({ label, value, onChange, options, placeholder }: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; label: string }[];
  placeholder?: string;
}) {
  const extra = { items: options } as object;
  return (
    <Select {...extra} value={value} onValueChange={(v: string | null) => v !== null && onChange(v)}>
      <SelectTrigger aria-label={label} size="sm" className="w-full min-w-0">
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function RowBody({ item, menu, grip, options }: { item: MenuNavItem; menu: MenuState; grip?: ReactNode; options: RowOptions }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(item.label);
  const [error, setError] = useState<string | null>(null);
  const pinned = menu.pinnedLast.includes(item.id);
  const renamed = item.label !== item.defaultLabel;
  const pageId = customPageId(item.id);
  const group = menu.groups.find((g) => g.items.some((i) => i.id === item.id));
  const targets = menu.groups.filter((g) => g.id === group?.id || !(g.adminOnly && item.publicOnly));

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
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Delete ${item.label}`}
            onClick={() => (options.onRemove ? options.onRemove(pageId, item.label) : menu.removePage(pageId))}
          >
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
      {options.manageHeadings && !pinned && group && (
        <div className="flex flex-col gap-2 pl-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span className="shrink-0">{options.moveToLabel}</span>
            <div className="w-full min-w-0 sm:w-56">
              <Pick
                label={`${options.moveToLabel}: ${item.label}`}
                value={group.id}
                onChange={(to) => to !== group.id && menu.moveItem(item.id, to)}
                options={targets.map((g) => ({ value: g.id, label: groupName(g) }))}
              />
            </div>
          </div>
          {item.adminOnly && <Badge variant="outline">{options.adminOnlyLabel}</Badge>}
        </div>
      )}
      {options.renderItemExtra && <div className="pl-6 empty:hidden">{options.renderItemExtra(item)}</div>}
    </div>
  );
}

function SortableRow({ item, menu, options }: { item: MenuNavItem; menu: MenuState; options: RowOptions }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.6 : 1 }}>
      <RowBody
        item={item}
        menu={menu}
        options={options}
        grip={
          <span {...attributes} {...listeners} aria-label={`Drag ${item.label}`} className="cursor-grab touch-none text-muted-foreground">
            <GripVertical className="size-4" />
          </span>
        }
      />
    </div>
  );
}

function HeadingRow({ group, menu }: { group: MenuGroup; menu: MenuState }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(group.label);
  const [error, setError] = useState<string | null>(null);
  const ids = menu.groups.map((g) => g.id);
  const at = ids.indexOf(group.id);
  const name = groupName(group);
  const renamed = group.label !== group.defaultLabel;

  function commit() {
    const problem = menu.renameGroup(group.id, draft);
    setError(problem);
    if (!problem) setEditing(false);
  }

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-1">
        {editing ? (
          <>
            <Input
              autoFocus
              value={draft}
              aria-label="Heading name"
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
            <Button size="sm" onClick={commit}>Save</Button>
          </>
        ) : (
          <h2 className="min-w-0 flex-1 truncate text-base font-semibold">{name}</h2>
        )}
        <Button variant="ghost" size="icon-sm" aria-label={`Move ${name} up`} disabled={at === 0} onClick={() => menu.reorderGroups(arrayMove(ids, at, at - 1))}>
          <ArrowUp />
        </Button>
        <Button variant="ghost" size="icon-sm" aria-label={`Move ${name} down`} disabled={at === ids.length - 1} onClick={() => menu.reorderGroups(arrayMove(ids, at, at + 1))}>
          <ArrowDown />
        </Button>
        {group.defaultLabel && !editing && (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`Rename ${name}`}
            onClick={() => {
              setDraft(group.label);
              setEditing(true);
            }}
          >
            <Pencil />
          </Button>
        )}
        {renamed && !editing && (
          <Button variant="ghost" size="icon-sm" aria-label={`Reset name of ${name}`} onClick={() => menu.resetGroupName(group.id)}>
            <RotateCcw />
          </Button>
        )}
        {group.setting && (
          <Switch
            className="ml-2"
            aria-label={`Show ${name}`}
            checked={menu.settings[group.setting] !== false}
            onCheckedChange={(on) => menu.setVisible(group.setting!, on)}
          />
        )}
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      {group.note && <p className="text-xs text-muted-foreground">{group.note}</p>}
    </div>
  );
}

function GroupList({ group, menu, options, emptyGroupText }: { group: MenuGroup; menu: MenuState; options: RowOptions; emptyGroupText: string }) {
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
      {options.manageHeadings ? (
        <HeadingRow group={group} menu={menu} />
      ) : (
        group.label && <h2 className="text-sm font-medium text-muted-foreground">{group.label}</h2>
      )}
      {options.manageHeadings && group.items.length === 0 && <p className="text-sm text-muted-foreground">{emptyGroupText}</p>}
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={ids} strategy={verticalListSortingStrategy}>
          {movable.map((item) => (
            <SortableRow key={item.id} item={item} menu={menu} options={options} />
          ))}
        </SortableContext>
      </DndContext>
      {pinned.map((item) => (
        <RowBody key={item.id} item={item} menu={menu} options={options} />
      ))}
    </section>
  );
}

// Add one of the app's own pages: which page, what the menu calls it and which heading it goes under.
function AddPickedPage({ menu, choices, onDone, pageLabel, nameLabel, headingLabel, noneText }: {
  menu: MenuState;
  choices: MenuPageChoice[];
  onDone: () => void;
  pageLabel: string;
  nameLabel: string;
  headingLabel: string;
  noneText: string;
}) {
  const [page, setPage] = useState('');
  const [title, setTitle] = useState('');
  const [group, setGroup] = useState('');
  const [error, setError] = useState<string | null>(null);
  const used = new Set(menu.customPages.map((p) => p.page));
  const free = choices.filter((c) => !used.has(c.value));
  const picked = free.find((c) => c.value === page);
  const headings = menu.groups.filter((g) => !(g.adminOnly && picked?.publicOnly));

  function save() {
    if (!picked || !group) return setError('Choose a page and a heading.');
    const problem = menu.addPage(title, { page: picked.value, group, publicOnly: picked.publicOnly });
    if (problem) return setError(problem);
    onDone();
  }

  if (free.length === 0) return <p className="text-sm text-muted-foreground">{noneText}</p>;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5 text-sm">
        <span className="text-muted-foreground">{pageLabel}</span>
        <Pick
          label={pageLabel}
          value={page}
          placeholder={pageLabel}
          options={free.map(({ value, label }) => ({ value, label }))}
          onChange={(v) => {
            setPage(v);
            const choice = free.find((c) => c.value === v);
            setTitle(choice?.label ?? '');
            if (choice?.publicOnly && menu.groups.find((g) => g.id === group)?.adminOnly) setGroup('');
          }}
        />
      </div>
      <label className="flex flex-col gap-1.5 text-sm">
        <span className="text-muted-foreground">{nameLabel}</span>
        <Input value={title} onChange={(e) => setTitle(e.target.value)} />
      </label>
      <div className="flex flex-col gap-1.5 text-sm">
        <span className="text-muted-foreground">{headingLabel}</span>
        <Pick label={headingLabel} value={group} placeholder={headingLabel} options={headings.map((g) => ({ value: g.id, label: groupName(g) }))} onChange={setGroup} />
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onDone}>Cancel</Button>
        <Button onClick={save}>Add</Button>
      </div>
    </div>
  );
}

export interface MenuSettingsPageProps {
  menu: MenuState;
  title?: string;
  description?: string;
  startExpandedLabel?: string;
  startExpandedHint?: string;
  addPageLabel?: string;
  manageHeadings?: boolean;
  pageChoices?: MenuPageChoice[]; // when passed, Add page picks one of these instead of making a blank page
  renderItemExtra?: (item: MenuNavItem) => ReactNode;
  confirmRemove?: { title: (label: string) => string; description: string; action: string };
  showStartExpanded?: boolean;
  adminOnlyLabel?: string;
  moveToLabel?: string;
  emptyGroupText?: string;
  pickPageLabel?: string;
  pageNameLabel?: string;
  headingLabel?: string;
  noPagesText?: string;
}

export function MenuSettingsPage({
  menu,
  title = 'Menu Settings',
  description = 'Drag to reorder, rename, or turn menu items on and off.',
  startExpandedLabel = 'Start with the left menu expanded',
  startExpandedHint = 'When on, the left menu is open every time the app loads. When off, it starts collapsed to icons.',
  addPageLabel = 'Add page',
  manageHeadings,
  pageChoices,
  renderItemExtra,
  confirmRemove,
  showStartExpanded = true,
  adminOnlyLabel = 'Admins only',
  moveToLabel = 'Move to',
  emptyGroupText = 'Nothing under this heading.',
  pickPageLabel = 'Page',
  pageNameLabel = 'Name in the menu',
  headingLabel = 'Heading',
  noPagesText = 'Every page is already in the menu.',
}: MenuSettingsPageProps) {
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<{ id: string; label: string } | null>(null);
  const options: RowOptions = {
    manageHeadings,
    renderItemExtra,
    adminOnlyLabel,
    moveToLabel,
    onRemove: confirmRemove ? (id, label) => setRemoving({ id, label }) : undefined,
  };
  return (
    <div className="flex max-w-xl flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold">{title}</h1>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {menu.saveError && <p className="text-sm text-destructive">Not saved: {menu.saveError}</p>}
      {showStartExpanded && (
        <div className="flex items-center justify-between gap-4 rounded-lg border bg-card px-3 py-3 text-card-foreground">
          <div className="flex flex-col gap-1">
            <Label htmlFor="menu-start-expanded" className="font-medium">
              {startExpandedLabel}
            </Label>
            <p className="text-sm text-muted-foreground">{startExpandedHint}</p>
          </div>
          <Switch id="menu-start-expanded" checked={menu.startExpanded} onCheckedChange={menu.setStartExpanded} />
        </div>
      )}
      <div>
        <Button onClick={() => setAdding(true)}>
          <Plus /> {addPageLabel}
        </Button>
      </div>
      {menu.groups.map((group) => (
        <GroupList key={group.id} group={group} menu={menu} options={options} emptyGroupText={emptyGroupText} />
      ))}
      {pageChoices ? (
        <Dialog open={adding} onOpenChange={setAdding}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{addPageLabel}</DialogTitle>
            </DialogHeader>
            <AddPickedPage
              menu={menu}
              choices={pageChoices}
              onDone={() => setAdding(false)}
              pageLabel={pickPageLabel}
              nameLabel={pageNameLabel}
              headingLabel={headingLabel}
              noneText={noPagesText}
            />
          </DialogContent>
        </Dialog>
      ) : (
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
      )}
      {confirmRemove && (
        <AlertDialog open={removing !== null} onOpenChange={(o: boolean) => { if (!o) setRemoving(null); }}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{removing && confirmRemove.title(removing.label)}</AlertDialogTitle>
              <AlertDialogDescription>{confirmRemove.description}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                onClick={() => {
                  if (removing) menu.removePage(removing.id);
                  setRemoving(null);
                }}
              >
                {confirmRemove.action}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}
