// "Point list" block for the website editor: an optional small heading and intro over a list of points shown as a
// bulleted list, numbered steps, small boxes, centered boxes, small chips,
// tagged rows, a story panel or a two-column comparison. Phone: one column; boxes go two across on wider screens.
// Stock shadcn Card (the site needs card installed). Colors: shadcn theme variables only. Every site gets it, empty.
import type { ReactNode } from 'react';
import type { ComponentConfig } from '@puckeditor/core';
import { Card, CardContent } from '@/components/ui/card';

export interface PointItem {
  mark: string;
  title: string;
  text: string;
}

export interface PointListProps {
  heading: string;
  intro: string;
  layout: 'bullets' | 'numbered' | 'boxes' | 'centered' | 'chips' | 'tagged' | 'story' | 'compare';
  panelTitle?: string;
  points: PointItem[];
}

export const pointListBlock: ComponentConfig<PointListProps> = {
  label: 'Point list V1',
  fields: {
    heading: { type: 'text', label: 'Small heading (optional)' },
    intro: { type: 'textarea', label: 'Text under the heading (optional)' },
    layout: {
      type: 'radio',
      label: 'Shown as',
      options: [
        { label: 'Bulleted list', value: 'bullets' },
        { label: 'Numbered steps', value: 'numbered' },
        { label: 'Boxes', value: 'boxes' },
        { label: 'Centered boxes, three across', value: 'centered' },
        { label: 'Small chips, three across', value: 'chips' },
        { label: 'Panel with tagged rows', value: 'tagged' },
        { label: 'Panel: first point explains, second stands out', value: 'story' },
        { label: 'Two-column comparison (third point stands out under it)', value: 'compare' },
      ],
    },
    panelTitle: { type: 'text', label: 'Title inside the panel (tagged rows and comparison)' },
    points: {
      type: 'array',
      label: 'Points',
      arrayFields: {
        mark: { type: 'text', label: 'Emoji or tag (optional)' },
        title: { type: 'text', label: 'Bold words (optional)' },
        text: { type: 'textarea', label: 'Text' },
      },
      defaultItemProps: { mark: '', title: '', text: '' },
      getItemSummary: (item: PointItem) => item.title || item.text || 'Point',
    },
  },
  defaultProps: { heading: '', intro: '', layout: 'bullets', panelTitle: '', points: [] },
  render: ({ heading, intro, layout, panelTitle, points, puck }) => {
    if (!heading && !intro && !points.length) {
      return puck.isEditing
        ? <div className="rounded-lg border border-dashed border-border p-8 text-center text-muted-foreground">Add points in the panel on the right.</div>
        : <></>;
    }
    const statement = (p: PointItem) => (
      <div className="rounded-lg border border-primary bg-primary/10 p-6 text-center">
        <p className="site-heading font-(family-name:--font-heading) mb-2 whitespace-pre-line text-[22px] font-extrabold leading-tight text-primary">{p.title}</p>
        <p className="text-sm leading-relaxed text-muted-foreground">{p.text}</p>
      </div>
    );
    const panelHead = (title?: string, text?: string) => (title || text) ? (
      <div>
        {title && <p className="site-heading font-(family-name:--font-heading) mb-2 text-xl font-bold text-foreground">{title}</p>}
        {text && <p className="text-sm leading-relaxed text-muted-foreground">{text}</p>}
      </div>
    ) : null;
    let body: ReactNode;
    if (layout === 'story') {
      body = (
        <Card className="py-8">
          <CardContent className="flex flex-col gap-6 px-8">
            {panelHead(points[0]?.title, points[0]?.text)}
            {points.slice(1).map((p, i) => <div key={i}>{statement(p)}</div>)}
          </CardContent>
        </Card>
      );
    } else if (layout === 'compare') {
      const columns = (
        <div className={panelTitle ? 'grid grid-cols-2 gap-3' : 'grid grid-cols-1 overflow-hidden rounded-xl border border-border bg-card'}>
          {points.slice(0, 2).map((p, i) => (
            <div key={i} className={`${panelTitle ? 'rounded-lg border px-4 py-5' : 'p-7'} ${i === 1 ? 'border-primary bg-primary/10' : 'border-border'} ${!panelTitle && i === 0 ? 'border-b' : ''}`}>
              <p className={`mb-3 text-xs font-bold uppercase tracking-wider ${i === 1 ? 'text-primary' : 'text-muted-foreground'}`}>{p.title}</p>
              {p.text.split('\n').map((line, n) => (
                <p key={n} className="border-border py-1.5 text-sm leading-relaxed text-foreground/80 not-last:border-b">{line}</p>
              ))}
            </div>
          ))}
        </div>
      );
      body = panelTitle ? (
        <Card className="py-8">
          <CardContent className="flex flex-col gap-6 px-8">
            {panelHead(panelTitle, intro)}
            {columns}
            {points[2] && statement(points[2])}
          </CardContent>
        </Card>
      ) : columns;
    } else if (layout === 'tagged') {
      body = (
        <Card className="py-8">
          <CardContent className="flex flex-col gap-6 px-8">
            {panelHead(panelTitle, intro)}
            <div className="flex flex-col gap-2.5">
              {points.map((p, i) => (
                <div key={i} className="flex items-start gap-3 rounded-lg border border-border bg-muted px-4 py-3.5">
                  {p.mark && <span className="mt-0.5 shrink-0 rounded-full bg-primary px-2 py-0.5 text-[9px] font-bold uppercase tracking-widest text-primary-foreground">{p.mark}</span>}
                  <div>
                    <p className="text-[13px] font-semibold text-foreground">{p.title}</p>
                    <p className="text-xs leading-relaxed text-muted-foreground">{p.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      );
    } else if (layout === 'chips') {
      body = (
        <div className="grid grid-cols-3 gap-2.5">
          {points.map((p, i) => (
            <div key={i} className="flex items-center justify-center gap-2 rounded-lg border border-border bg-card px-3 py-2.5 text-center text-[13px] text-foreground/80">
              {p.mark && <span className="text-[10px]">{p.mark}</span>}
              {p.title} {p.text}
            </div>
          ))}
        </div>
      );
    } else if (layout === 'centered') {
      body = (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {points.map((p, i) => (
            <div key={i} className="rounded-xl border border-border bg-card px-4 py-5 text-center">
              {p.mark && <p className="mb-2.5 text-[28px]">{p.mark}</p>}
              <p className="site-heading font-(family-name:--font-heading) mb-1.5 text-[15px] font-bold text-foreground">{p.title}</p>
              <p className="text-xs leading-relaxed text-muted-foreground">{p.text}</p>
            </div>
          ))}
        </div>
      );
    } else {
      body = (
        <div className={layout === 'boxes' ? 'grid grid-cols-1 gap-3 sm:grid-cols-2' : 'flex flex-col gap-3'}>
          {points.map((p, i) => (
            <Card key={i} className="py-4">
              <CardContent className={layout === 'boxes' ? 'flex flex-col gap-2 px-5' : 'flex items-start gap-3.5 px-5'}>
                {layout === 'bullets' && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" />}
                {layout === 'numbered' && <span className="site-heading font-(family-name:--font-heading) min-w-7 shrink-0 text-2xl font-extrabold leading-none text-primary">{i + 1}</span>}
                {layout === 'boxes' && p.mark && <span className="text-2xl">{p.mark}</span>}
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {p.title && <strong className={`font-semibold text-foreground ${layout === 'bullets' ? '' : 'block'}`}>{p.title} </strong>}
                  {p.text}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      );
    }
    const introAbove = intro && layout !== 'tagged' && !(layout === 'compare' && panelTitle);
    return (
      <div className="site-colors mx-auto flex w-full max-w-3xl flex-col gap-6">
        {heading && <h2 className="site-heading text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{heading}</h2>}
        {introAbove && <p className="text-base leading-relaxed text-muted-foreground">{intro}</p>}
        {body}
      </div>
    );
  },
};
