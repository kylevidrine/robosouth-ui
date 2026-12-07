// "Support card" block for the website editor: one centered card with a heading, two lines of text and a page hosted
// somewhere else (for example a remote support sign-in box) shown in a frame. Only https addresses are shown.
// Phone and desktop: one centered column. Stock shadcn Card (the site needs card installed). Colors: shadcn theme
// variables only. Offered only when the site passes supportCard to createSiteBlocks; the values it passes are what a
// newly added block starts with, so no business's details are built in here.
import type { ComponentConfig } from '@puckeditor/core';
import { Card, CardContent } from '@/components/ui/card';
import { httpsUrl } from './EmbeddedForm';

export interface SupportCardProps {
  heading: string;
  subheading: string;
  instructions: string;
  frameUrl: string;
  height: number;
}

const EMPTY: SupportCardProps = { heading: '', subheading: '', instructions: '', frameUrl: '', height: 150 };

export function createSupportCardBlock(startingValues: Partial<SupportCardProps>): ComponentConfig<SupportCardProps> {
  return {
    label: 'Support card',
    fields: {
      heading: { type: 'text', label: 'Heading' },
      subheading: { type: 'text', label: 'Line under the heading' },
      instructions: { type: 'textarea', label: 'Instructions' },
      frameUrl: { type: 'text', label: 'Support box web address (must start with https://)' },
      height: { type: 'number', label: 'Support box height in pixels', min: 100 },
    },
    defaultProps: { ...EMPTY, ...startingValues },
    render: ({ heading, subheading, instructions, frameUrl, height, puck }) => {
      const src = httpsUrl(frameUrl);
      if (!heading && !subheading && !instructions && !src && !puck.isEditing) return <></>;
      return (
        <div className="mx-auto w-full max-w-xl py-6">
          <Card className="py-6 text-center lg:py-10">
            <CardContent className="px-6 lg:px-10">
              {heading && <h1 className="mb-3 text-3xl font-bold tracking-tight text-foreground md:text-4xl">{heading}</h1>}
              {subheading && <p className="mb-3 text-base text-muted-foreground">{subheading}</p>}
              {instructions && <p className="mb-4 whitespace-pre-line text-base text-muted-foreground">{instructions}</p>}
              {src ? (
                <iframe src={src} title={heading || 'Support'} className="w-full border-0" style={{ height }} />
              ) : (
                puck.isEditing && (
                  <div className="rounded-lg border border-dashed border-border p-8 text-muted-foreground">
                    Add the support box web address (starting with https://) in the panel on the right.
                  </div>
                )
              )}
            </CardContent>
          </Card>
        </div>
      );
    },
  };
}
