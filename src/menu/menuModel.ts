// Shared menu data model for apps whose people can edit their own left menu: groups with optional headings
// (collapsible or not), admin-only items, items pinned last in their group, user-made pages, a saved order that keeps
// new items added in code later (in their default spot), and renamed labels. Optionally also: items moved to another
// heading, headings reordered, renamed or switched off, and user pages that name their heading. Plain data and
// functions; the app passes its own groups in a MenuConfig. No shadcn components.
import type { ComponentType } from 'react';
import { FileText } from 'lucide-react';
import { DEFAULT_MENU_KEYS, type MenuSettingKeys, type SettingsMap } from './userSettings';

export type MenuIcon = ComponentType<{ className?: string }>;

// One entry in the menu. `setting` is its on/off switch key (shown unless the switch is explicitly off).
// Items without a `setting` (a pinned item) are always shown.
export interface MenuNavItem {
  id: string;
  label: string;
  icon: MenuIcon;
  setting?: string;
  adminOnly?: boolean; // shown only to the admin (see hideAdminItems)
  defaultLabel?: string; // filled in by buildMenuGroups, so the settings page can offer "Reset name"
  publicOnly?: boolean; // may not be moved under an admin-only heading
}

export interface MenuGroup {
  id: string;
  label: string; // empty = no heading
  collapsible: boolean;
  items: MenuNavItem[];
  setting?: string; // the heading's own on/off switch key; without it the heading cannot be switched off
  adminOnly?: boolean; // everything under this heading is for the admin only
  title?: string; // name shown on the settings page for a group that has no heading
  note?: string; // short line under the heading on the settings page
  defaultLabel?: string; // filled in by buildMenuGroups
}

export interface MenuLayout {
  itemOrder: Record<string, string[]>; // group id -> saved order of movable item ids
  labels: Record<string, string>; // item id -> renamed label
  moves?: Record<string, string>; // item id -> group id it was moved to
  groupOrder?: string[]; // saved order of the groups
  groupLabels?: Record<string, string>; // group id -> renamed heading
}

export interface CustomPageDef {
  id: string;
  title: string;
  group?: string; // heading the page was added under; default the config's customPagesGroup
  page?: string; // the app's own name for the page this entry opens
  publicOnly?: boolean; // may not go under an admin-only heading
}

export interface MenuConfig {
  groups: MenuGroup[]; // the app's menu in its default order
  pinnedLast?: string[]; // item ids that always sit last in their group and can be neither dragged nor hidden
  customPagesGroup?: string; // group id that new user pages go into (just above its pinned items); default the first group
  customPageIcon?: MenuIcon; // icon for user pages; default a page icon
  keys?: Partial<MenuSettingKeys>; // setting names; defaults in DEFAULT_MENU_KEYS
}

export const DEFAULT_LAYOUT: MenuLayout = { itemOrder: {}, labels: {} };

export const menuKeys = (config: MenuConfig): MenuSettingKeys => ({ ...DEFAULT_MENU_KEYS, ...config.keys });

function read<T>(saved: SettingsMap, key: string, empty: T): T {
  return key in saved ? (saved[key] as T) : empty;
}

export const loadLayout = (saved: SettingsMap, keys: MenuSettingKeys): MenuLayout => ({ ...DEFAULT_LAYOUT, ...read<Partial<MenuLayout>>(saved, keys.menuLayout, {}) });
export const loadSwitches = (saved: SettingsMap, keys: MenuSettingKeys): Record<string, boolean> => read<Record<string, boolean>>(saved, keys.menuSwitches, {});
// Whether the left menu is open when the app loads. Nothing saved = expanded.
export const loadStartExpanded = (saved: SettingsMap, keys: MenuSettingKeys): boolean => read<boolean>(saved, keys.menuStartExpanded, true) !== false;
export const loadCustomPages = (saved: SettingsMap, keys: MenuSettingKeys): CustomPageDef[] => read<CustomPageDef[]>(saved, keys.customPages, []);

// Visibility rule: shown unless the switch is explicitly false. No setting key = always shown.
export function isVisible(item: MenuNavItem, switches: Record<string, boolean>): boolean {
  return !item.setting || switches[item.setting] !== false;
}

// Keeps saved ids in their saved order, appends any new id (added in code later) in its default position.
export function orderIds(defaultIds: string[], savedOrder: string[]): string[] {
  const known = new Set(defaultIds);
  return [...savedOrder.filter((id) => known.has(id)), ...defaultIds.filter((id) => !savedOrder.includes(id))];
}

const CUSTOM_PREFIX = 'custom:';
// Menu item id of a user page, and back.
export const customKey = (pageId: string) => `${CUSTOM_PREFIX}${pageId}`;
export const customPageId = (itemId: string): string | null => (itemId.startsWith(CUSTOM_PREFIX) ? itemId.slice(CUSTOM_PREFIX.length) : null);

// Defaults + user pages + moves + saved order + pinned-last + renamed labels = what the menu shows.
export function buildMenuGroups(config: MenuConfig, layout: MenuLayout, customPages: CustomPageDef[]): MenuGroup[] {
  const pinnedLast = config.pinnedLast ?? [];
  const pagesGroup = config.customPagesGroup ?? config.groups[0]?.id;
  const pageIcon = config.customPageIcon ?? FileText;
  const placed = new Map<string, MenuNavItem[]>(config.groups.map((g) => [g.id, [...g.items]]));

  // Puts items into a group, just above its pinned items.
  function insert(groupId: string, extra: MenuNavItem[]) {
    const items = placed.get(groupId);
    if (!items) return;
    const firstPinned = items.findIndex((i) => pinnedLast.includes(i.id));
    items.splice(firstPinned === -1 ? items.length : firstPinned, 0, ...extra);
  }

  for (const p of customPages) {
    insert(p.group && placed.has(p.group) ? p.group : pagesGroup, [
      { id: customKey(p.id), label: p.title, icon: pageIcon, setting: `show_${customKey(p.id)}`, publicOnly: p.publicOnly },
    ]);
  }

  // A move to a group that no longer exists is ignored, so the item stays where the code puts it.
  for (const [itemId, target] of Object.entries(layout.moves ?? {})) {
    if (!placed.has(target) || pinnedLast.includes(itemId)) continue;
    for (const [groupId, items] of placed) {
      const at = items.findIndex((i) => i.id === itemId);
      if (at === -1 || groupId === target) continue;
      const [item] = items.splice(at, 1);
      insert(target, [item]);
      break;
    }
  }

  const byGroupId = new Map(config.groups.map((g) => [g.id, g]));
  return orderIds(config.groups.map((g) => g.id), layout.groupOrder ?? []).map((groupId) => {
    const group = byGroupId.get(groupId)!;
    const items = placed.get(groupId)!;
    const movable = items.filter((i) => !pinnedLast.includes(i.id));
    const pinned = items.filter((i) => pinnedLast.includes(i.id));
    const byId = new Map(items.map((i) => [i.id, i]));
    const ordered = [...orderIds(movable.map((i) => i.id), layout.itemOrder[groupId] ?? []), ...pinned.map((i) => i.id)];
    return {
      ...group,
      defaultLabel: group.label,
      label: layout.groupLabels?.[groupId] || group.label,
      items: ordered.map((id) => {
        const item = byId.get(id)!;
        return { ...item, defaultLabel: item.label, label: layout.labels[id] || item.label };
      }),
    };
  });
}
