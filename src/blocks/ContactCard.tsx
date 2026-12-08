// "Contact card" block for the website editor: a narrow digital business card with a small label, a name, a
// "save contact" button for a contact file, and one button per way to reach them. Phone and desktop: one centered
// column. Stock shadcn Card and button styles (the site needs card and button installed) with lucide-react icons.
// Colors and fonts: shadcn theme variables only; "site-colors" and "site-heading" (site-theme.css) make them follow a
// website's saved colors and heading font. Every site gets it, empty.
import type { ComponentConfig } from '@puckeditor/core';
import { Download, Globe, Link2, Mail, Music2, Phone } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

const ICONS = { phone: Phone, email: Mail, website: Globe, link: Link2, music: Music2 };

export interface ContactCardLink {
  icon: keyof typeof ICONS;
  label: string;
  url: string;
}

export interface ContactCardProps {
  label: string;
  sublabel: string;
  name: string;
  saveLabel: string;
  saveFile: string;
  links: ContactCardLink[];
}

const EMPTY: ContactCardProps = { label: '', sublabel: '', name: '', saveLabel: '', saveFile: '', links: [] };

// Phone, email, web and same-site addresses only.
const safe = (url: string) => /^(tel:|mailto:|https:\/\/|\/(?!\/))/.test(url);

export function createContactCardBlock(startingValues: Partial<ContactCardProps>): ComponentConfig<ContactCardProps> {
  return {
    label: 'Contact card V1',
    fields: {
      label: { type: 'text', label: 'Small label at the top' },
      sublabel: { type: 'text', label: 'Line under the label' },
      name: { type: 'text', label: 'Name' },
      saveLabel: { type: 'text', label: 'Save button text' },
      saveFile: { type: 'text', label: 'Contact file address' },
      links: {
        type: 'array',
        label: 'Buttons',
        arrayFields: {
          icon: {
            type: 'select',
            label: 'Icon',
            options: [
              { label: 'Phone', value: 'phone' },
              { label: 'Email', value: 'email' },
              { label: 'Website', value: 'website' },
              { label: 'Link', value: 'link' },
              { label: 'Music', value: 'music' },
            ],
          },
          label: { type: 'text', label: 'Text' },
          url: { type: 'text', label: 'Address (tel:, mailto: or https://)' },
        },
        defaultItemProps: { icon: 'link', label: '', url: '' },
        getItemSummary: (item: ContactCardLink) => item.label || 'Button',
      },
    },
    defaultProps: { ...EMPTY, ...startingValues },
    render: ({ label, sublabel, name, saveLabel, saveFile, links, puck }) => {
      if (!label && !name && !links.length) {
        return puck.isEditing
          ? <div className="rounded-lg border border-dashed border-border p-8 text-center text-muted-foreground">Add a name and buttons in the panel on the right.</div>
          : <></>;
      }
      return (
        <div className="site-colors mx-auto w-full max-w-sm">
          <Card className="py-6 text-center">
            <CardContent className="px-6">
              {label && <p className="text-xs font-semibold uppercase tracking-widest text-primary">{label}</p>}
              {sublabel && <p className="mb-4 text-sm text-muted-foreground">{sublabel}</p>}
              {name && <h1 className="site-heading mb-6 text-2xl font-bold text-foreground">{name}</h1>}
              {saveLabel && saveFile && safe(saveFile) && (
                <a href={saveFile} className={`${buttonVariants()} mb-6 h-12 w-full gap-2 text-base font-semibold`}>
                  <Download className="size-5" />
                  {saveLabel}
                </a>
              )}
              <div className="flex flex-col gap-3">
                {links.filter((l) => l.label && safe(l.url)).map((l, i) => {
                  const Icon = ICONS[l.icon] ?? Link2;
                  const web = l.url.startsWith('https://');
                  return (
                    <a key={i} href={l.url} target={web ? '_blank' : undefined} rel={web ? 'noopener noreferrer' : undefined}
                      className={`${buttonVariants({ variant: 'outline' })} h-11 w-full justify-center gap-2`}>
                      <Icon className="size-4 text-primary" />
                      {l.label}
                    </a>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      );
    },
  };
}
