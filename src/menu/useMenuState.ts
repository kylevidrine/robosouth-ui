// Shared hook holding all menu state in one place: on/off switches, order, renamed labels, user pages, which heading
// each item is under, the headings' order and names, and whether the left menu starts expanded. Everything is saved through the app's settings adapter (UserSettingsProvider), so every
// device shows the same menu. A failed save sets `saveError` so the page can say so. No shadcn components.
import { useState } from 'react';
import { newId } from '../kit/newId';
import {
  buildMenuGroups,
  customKey,
  loadCustomPages,
  loadLayout,
  loadStartExpanded,
  loadSwitches,
  menuKeys,
  type CustomPageDef,
  type MenuConfig,
  type MenuGroup,
  type MenuLayout,
} from './menuModel';
import { blocksKey, saveMessage, useUserSettings } from './userSettings';

export function useMenuState(config: MenuConfig) {
  const keys = menuKeys(config);
  const { settings: saved, save, remove } = useUserSettings();
  const [settings, setSettings] = useState(() => loadSwitches(saved, keys));
  const [layout, setLayout] = useState<MenuLayout>(() => loadLayout(saved, keys));
  const [customPages, setCustomPages] = useState<CustomPageDef[]>(() => loadCustomPages(saved, keys));
  const [startExpanded, setStartExpandedState] = useState(() => loadStartExpanded(saved, keys));
  // Current open/closed state of the desktop left menu. Starts from the saved choice; the menu button changes it freely without saving.
  const [sidebarOpen, setSidebarOpen] = useState(() => loadStartExpanded(saved, keys));
  const [saveError, setSaveError] = useState<string | null>(null);

  const groups: MenuGroup[] = buildMenuGroups(config, layout, customPages);
  const pinnedLast = config.pinnedLast ?? [];

  function persist(key: string, value: unknown) {
    save(key, value).then(
      () => setSaveError(null),
      (e: unknown) => setSaveError(saveMessage(e)),
    );
  }

  function setVisible(key: string, on: boolean) {
    const next = { ...settings, [key]: on };
    setSettings(next);
    persist(keys.menuSwitches, next);
  }

  // Saves the choice for the next load AND opens/collapses the menu right now; the menu button still opens and closes it any time without changing the saved choice.
  function setStartExpanded(on: boolean) {
    setStartExpandedState(on);
    setSidebarOpen(on);
    persist(keys.menuStartExpanded, on);
  }

  function reorder(groupId: string, orderedMovableIds: string[]) {
    const next = { ...layout, itemOrder: { ...layout.itemOrder, [groupId]: orderedMovableIds } };
    setLayout(next);
    persist(keys.menuLayout, next);
  }

  // Returns an error message, or null when the rename worked. Labels must stay unique.
  function rename(itemId: string, label: string): string | null {
    const clean = label.trim();
    if (!clean) return 'The name cannot be empty.';
    const taken = groups.flatMap((g) => g.items).some((i) => i.id !== itemId && i.label.toLowerCase() === clean.toLowerCase());
    if (taken) return 'Another menu item already has that name.';
    const next = { ...layout, labels: { ...layout.labels, [itemId]: clean } };
    setLayout(next);
    persist(keys.menuLayout, next);
    return null;
  }

  function resetName(itemId: string) {
    const labels = { ...layout.labels };
    delete labels[itemId];
    const next = { ...layout, labels };
    setLayout(next);
    persist(keys.menuLayout, next);
  }

  // Moves an item under another heading, at the bottom of it.
  function moveItem(itemId: string, groupId: string) {
    const target = groups.find((g) => g.id === groupId);
    if (!target) return;
    const itemOrder: Record<string, string[]> = {};
    for (const [id, order] of Object.entries(layout.itemOrder)) itemOrder[id] = order.filter((x) => x !== itemId);
    itemOrder[groupId] = [...target.items.map((i) => i.id).filter((x) => x !== itemId && !pinnedLast.includes(x)), itemId];
    const next = { ...layout, itemOrder, moves: { ...layout.moves, [itemId]: groupId } };
    setLayout(next);
    persist(keys.menuLayout, next);
  }

  function reorderGroups(groupIds: string[]) {
    const next = { ...layout, groupOrder: groupIds };
    setLayout(next);
    persist(keys.menuLayout, next);
  }

  // Returns an error message, or null when the heading was renamed.
  function renameGroup(groupId: string, label: string): string | null {
    const clean = label.trim();
    if (!clean) return 'The name cannot be empty.';
    const next = { ...layout, groupLabels: { ...layout.groupLabels, [groupId]: clean } };
    setLayout(next);
    persist(keys.menuLayout, next);
    return null;
  }

  function resetGroupName(groupId: string) {
    const groupLabels = { ...layout.groupLabels };
    delete groupLabels[groupId];
    const next = { ...layout, groupLabels };
    setLayout(next);
    persist(keys.menuLayout, next);
  }

  // Returns an error message, or null when the page was added.
  function addPage(title: string, options?: Pick<CustomPageDef, 'group' | 'page' | 'publicOnly'>): string | null {
    const clean = title.trim();
    if (!clean) return 'Give the page a name.';
    const taken = groups.flatMap((g) => g.items).some((i) => i.label.toLowerCase() === clean.toLowerCase());
    if (taken) return 'Another menu item already has that name.';
    const next = [...customPages, { id: newId(), title: clean, ...options }];
    setCustomPages(next);
    persist(keys.customPages, next);
    return null;
  }

  // Removes a user page, its saved blocks and its renamed label.
  function removePage(id: string) {
    const next = customPages.filter((p) => p.id !== id);
    setCustomPages(next);
    persist(keys.customPages, next);
    remove(blocksKey(id, keys.pageBlocksPrefix)).catch((e: unknown) => setSaveError(saveMessage(e)));
    const labels = { ...layout.labels };
    delete labels[customKey(id)];
    const moves = { ...layout.moves };
    delete moves[customKey(id)];
    const itemOrder: Record<string, string[]> = {};
    for (const [groupId, order] of Object.entries(layout.itemOrder)) itemOrder[groupId] = order.filter((x) => x !== customKey(id));
    const nextLayout = { ...layout, labels, moves, itemOrder };
    setLayout(nextLayout);
    persist(keys.menuLayout, nextLayout);
  }

  return {
    settings, layout, customPages, groups, pinnedLast, keys, saveError, startExpanded, setStartExpanded,
    sidebarOpen, setSidebarOpen, setVisible, reorder, rename, resetName, addPage, removePage,
    moveItem, reorderGroups, renameGroup, resetGroupName,
  };
}

export type MenuState = ReturnType<typeof useMenuState>;

// The same menu with admin-only items removed for everyone who is not the admin (also hides them on the settings page).
export function hideAdminItems(menu: MenuState, isAdmin: boolean): MenuState {
  if (isAdmin) return menu;
  return { ...menu, groups: menu.groups.filter((g) => !g.adminOnly).map((g) => ({ ...g, items: g.items.filter((i) => !i.adminOnly) })) };
}
