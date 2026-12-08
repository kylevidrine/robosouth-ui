// "Callout box" block for the website editor: a boxed message with an optional title, text and button.
// Phone and desktop: one centered column. Stock shadcn Card and button styles (the site needs card and button
// installed). Colors: shadcn theme variables only. Every site gets it, empty.
import type { ComponentType, ReactNode } from 'react';
import type { ComponentConfig } from '@puckeditor/core';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export interface CalloutProps {
  title: string;
  text: string;
  buttonLabel: string;
  buttonLink: string;
  // Added later: no value means the centered box.
  look?: 'box' | 'note' | 'statement' | 'line';
}

type LinkComponent = ComponentType<{ to: string; className: string; children: ReactNode }>;

export function createCalloutBlock(Link: LinkComponent): ComponentConfig<CalloutProps> {
  return {
    label: 'Callout box V1',
    fields: {
      title: { type: 'text', label: 'Title (optional)' },
      text: { type: 'textarea', label: 'Text' },
      buttonLabel: { type: 'text', label: 'Button text (optional)' },
      buttonLink: { type: 'text', label: 'Button address (like /contact)' },
      look: {
        type: 'radio',
        label: 'Look',
        options: [
          { label: 'Centered box', value: 'box' },
          { label: 'Quiet note', value: 'note' },
          { label: 'Big statement', value: 'statement' },
          { label: 'Small line with a link', value: 'line' },
        ],
      },
    },
    defaultProps: { title: '', text: '', buttonLabel: '', buttonLink: '', look: 'box' },
    render: ({ title, text, buttonLabel, buttonLink, look, puck }) => {
      if (!title && !text) {
        return puck.isEditing
          ? <div className="rounded-lg border border-dashed border-border p-8 text-center text-muted-foreground">Add a message in the panel on the right.</div>
          : <></>;
      }
      if (look === 'line') {
        // The link words sit inside the sentence where they appear, otherwise after it.
        const at = buttonLabel ? text.indexOf(buttonLabel) : -1;
        const link = buttonLabel && buttonLink ? <Link to={buttonLink} className="text-primary underline">{buttonLabel}</Link> : null;
        return (
          <p className="site-colors mx-auto -mt-4! w-full max-w-3xl text-center text-xs leading-relaxed text-muted-foreground">
            {at < 0 || !link ? <>{text} {link}</> : <>{text.slice(0, at)}{link}{text.slice(at + buttonLabel.length)}</>}
          </p>
        );
      }
      if (look === 'note') {
        return (
          <div className="site-colors mx-auto w-full max-w-3xl rounded-xl border border-border bg-card p-5 text-[13px] leading-[1.7] text-muted-foreground">
            {title && <strong className="text-foreground">{title} </strong>}
            {text}
          </div>
        );
      }
      if (look === 'statement') {
        return (
          <div className="site-colors mx-auto w-full max-w-3xl rounded-xl border border-primary bg-primary/10 p-6 text-center">
            {title && <h2 className="site-heading font-(family-name:--font-heading) mb-2 whitespace-pre-line text-[22px] font-extrabold leading-tight text-primary">{title}</h2>}
            <p className="text-sm leading-relaxed text-muted-foreground">{text}</p>
          </div>
        );
      }
      return (
        <Card className="site-colors mx-auto w-full max-w-3xl">
          <CardContent className="flex flex-col items-center gap-3 px-6 text-center">
            {title && <h2 className="site-heading text-xl font-bold text-foreground">{title}</h2>}
            {text && <p className="text-sm leading-relaxed text-muted-foreground">{text}</p>}
            {buttonLabel && buttonLink && <Link to={buttonLink} className={buttonVariants()}>{buttonLabel}</Link>}
          </CardContent>
        </Card>
      );
    },
  };
}
