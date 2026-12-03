// Shared menu data model for apps whose people can edit their own left menu: groups with optional headings
// (collapsible or not), admin-only items, items pinned last in their group, user-made pages, a saved order that keeps
// new items added in code later (in their default spot), and renamed labels. Plain data and functions; the app
// passes its own groups in a MenuConfig. No shadcn components.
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
}

export interface MenuGroup {
  id: string;
  label: string; // empty = no heading
  collapsible: boolean;
  items: MenuNavItem[];
}

export interface MenuLayout {
  itemOrder: Record<string, string[]>; // group id -> saved order of movable item ids
  labels: Record<string, string>; // item id -> renamed label
}

export interface CustomPageDef {
  id: string;
  title: string;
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

// Defaults + user pages + saved order + pinned-last + renamed labels = what the menu shows.
export function buildMenuGroups(config: MenuConfig, layout: MenuLayout, customPages: CustomPageDef[]): MenuGroup[] {
  const pinnedLast = config.pinnedLast ?? [];
  const pagesGroup = config.customPagesGroup ?? config.groups[0]?.id;
  const pageIcon = config.customPageIcon ?? FileText;
  return config.groups.map((group) => {
    const items = [...group.items];
    if (group.id === pagesGroup) {
      const extra: MenuNavItem[] = customPages.map((p) => ({
        id: customKey(p.id),
        label: p.title,
        icon: pageIcon,
        setting: `show_${customKey(p.id)}`,
      }));
      const firstPinned = items.findIndex((i) => pinnedLast.includes(i.id));
      items.splice(firstPinned === -1 ? items.length : firstPinned, 0, ...extra);
    }
    const movable = items.filter((i) => !pinnedLast.includes(i.id));
    const pinned = items.filter((i) => pinnedLast.includes(i.id));
    const byId = new Map(items.map((i) => [i.id, i]));
    const ordered = [...orderIds(movable.map((i) => i.id), layout.itemOrder[group.id] ?? []), ...pinned.map((i) => i.id)];
    return {
      ...group,
      items: ordered.map((id) => {
        const item = byId.get(id)!;
        return { ...item, defaultLabel: item.label, label: layout.labels[id] || item.label };
      }),
    };
  });
}
