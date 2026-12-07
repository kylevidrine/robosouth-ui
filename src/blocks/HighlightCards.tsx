// "Highlight cards" block for the website editor: a stack of cards with an accent edge, each with an optional emoji,
// title, text and a button that opens a page. Phone and desktop: one column. Stock shadcn Card and button styles (the
// site needs card and button installed). Colors: shadcn theme variables only. Offered only when the site passes
// highlightCards to createSiteBlocks; the values it passes are what a newly added block starts with.
import type { ComponentType, ReactNode } from 'react';
import type { ComponentConfig } from '@puckeditor/core';
import { ArrowRight } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export interface HighlightItem {
  emoji: string;
  title: string;
  text: string;
  buttonLabel: string;
  buttonLink: string;
}

export interface HighlightCardsProps {
  cards: HighlightItem[];
}

type LinkComponent = ComponentType<{ to: string; className?: string; children: ReactNode }>;

export function createHighlightCardsBlock(Link: LinkComponent, startingValues: Partial<HighlightCardsProps>): ComponentConfig<HighlightCardsProps> {
  return {
    label: 'Highlight cards',
    fields: {
      cards: {
        type: 'array',
        label: 'Cards',
        arrayFields: {
          emoji: { type: 'text', label: 'Emoji (optional)' },
          title: { type: 'text', label: 'Title' },
          text: { type: 'textarea', label: 'Text' },
          buttonLabel: { type: 'text', label: 'Button text (optional)' },
          buttonLink: { type: 'text', label: 'Button page address (like /contact)' },
        },
        defaultItemProps: { emoji: '', title: '', text: '', buttonLabel: '', buttonLink: '' },
        getItemSummary: (item: HighlightItem) => item.title || 'Card',
      },
    },
    defaultProps: { cards: [], ...startingValues },
    render: ({ cards, puck }) => {
      if (!cards.length) {
        return puck.isEditing
          ? <div className="rounded-lg border border-dashed border-border p-8 text-center text-muted-foreground">Add cards in the panel on the right.</div>
          : <></>;
      }
      return (
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-6">
          {cards.map((c, i) => (
            <Card key={i} className="border-l-4 border-l-primary py-6 md:py-8">
              <CardContent className="px-6 md:px-8">
                <h2 className="mb-3 flex items-center gap-2 text-xl font-bold text-foreground">
                  {c.emoji && <span>{c.emoji}</span>}
                  {c.title}
                </h2>
                <p className="max-w-3xl text-base leading-relaxed text-muted-foreground">{c.text}</p>
                {c.buttonLabel && c.buttonLink && (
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
