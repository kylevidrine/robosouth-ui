// "Link cards" block for the website editor: an optional centered heading and text over cards that each open a page
// when clicked. Phone: one column; wider screens: two columns. Stock shadcn Card (the site needs card installed).
// Colors: shadcn theme variables only. Offered only when the site passes linkCards to createSiteBlocks; the values it
// passes are what a newly added block starts with.
import type { ComponentType, ReactNode } from 'react';
import type { ComponentConfig } from '@puckeditor/core';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export interface LinkCardItem {
  title: string;
  text: string;
  link: string;
}

export interface LinkCardsProps {
  heading: string;
  text: string;
  cards: LinkCardItem[];
}

type LinkComponent = ComponentType<{ to: string; className?: string; children: ReactNode }>;

export function createLinkCardsBlock(Link: LinkComponent, startingValues: Partial<LinkCardsProps>): ComponentConfig<LinkCardsProps> {
  return {
    label: 'Link cards',
    fields: {
      heading: { type: 'text', label: 'Heading (optional)' },
      text: { type: 'textarea', label: 'Text under the heading (optional)' },
      cards: {
        type: 'array',
        label: 'Cards',
        arrayFields: {
          title: { type: 'text', label: 'Title' },
          text: { type: 'textarea', label: 'Text' },
          link: { type: 'text', label: 'Page address it opens (like /contact)' },
        },
        defaultItemProps: { title: '', text: '', link: '' },
        getItemSummary: (item: LinkCardItem) => item.title || 'Card',
      },
    },
    defaultProps: { heading: '', text: '', cards: [], ...startingValues },
    render: ({ heading, text, cards, puck }) => {
      if (!heading && !text && !cards.length) {
        return puck.isEditing
          ? <div className="rounded-lg border border-dashed border-border p-8 text-center text-muted-foreground">Add a heading or cards in the panel on the right.</div>
          : <></>;
      }
      return (
        <div className="flex flex-col gap-8">
          {(heading || text) && (
            <div className="flex flex-col gap-2 text-center">
              {heading && <h2 className="text-3xl font-bold tracking-tight text-foreground">{heading}</h2>}
              {text && <p className="text-lg text-muted-foreground">{text}</p>}
            </div>
          )}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {cards.map((card, i) => {
              const body = (
                <Card className="h-full transition-colors hover:border-primary">
                  <CardHeader>
                    <CardTitle className="text-base">{card.title}</CardTitle>
                  </CardHeader>
                  {card.text && (
                    <CardContent>
                      <p className="text-sm text-muted-foreground">{card.text}</p>
                    </CardContent>
                  )}
                </Card>
              );
              return card.link ? <Link key={i} to={card.link}>{body}</Link> : <div key={i}>{body}</div>;
            })}
          </div>
        </div>
      );
    },
  };
}
