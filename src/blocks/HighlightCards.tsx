// "Highlight cards" block for the website editor: a stack of cards with an accent edge, each with an optional emoji,
// title, optional badges, text and a button that opens a page. Phone and desktop: one column. Stock shadcn Card, Badge and button styles (the
// Colors: shadcn theme variables only. Every site gets it, empty.
import type { ComponentType, ReactNode } from 'react';
import type { ComponentConfig } from '@puckeditor/core';
import { ArrowRight, ExternalLink } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export interface HighlightItem {
  emoji: string;
  title: string;
  text: string;
  buttonLabel: string;
  buttonLink: string;
  // Added later: short labels shown under the title, separated by commas.
  badges?: string;
}

export interface HighlightCardsProps {
  cards: HighlightItem[];
  // Added later: no value means the original size and width.
  size?: 'normal' | 'compact';
  width?: 'narrow' | 'full';
}

type LinkComponent = ComponentType<{ to: string; className: string; children: ReactNode }>;

export function createHighlightCardsBlock(Link: LinkComponent, startingValues: Partial<HighlightCardsProps>): ComponentConfig<HighlightCardsProps> {
  return {
    label: 'Highlight cards V1',
    fields: {
      cards: {
        type: 'array',
        label: 'Cards',
        arrayFields: {
          emoji: { type: 'text', label: 'Emoji (optional)' },
          title: { type: 'text', label: 'Title' },
          badges: { type: 'text', label: 'Badges (optional, separate with commas)' },
          text: { type: 'textarea', label: 'Text' },
          buttonLabel: { type: 'text', label: 'Button text (optional)' },
          buttonLink: { type: 'text', label: 'Button page address (like /contact)' },
        },
        defaultItemProps: { emoji: '', title: '', badges: '', text: '', buttonLabel: '', buttonLink: '' },
        getItemSummary: (item: HighlightItem) => item.title || 'Card',
      },
      size: { type: 'radio', label: 'Card size', options: [{ label: 'Normal', value: 'normal' }, { label: 'Compact', value: 'compact' }] },
      width: { type: 'radio', label: 'Width', options: [{ label: 'Narrow', value: 'narrow' }, { label: 'Full', value: 'full' }] },
    },
    defaultProps: { cards: [], ...startingValues },
    render: ({ cards, size, width, puck }) => {
      if (!cards.length) {
        return puck.isEditing
          ? <div className="rounded-lg border border-dashed border-border p-8 text-center text-muted-foreground">Add cards in the panel on the right.</div>
          : <></>;
      }
      return (
        <div className={`site-colors mx-auto flex w-full flex-col ${width === 'full' ? '' : 'max-w-5xl'} ${size === 'compact' ? 'gap-4' : 'gap-6'}`}>
          {cards.map((c, i) => (
            <Card key={i} className="border-l-4 border-l-primary py-6 md:py-8">
              <CardContent className="px-6 md:px-8">
                <h2 className={`site-heading flex items-center gap-2 font-bold text-foreground ${size === 'compact' ? 'mb-2 text-lg' : 'mb-3 text-xl'}`}>
                  {c.emoji && <span>{c.emoji}</span>}
                  {c.title}
                </h2>
                {c.badges && (
                  <div className="mb-3 flex flex-wrap gap-2">
                    {c.badges.split(',').map((b) => b.trim()).filter(Boolean).map((b) => <Badge key={b} variant="outline">{b}</Badge>)}
                  </div>
                )}
                <p className={`max-w-3xl leading-relaxed text-muted-foreground ${size === 'compact' ? 'text-sm' : 'text-base'}`}>{c.text}</p>
                {c.buttonLabel && c.buttonLink && size === 'compact' && (
                  <a href={c.buttonLink} target="_blank" rel="noopener noreferrer" className={`${buttonVariants()} mt-3 gap-2 rounded-full`}>
                    {c.buttonLabel}
                    <ExternalLink className="size-3.5" />
                  </a>
                )}
                {c.buttonLabel && c.buttonLink && size !== 'compact' && (
                  <Link to={c.buttonLink} className={`${buttonVariants()} mt-4 gap-2`}>
                    {c.buttonLabel}
                    <ArrowRight className="size-4" />
                  </Link>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      );
    },
  };
}
