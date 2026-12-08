// What a block shows when the site has nothing connected for it: a note inside the editor, nothing on the public page.
// Every shared block is offered on every site; the site's data only decides what the block shows.
import type { ComponentConfig } from '@puckeditor/core';

export function NotConnected({ editing, text }: { editing: boolean; text: string }) {
  if (!editing) return null;
  return <div className="site-colors rounded-2xl border border-dashed border-muted-foreground/50 p-8 text-center text-sm text-muted-foreground">{text}</div>;
}

// The same block (name, settings, starting values) with the note in place of its content.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function notConnected<T extends ComponentConfig<any>>(block: T, what: string): T {
  const render = ({ puck }: { puck: { isEditing: boolean } }) => <NotConnected editing={puck.isEditing} text={`${block.label}: ${what}`} />;
  return { ...block, render };
}
