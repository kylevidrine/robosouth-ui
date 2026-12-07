// "Widget stack" block for the website editor: a column of live widgets hosted somewhere else, each in its own frame.
// A widget that posts an "asn-widget-height" message grows its frame to fit. Only https addresses are shown.
// Phone and desktop: one centered column. No shadcn components. Offered only when the site passes widgetStack to
// createSiteBlocks; the values it passes are what a newly added block starts with.
import { useEffect, useRef } from 'react';
import type { ComponentConfig } from '@puckeditor/core';
import { httpsUrl } from './EmbeddedForm';

export interface WidgetItem {
  title: string;
  url: string;
  height: number;
}

export interface WidgetStackProps {
  widgets: WidgetItem[];
}

function WidgetFrame({ title, url, height }: WidgetItem) {
  const ref = useRef<HTMLIFrameElement>(null);
  const src = httpsUrl(url);

  useEffect(() => {
    // The editor draws blocks inside its own preview window, so listen on the frame's window.
    const view = ref.current?.ownerDocument.defaultView;
    if (!view) return;
    const onMessage = (e: MessageEvent) => {
      if (e.data?.type === 'asn-widget-height' && e.source === ref.current?.contentWindow) {
        ref.current!.style.height = `${e.data.height}px`;
      }
    };
    view.addEventListener('message', onMessage);
    return () => view.removeEventListener('message', onMessage);
  }, [src]);

  if (!src) return null;
  return <iframe ref={ref} src={src} title={title || 'Widget'} className="w-full rounded-xl border-0" style={{ height }} />;
}

export function createWidgetStackBlock(startingValues: Partial<WidgetStackProps>): ComponentConfig<WidgetStackProps> {
  return {
    label: 'Widget stack',
    fields: {
      widgets: {
        type: 'array',
        label: 'Widgets',
        arrayFields: {
          title: { type: 'text', label: 'Name' },
          url: { type: 'text', label: 'Widget web address (must start with https://)' },
          height: { type: 'number', label: 'Starting height in pixels', min: 20 },
        },
        defaultItemProps: { title: '', url: '', height: 400 },
        getItemSummary: (item: WidgetItem) => item.title || 'Widget',
      },
    },
    defaultProps: { widgets: [], ...startingValues },
    render: ({ widgets, puck }) => {
      if (!widgets.some((w) => httpsUrl(w.url))) {
        return puck.isEditing
          ? <div className="rounded-lg border border-dashed border-border p-8 text-center text-muted-foreground">Add widgets in the panel on the right.</div>
          : <></>;
      }
      return (
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 py-6">
          {widgets.map((w, i) => <WidgetFrame key={i} {...w} />)}
        </div>
      );
    },
  };
}
