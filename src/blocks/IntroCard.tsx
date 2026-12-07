// "Intro card" block for the website editor: a card with a heading, text, up to two buttons that open pages, a row of
// headline numbers and a square picture. Phone: stacked, picture last; wider screens: picture beside the text.
// Stock shadcn Card and button styles (the site needs card and button installed). Colors: shadcn theme variables only.
// Offered only when the site passes introCard to createSiteBlocks; the values it passes are what a newly added block
// starts with.
import type { ComponentType, ReactNode } from 'react';
import type { ComponentConfig } from '@puckeditor/core';
import { ArrowRight } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { imageField, type MediaLibrary } from './ImagePicker';

export interface IntroCardProps {
  heading: string;
  text: string;
  button1Label: string;
  button1Link: string;
  button2Label: string;
  button2Link: string;
  stats: { value: string; label: string }[];
  imageUrl: string;
  imageAlt: string;
}

const EMPTY: IntroCardProps = {
  heading: '', text: '', button1Label: '', button1Link: '', button2Label: '', button2Link: '', stats: [], imageUrl: '', imageAlt: '',
};

type LinkComponent = ComponentType<{ to: string; className?: string; children: ReactNode }>;

export function createIntroCardBlock(Link: LinkComponent, media: MediaLibrary, startingValues: Partial<IntroCardProps>): ComponentConfig<IntroCardProps> {
  return {
    label: 'Intro card',
    fields: {
      heading: { type: 'text', label: 'Heading' },
      text: { type: 'textarea', label: 'Text' },
      button1Label: { type: 'text', label: 'First button text' },
      button1Link: { type: 'text', label: 'First button page address (like /contact)' },
      button2Label: { type: 'text', label: 'Second button text' },
      button2Link: { type: 'text', label: 'Second button page address (like /contact)' },
      stats: {
        type: 'array',
        label: 'Headline numbers',
        arrayFields: { value: { type: 'text', label: 'Number' }, label: { type: 'text', label: 'What it counts' } },
        defaultItemProps: { value: '', label: '' },
        getItemSummary: (item: { value: string; label: string }) => item.label || 'Number',
      },
      imageUrl: imageField('Picture', media),
      imageAlt: { type: 'text', label: 'Picture description' },
    },
    defaultProps: { ...EMPTY, ...startingValues },
    render: ({ heading, text, button1Label, button1Link, button2Label, button2Link, stats, imageUrl, imageAlt, puck }) => {
      if (!heading && !text && !imageUrl) {
        return puck.isEditing
          ? <div className="rounded-lg border border-dashed border-border p-8 text-center text-muted-foreground">Add a heading and text in the panel on the right.</div>
          : <></>;
      }
      return (
        <div className="mx-auto w-full max-w-5xl">
          <Card className="py-6 md:py-10">
            <CardContent className="px-6 md:px-10">
              <div className="flex flex-col gap-8 md:flex-row md:items-center md:gap-12">
                <div className="min-w-0 flex-1">
                  {heading && <h1 className="mb-4 text-3xl font-bold tracking-tight text-foreground md:text-4xl">{heading}</h1>}
                  {text && <p className="mb-7 max-w-xl whitespace-pre-line text-base leading-relaxed text-muted-foreground">{text}</p>}
                  <div className="flex flex-wrap gap-3">
                    {button1Label && button1Link && (
                      <Link to={button1Link} className={`${buttonVariants({ size: 'lg' })} gap-2`}>
                        {button1Label}
                        <ArrowRight className="size-4" />
                      </Link>
                    )}
                    {button2Label && button2Link && (
                      <Link to={button2Link} className={buttonVariants({ variant: 'outline', size: 'lg' })}>{button2Label}</Link>
                    )}
                  </div>
                  {stats.length > 0 && (
                    <div className="mt-9 grid grid-cols-3 gap-4">
                      {stats.map((s, i) => (
                        <div key={i}>
                          <p className="text-2xl font-extrabold text-primary md:text-3xl">{s.value}</p>
                          <p className="mt-0.5 text-xs text-muted-foreground">{s.label}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                {imageUrl && (
                  <div className="shrink-0 self-center">
                    <img src={imageUrl} alt={imageAlt} className="size-48 rounded-2xl border border-border object-cover md:size-56" />
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      );
    },
  };
}
