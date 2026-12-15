// Optional tabbed layout for the shared admin console (Radix shadcn Tabs). An app passes it to AdminConsole's renderBody
// to put its lists and cards on separate tabs instead of one long page. It lives in its own entry (@robosouth/ui/admin-tabs)
// so apps that do not use tabs never need the Tabs component.
// The tab bar sits in the page margin; each tab's content keeps the full page width.
import type { ReactNode } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export interface AdminTab {
  value: string;
  label: string;
  content: ReactNode;
}

export function AdminTabs({ tabs }: { tabs: AdminTab[] }) {
  return (
    <Tabs defaultValue={tabs[0]?.value} className="flex-1">
      <TabsList className="mx-4 mt-4 grid grid-cols-[repeat(auto-fit,minmax(0,1fr))] md:inline-flex md:w-fit">
        {tabs.map((t) => <TabsTrigger key={t.value} value={t.value}>{t.label}</TabsTrigger>)}
      </TabsList>
      {tabs.map((t) => <TabsContent key={t.value} value={t.value} className="mt-0">{t.content}</TabsContent>)}
    </Tabs>
  );
}
