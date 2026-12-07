// "Contact section with form" block for the website editor: one card with two columns. Left: heading, text, and two
// small icon items (a phone number visitors can tap to call, and a second short note). Right: a form hosted somewhere
// else (for example an n8n form) shown in a frame, with the same https-only rule as the Embedded form block.
// Phone: stacked (text above the form); desktop: side by side. Stock shadcn Card (the site needs card installed) and
// lucide-react icons. Colors: shadcn theme variables only.
// Offered only when the site passes contactSection to createSiteBlocks; the values it passes are what a newly added
// block starts with, so no business's details are built in here.
import type { ComponentConfig } from '@puckeditor/core';
import { MessageSquare, Phone } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { httpsUrl } from './EmbeddedForm';

export interface ContactSectionProps {
  heading: string;
  text: string;
  phoneLabel: string;
  phone: string;
  noteLabel: string;
  note: string;
  formUrl: string;
  height: number;
}

const EMPTY: ContactSectionProps = {
  heading: '', text: '', phoneLabel: '', phone: '', noteLabel: '', note: '', formUrl: '', height: 750,
};

export function createContactSectionBlock(startingValues: Partial<ContactSectionProps>): ComponentConfig<ContactSectionProps> {
  return {
    label: 'Contact section with form',
    fields: {
      heading: { type: 'text', label: 'Heading' },
      text: { type: 'textarea', label: 'Text under the heading' },
      phoneLabel: { type: 'text', label: 'Title above the phone number' },
      phone: { type: 'text', label: 'Phone number' },
      noteLabel: { type: 'text', label: 'Second item title (optional)' },
      note: { type: 'text', label: 'Second item text (optional)' },
      formUrl: { type: 'text', label: 'Form web address (must start with https://)' },
      height: { type: 'number', label: 'Form height in pixels', min: 200 },
    },
    defaultProps: { ...EMPTY, ...startingValues },
    render: ({ heading, text, phoneLabel, phone, noteLabel, note, formUrl, height, puck }) => {
      const src = httpsUrl(formUrl);
      if (!heading && !text && !phone && !note && !src && !puck.isEditing) return <></>;
      return (
        <div className="mx-auto w-full max-w-5xl py-6">
          <Card className="py-6 lg:py-10">
            <CardContent className="px-6 lg:px-10">
              <div className="flex flex-col gap-8 lg:flex-row lg:gap-12">
                <div className="min-w-0 flex-1 lg:self-center">
                  {heading && <h1 className="mb-4 text-3xl font-bold tracking-tight text-foreground md:text-4xl">{heading}</h1>}
                  {text && <p className="mb-8 max-w-md whitespace-pre-line text-base leading-relaxed text-muted-foreground">{text}</p>}
                  <div className="flex flex-wrap gap-8">
                    {(phoneLabel || phone) && (
                      <div className="flex items-start gap-3">
                        <Phone className="mt-0.5 size-5 shrink-0 text-primary" />
                        <div>
                          {phoneLabel && <p className="text-sm font-bold text-foreground">{phoneLabel}</p>}
                          {phone && <a href={`tel:${phone.replace(/[^\d+]/g, '')}`} className="text-sm text-muted-foreground hover:underline">{phone}</a>}
                        </div>
                      </div>
                    )}
                    {(noteLabel || note) && (
                      <div className="flex items-start gap-3">
                        <MessageSquare className="mt-0.5 size-5 shrink-0 text-primary" />
                        <div>
                          {noteLabel && <p className="text-sm font-bold text-foreground">{noteLabel}</p>}
                          {note && <p className="text-sm text-muted-foreground">{note}</p>}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                {/* n8n's form has a fixed 448px width, so the desktop column stays wider than that plus a scrollbar. */}
                <div className="w-full shrink-0 lg:w-[520px]">
                  {src ? (
                    <iframe src={src} title={heading || 'Contact form'} className="w-full rounded-lg border-0" style={{ height }} />
                  ) : (
                    puck.isEditing && (
                      <div className="rounded-lg border border-dashed border-border p-8 text-center text-muted-foreground">
                        Add the form's web address (starting with https://) in the panel on the right.
                      </div>
                    )
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      );
    },
  };
}
