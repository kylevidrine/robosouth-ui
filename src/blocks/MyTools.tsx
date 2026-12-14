// "My Tools list" block: the signed-in person's tools as cards, admin tools under their own heading. Written once here
// and offered on every site; a site passes only its data. Phone: one column; desktop: up to three. Stock shadcn pieces
// from the site (badge, button, card, separator).
import type { ComponentType } from 'react';
import type { ComponentConfig } from '@puckeditor/core';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { NotConnected } from './NotConnected';

export type ToolItem = { id: string; name: string; triggerType?: string; path?: string; adminOnly?: boolean };
export type ToolsSource = {
  // A hook returning the person's tools. signedOut: nobody is signed in, so there is nothing to show.
  useTools: () => { tools: ToolItem[]; loading: boolean; signedOut: boolean; open: (tool: ToolItem) => void };
  // The site's loading placeholder.
  Placeholder: ComponentType<{ className?: string }>;
};

const grid = 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3';

function MyTools({ source: { useTools, Placeholder } }: { source: ToolsSource }) {
  const { tools, loading, signedOut, open } = useTools();
  if (signedOut) return <p className="site-colors py-12 text-center text-muted-foreground">Sign in to see your tools.</p>;

  const mine = tools.filter((tool) => !tool.adminOnly);
  const admin = tools.filter((tool) => tool.adminOnly);
  const card = (tool: ToolItem) => (
    <Card key={tool.id} className="flex flex-col justify-between transition-colors hover:border-primary">
      <CardHeader>
        {tool.triggerType && <div className="mb-2"><Badge>{tool.triggerType}</Badge></div>}
        <CardTitle className="text-lg">{tool.name}</CardTitle>
        <CardDescription>Ready to use</CardDescription>
      </CardHeader>
      <CardFooter>
        <Button type="button" onClick={() => open(tool)}>Open Tool</Button>
      </CardFooter>
    </Card>
  );

  return (
    <div className="site-colors w-full">
      <div className={grid}>
        {loading ? (
          <>
            <Placeholder className="h-64" />
            <Placeholder className="h-64" />
            <Placeholder className="h-64" />
          </>
        ) : mine.length === 0 ? (
          <div className="col-span-full py-12 text-center"><p className="text-muted-foreground">No tools yet. Check back soon!</p></div>
        ) : (
          mine.map(card)
        )}
      </div>
      {!loading && admin.length > 0 && (
        <>
          <Separator className="my-8 h-px" />
          <h2 className="site-heading mb-4 text-lg font-semibold text-foreground">Admin tools</h2>
          <div className={grid}>{admin.map(card)}</div>
        </>
      )}
    </div>
  );
}

export function createMyToolsBlock(source?: ToolsSource): ComponentConfig<Record<string, never>> {
  return {
    label: 'My Tools list V1',
    fields: {},
    render: ({ puck }) => source
      ? <MyTools source={source} />
      : <NotConnected editing={puck.isEditing} text="My Tools list V1: this site has no tools list connected yet." />,
  };
}
