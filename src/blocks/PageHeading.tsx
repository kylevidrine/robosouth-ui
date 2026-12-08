// "Page heading" block for the website editor: an optional small label, a large title with an optional highlighted
// ending, an intro paragraph and an optional note. Phone and desktop: one centered column. No shadcn components.
// Colors: shadcn theme variables only. Every site gets it, empty.
import type { ComponentConfig } from '@puckeditor/core';

export interface PageHeadingProps {
  label: string;
  title: string;
  highlight: string;
  text: string;
  note: string;
  // Added later: no value means the large size.
  size?: 'large' | 'regular' | 'section';
}

export const pageHeadingBlock: ComponentConfig<PageHeadingProps> = {
  label: 'Page heading V1',
  fields: {
    label: { type: 'text', label: 'Small label above the title (optional)' },
    title: { type: 'textarea', label: 'Title (a new line starts a new line)' },
    highlight: { type: 'text', label: 'Highlighted words: part of the title, or an ending (optional)' },
    text: { type: 'textarea', label: 'Text under the title (optional)' },
    note: { type: 'text', label: 'Short note under the text (optional)' },
    size: { type: 'radio', label: 'Title size', options: [{ label: 'Large', value: 'large' }, { label: 'Regular', value: 'regular' }, { label: 'Section heading', value: 'section' }] },
  },
  defaultProps: { label: '', title: '', highlight: '', text: '', note: '', size: 'large' },
  render: ({ label, title, highlight, text, note, size, puck }) => {
    if (!title && !highlight && !text) {
      return puck.isEditing
        ? <div className="rounded-lg border border-dashed border-border p-8 text-center text-muted-foreground">Add a title in the panel on the right.</div>
        : <></>;
    }
    // The highlighted words are colored where they appear in the title, otherwise added after it.
    const at = highlight ? title.indexOf(highlight) : -1;
    const heading = (
      <>
        {at < 0 ? title : title.slice(0, at)}
        {highlight && <span className="text-primary">{at < 0 ? ` ${highlight}` : highlight}</span>}
        {at >= 0 && title.slice(at + highlight.length)}
      </>
    );
    if (size === 'section') return <h2 className="site-heading site-colors mb-4! text-xl font-bold text-foreground">{heading}</h2>;
    if (size === 'regular') {
      return (
        <div className="site-colors mx-auto mb-8! flex w-full max-w-3xl flex-col gap-4">
          {label && <p className="text-xs font-bold uppercase tracking-widest text-primary">{label}</p>}
          <h1 className="site-heading text-3xl font-bold tracking-tight text-foreground">{heading}</h1>
          {text && <p className="max-w-2xl text-base leading-relaxed text-muted-foreground">{text}</p>}
          {note && <p className="text-sm font-medium text-primary">{note}</p>}
        </div>
      );
    }
    return (
      <div className="site-colors mx-auto flex w-full max-w-3xl flex-col items-start gap-5 border-b border-border pb-12">
        {label && <p className="rounded-full bg-primary/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-primary">{label}</p>}
        <h1 className="site-heading whitespace-pre-line text-[clamp(32px,6vw,52px)] font-extrabold leading-[1.05] text-foreground">{heading}</h1>
        {text && <p className="max-w-[540px] text-base leading-[1.7] text-muted-foreground">{text}</p>}
        {note && <p className="rounded-lg border border-primary bg-primary/10 px-4 py-2 text-sm font-medium text-primary">{note}</p>}
      </div>
    );
  },
};
