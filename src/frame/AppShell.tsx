// The whole app shell shared by every RoboSouth LA app so they cannot drift: left menu (starts expanded with icons + wording,
// toggle collapses it to icons), logo mark + app name at the top left, the top bar with the
// account menu (Themes, Settings, Sign Out), and one page area. ONE set of spacing and safe-area classes lives here.
// Props: appName; logoMark (a ReactNode, normally <AppLogoMark src=... /> or <AppLogoMark icon=... />);
//   items (NavItem[]), activePath, onNavigate(path); user {name, email, picture?}; onSignOut;
//   title (optional: the app name on the left of the top bar, phone width only);
//   onThemes and onSettings (optional: an app without that page leaves it out and the account menu has no such entry);
//   signedInAs (optional { name, detail }: a plain footer at the bottom of the left menu with the person's name and, under it,
//   the company they are signed into or, when the app has no company, their email; shown in the expanded menu and the phone
//   slide-out panel, hidden in the icon-only bar; apps that leave it out look exactly as before);
//   lockViewport (optional, for screens like a camera that must not scroll the page: pins the shell to the screen);
//   children = the page area (it fills the space under the top bar and scrolls by itself).
//   Optional, for apps with their own left menu (for example the grouped GroupedAppSidebar from '@robosouth/ui/menu'):
//   sidebar (a ReactNode shown instead of the built-in AppSidebar; on a phone AppShell still shows the icon strip built
//   from items, whose menu button opens that sidebar), sidebarOpen + onSidebarOpenChange (the desktop menu's open state,
//   for apps that keep a saved "start expanded" choice; left out = opens expanded as always) and sidebarWidth (the
//   desktop menu width, for example from useSidebarWidth), and accountMenuItems (extra account-menu entries shown after
//   Settings, passed to AppTopBar as extraItems). Apps that leave these out look and behave exactly as before.
// Uses each app's own stock shadcn Sidebar pieces (via AppSidebarProvider, AppSidebar, AppTopBar). Theme colors only.
import type { CSSProperties, ReactNode } from 'react';
import { SidebarInset } from '@/components/ui/sidebar';
import { AppSidebar } from './AppSidebar';
import type { NavItem } from './AppSidebar';
import { AppSidebarProvider } from './AppSidebarProvider';
import { AppTopBar } from './AppTopBar';
import type { AccountMenuItem } from './AppTopBar';
import { MobileIconStrip } from './MobileIconStrip';

const isActivePath = (item: string, current: string) => (item === '/' ? current === '/' : current === item || current.startsWith(item + '/'));

interface AppShellProps {
  title?: string;
  appName: string;
  logoMark: ReactNode;
  items: NavItem[];
  activePath: string;
  onNavigate: (path: string) => void;
  user: { name: string; email: string; picture?: string };
  onThemes?: () => void;
  onSettings?: () => void;
  onSignOut: () => void;
  signedInAs?: { name: string; detail: string };
  lockViewport?: boolean;
  sidebar?: ReactNode;
  sidebarOpen?: boolean;
  onSidebarOpenChange?: (open: boolean) => void;
  sidebarWidth?: string;
  accountMenuItems?: AccountMenuItem[];
  children: ReactNode;
}

export function AppShell({ title, appName, logoMark, items, activePath, onNavigate, user, onThemes, onSettings, onSignOut, signedInAs, lockViewport, sidebar, sidebarOpen, onSidebarOpenChange, sidebarWidth, accountMenuItems, children }: AppShellProps) {
  const style: CSSProperties | undefined =
    lockViewport || sidebarWidth
      ? {
          ...(lockViewport ? { position: 'fixed', inset: 0, touchAction: 'none' } : {}),
          ...(sidebarWidth ? { '--sidebar-width': sidebarWidth } : {}),
        } as CSSProperties
      : undefined;
  return (
    <AppSidebarProvider
      className="h-dvh min-h-0 overflow-hidden bg-background text-foreground"
      style={style}
      {...(sidebarOpen !== undefined ? { open: sidebarOpen } : {})}
      {...(onSidebarOpenChange ? { onOpenChange: onSidebarOpenChange } : {})}
    >
      {sidebar === undefined ? (
        <AppSidebar appName={appName} logoMark={logoMark} items={items} activePath={activePath} onNavigate={onNavigate} signedInAs={signedInAs} />
      ) : (
        <>
          <MobileIconStrip items={items} activePath={activePath} isActive={isActivePath} onNavigate={onNavigate} />
          {sidebar}
        </>
      )}
      <SidebarInset className="h-dvh min-h-0 overflow-hidden pb-[env(safe-area-inset-bottom)] pr-[env(safe-area-inset-right)] pt-[env(safe-area-inset-top)] max-md:pl-[calc(3.5rem+env(safe-area-inset-left))]">
        <AppTopBar title={title} name={user.name} email={user.email} picture={user.picture} onThemes={onThemes} onSettings={onSettings} onSignOut={onSignOut} extraItems={accountMenuItems} />
        <div className="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto overscroll-contain">{children}</div>
      </SidebarInset>
    </AppSidebarProvider>
  );
}
