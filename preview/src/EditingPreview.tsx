// Preview harness only (#/editing): the in-app editing pieces wired together with an in-memory settings adapter,
// so nothing is saved anywhere. Not part of the library.
import { useState, type CSSProperties, type ReactNode } from 'react';
import { Home, ListChecks, SlidersHorizontal, Users } from 'lucide-react';
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { Separator } from '@/components/ui/separator';
import {
  GroupedAppSidebar, MenuSettingsPage, UserSettingsProvider, customPageId, hideAdminItems, isVisible, useMenuState,
  useSidebarWidth, type MenuConfig, type SettingsAdapter, type SettingsMap,
} from '@robosouth/ui/menu';
import { BlockHomePage, CustomPage } from '@robosouth/ui/page-builder';
import { AddEditDialog, Choice, DateField, LocalDataTable, StatusPill, CELL, dash } from '@robosouth/ui/kit';
import { Button } from '@/components/ui/button';

const memory: SettingsMap = {};
const adapter: SettingsAdapter = {
  load: async () => ({ ...memory }),
  save: async (key, value) => { memory[key] = value; },
  remove: async (key) => { delete memory[key]; },
};

const config: MenuConfig = {
  groups: [
    { id: 'main', label: '', collapsible: false, items: [{ id: 'home', label: 'Home', icon: Home, setting: 'show_home' }] },
    {
      id: 'work', label: 'Work', collapsible: true, items: [
        { id: 'helpers', label: 'Helpers', icon: ListChecks, setting: 'show_helpers' },
        { id: 'people', label: 'People', icon: Users, setting: 'show_people', adminOnly: true },
      ],
    },
    { id: 'bottom', label: '', collapsible: false, items: [{ id: 'menu-settings', label: 'Menu Settings', icon: SlidersHorizontal }] },
  ],
  pinnedLast: ['menu-settings'],
  customPagesGroup: 'main',
};

const rows = Array.from({ length: 60 }, (_, i) => ({ id: String(i + 1), name: `Sample ${i + 1}`, status: i % 3 ? 'Open' : 'Done', note: i % 4 ? 'Text' : '' }));

function Helpers() {
  const [day, setDay] = useState('');
  const [pick, setPick] = useState('a');
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-col gap-6">
      <div className="grid max-w-xl grid-cols-1 gap-3 sm:grid-cols-2">
        <DateField label="Day" value={day} onChange={setDay} />
        <Choice label="Pick one" value={pick} onChange={setPick} options={[{ value: 'a', label: 'First' }, { value: 'b', label: 'Second' }]} />
      </div>
      <LocalDataTable
        columns={[
          { id: 'name', header: 'Name', cell: (r) => <span className={CELL.strong}>{r.name}</span> },
          { id: 'status', header: 'Status', cell: (r) => <StatusPill tone={r.status === 'Done' ? 'default' : 'secondary'}>{r.status}</StatusPill> },
          { id: 'note', header: 'Note', cell: (r) => dash(r.note), className: 'hidden md:table-cell' },
        ]}
        rows={rows}
        rowKey={(r) => r.id}
        toolbar={<Button onClick={() => setOpen(true)}>Add</Button>}
      />
      <AddEditDialog open={open} onOpenChange={setOpen} title="Add entry" fields={[{ key: 'name', label: 'Name' }, { key: 'email', label: 'Email', type: 'email' }]} initial={null} onSave={() => {}} />
    </div>
  );
}

function Frame() {
  const menu = hideAdminItems(useMenuState(config), false);
  const [active, setActive] = useState('home');
  const width = useSidebarWidth(menu.groups.flatMap((g) => [g.label, ...g.items.filter((i) => isVisible(i, menu.settings)).map((i) => i.label)]));
  const item = menu.groups.flatMap((g) => g.items).find((i) => i.id === active);
  const pageId = customPageId(active);
  const custom = pageId ? menu.customPages.find((p) => p.id === pageId) : undefined;
  let content: ReactNode = <BlockHomePage title="Home" canEdit />;
  if (custom) content = <CustomPage key={custom.id} pageId={custom.id} title={item?.label ?? custom.title} canEdit />;
  else if (active === 'helpers') content = <Helpers />;
  else if (active === 'menu-settings') content = <MenuSettingsPage menu={menu} />;
  return (
    <SidebarProvider open={menu.sidebarOpen} onOpenChange={menu.setSidebarOpen} style={{ '--sidebar-width': width } as CSSProperties}>
      <GroupedAppSidebar groups={menu.groups} settings={menu.settings} activePage={active} onNavigate={setActive} />
      <SidebarInset>
        <header className="flex h-12 shrink-0 items-center gap-2 border-b px-4">
          <SidebarTrigger />
          <Separator orientation="vertical" className="h-4" />
          <span className="text-sm font-medium">{item?.label ?? 'Home'}</span>
        </header>
        <div className="p-4 md:p-6">{content}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}

export function EditingPreview() {
  return (
    <UserSettingsProvider adapter={adapter}>
      <Frame />
    </UserSettingsProvider>
  );
}
