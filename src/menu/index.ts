// In-app menu editing for apps whose people arrange their own left menu: a settings store that saves through the
// app's own server (settings adapter, nothing in the browser), the menu data model, the menu state hook, the Menu
// Settings page and a grouped, collapsible left menu with auto width. Imported as '@robosouth/ui/menu'.
// The app needs @dnd-kit/core, @dnd-kit/sortable, @dnd-kit/utilities and these shadcn components: button, collapsible,
// alert-dialog, badge, dialog, input, label, select, sidebar, skeleton, switch.
export { UserSettingsProvider, useUserSettings, saveMessage, blocksKey, DEFAULT_MENU_KEYS } from './userSettings';
export type { SettingsAdapter, SettingsMap, UserSettingsValue, MenuSettingKeys } from './userSettings';
export {
  buildMenuGroups, isVisible, orderIds, customKey, customPageId, menuKeys, DEFAULT_LAYOUT,
  loadLayout, loadSwitches, loadStartExpanded, loadCustomPages,
} from './menuModel';
export type { MenuIcon, MenuNavItem, MenuGroup, MenuLayout, CustomPageDef, MenuConfig } from './menuModel';
export { useMenuState, hideAdminItems } from './useMenuState';
export type { MenuState } from './useMenuState';
export { MenuSettingsPage } from './MenuSettingsPage';
export type { MenuSettingsPageProps, MenuPageChoice } from './MenuSettingsPage';
export { GroupedAppSidebar } from './GroupedAppSidebar';
export type { GroupedAppSidebarProps } from './GroupedAppSidebar';
export { useSidebarWidth } from './useSidebarWidth';
