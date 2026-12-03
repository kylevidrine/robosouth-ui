// Wraps the app's stock shadcn SidebarProvider so the shared left menu opens expanded (icons + wording) on a fresh
// load. On desktop that is defaultOpen. On a phone the stock menu is a slide-out sheet that starts closed, so the
// first time a person opens an app on that device the sheet is opened once for them (remembered in localStorage);
// after that it starts closed like stock. The toggle collapses it to icons only. Every app uses this instead of the
// stock provider so no app has to remember to set the default. The saved sidebar cookie is never read.
import { useEffect, type ComponentProps } from 'react';
import { SidebarProvider, useSidebar } from '@/components/ui/sidebar';

const MOBILE_OPENED_ONCE_KEY = 'robosouth-menu-opened-once';

function OpenMobileMenuOnFirstVisit() {
  const { isMobile, setOpenMobile } = useSidebar();
  useEffect(() => {
    if (!isMobile) return;
    try {
      if (window.localStorage.getItem(MOBILE_OPENED_ONCE_KEY)) return;
      window.localStorage.setItem(MOBILE_OPENED_ONCE_KEY, '1');
    } catch {
      return;
    }
    setOpenMobile(true);
  }, [isMobile, setOpenMobile]);
  return null;
}

export function AppSidebarProvider({ children, ...props }: Omit<ComponentProps<typeof SidebarProvider>, 'defaultOpen'>) {
  return (
    <SidebarProvider defaultOpen={true} {...props}>
      <OpenMobileMenuOnFirstVisit />
      {children}
    </SidebarProvider>
  );
}
