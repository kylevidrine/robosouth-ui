// Shared grouped left menu (a separate piece; the frame's flat AppSidebar is unchanged). Groups of pages, each with an
// optional heading and a separator between groups; a group marked collapsible opens and closes from its heading
// (starts closed). Items switched off in Menu Settings and groups with nothing shown are left out. Collapses to icons
// on desktop (with tooltips); on a phone the same menu opens as the stock slide-in panel and closes after a tap.
// Pair it with useSidebarWidth for the auto width. Navigation is a callback, so any router works.
// Optional appName + logoMark (normally <AppLogoMark ... />): adds the frame's header (logo mark and app name at the top)
// and, on desktop, the collapse/expand button under it, the same as the frame's AppSidebar, so it can be handed to AppShell
// as its sidebar. Without them the menu looks exactly as before.
// Stock shadcn Sidebar and Collapsible.
import type { ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
  SidebarSeparator,
  SidebarTrigger,
  useSidebar,
} from '@/components/ui/sidebar';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { isVisible, type MenuGroup } from './menuModel';

export interface GroupedAppSidebarProps {
  groups: MenuGroup[];
  settings: Record<string, boolean>; // the menu's on/off switches
  activePage: string;
  onNavigate: (page: string) => void;
  appName?: string; // with logoMark: shows the frame's header and the desktop collapse/expand button
  logoMark?: ReactNode;
}

function ItemList({ group, settings, activePage, onNavigate }: GroupedAppSidebarProps & { group: MenuGroup }) {
  const { setOpenMobile } = useSidebar();
  return (
    <SidebarMenu>
      {group.items
        .filter((item) => isVisible(item, settings))
        .map((item) => {
          const Icon = item.icon;
          return (
            <SidebarMenuItem key={item.id}>
              <SidebarMenuButton
                isActive={activePage === item.id}
                tooltip={item.label}
                onClick={() => {
                  onNavigate(item.id);
                  setOpenMobile(false); // closes the menu panel on phones
                }}
              >
                <Icon />
                <span>{item.label}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          );
        })}
    </SidebarMenu>
  );
}

export function GroupedAppSidebar(props: GroupedAppSidebarProps) {
  return (
    <Sidebar collapsible="icon">
      {/* Safe-area spacing sits on this inner box: on a phone the stock Sidebar is a slide-out panel that drops className. */}
      <div className="flex h-full min-h-0 flex-col pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] pt-[env(safe-area-inset-top)]">
        {props.appName !== undefined && props.logoMark !== undefined && (
          <SidebarHeader>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton size="lg" className="pointer-events-none">
                  {props.logoMark}
                  <div className="grid flex-1 text-left group-data-[collapsible=icon]:hidden">
                    <span className="truncate font-semibold">{props.appName}</span>
                  </div>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarHeader>
        )}
        <SidebarContent>
          {props.appName !== undefined && props.logoMark !== undefined && (
            <div className="flex justify-end px-2 pt-2 max-md:hidden">
              <SidebarTrigger />
            </div>
          )}
          {props.groups
            .filter((g) => g.items.some((item) => isVisible(item, props.settings)))
            .map((group, i, shown) => (
              <div key={group.id}>
                {group.collapsible ? (
                  <Collapsible defaultOpen={false}>
                    <SidebarGroup>
                      <SidebarGroupLabel
                        render={
                          <CollapsibleTrigger className="group/trigger flex w-full items-center justify-between">
                            {group.label}
                            <ChevronDown className="size-3 transition-transform group-data-[panel-open]/trigger:rotate-180" />
                          </CollapsibleTrigger>
                        }
                      />
                      <CollapsibleContent>
                        <ItemList {...props} group={group} />
                      </CollapsibleContent>
                    </SidebarGroup>
                  </Collapsible>
                ) : (
                  <SidebarGroup>
                    {group.label && <SidebarGroupLabel>{group.label}</SidebarGroupLabel>}
                    <ItemList {...props} group={group} />
                  </SidebarGroup>
                )}
                {i < shown.length - 1 && <SidebarSeparator />}
              </div>
            ))}
        </SidebarContent>
        <SidebarRail />
      </div>
    </Sidebar>
  );
}
