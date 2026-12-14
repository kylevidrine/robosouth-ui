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
  icon: keyof typeof ICONS | 'none';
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
  moreLinks?: ContactCardLink[]; // a second group under a dividing line
}

const EMPTY: ContactCardProps = { label: '', sublabel: '', name: '', saveLabel: '', saveFile: '', links: [] };

// Phone, email, web and same-site addresses only.
const safe = (url: string) => /^(tel:|mailto:|https:\/\/|\/(?!\/))/.test(url);

// One editable list of buttons.
const buttonList = (label: string) => ({
  type: 'array' as const,
  label,
  arrayFields: {
    icon: {
      type: 'select' as const,
      label: 'Icon',
      options: [
        { label: 'Phone', value: 'phone' },
        { label: 'Email', value: 'email' },
        { label: 'Website', value: 'website' },
        { label: 'Link', value: 'link' },
        { label: 'Music', value: 'music' },
        { label: 'No icon', value: 'none' },
      ],
    },
    label: { type: 'text' as const, label: 'Text' },
    url: { type: 'text' as const, label: 'Address (tel:, mailto: or https://)' },
  },
  defaultItemProps: { icon: 'link' as const, label: '', url: '' },
  getItemSummary: (item: ContactCardLink) => item.label || 'Button',
});

function Buttons({ links }: { links: ContactCardLink[] }) {
  return (
    <div className="flex flex-col gap-3">
      {links.map((l, i) => {
        const Icon = l.icon === 'none' ? null : ICONS[l.icon] ?? Link2;
        const web = l.url.startsWith('https://');
        return (
          <a key={i} href={l.url} target={web ? '_blank' : undefined} rel={web ? 'noopener noreferrer' : undefined}
            className={`${buttonVariants({ variant: 'outline' })} h-11 w-full justify-center gap-2`}>
            {Icon && <Icon className="size-4 text-primary" />}
            {l.label}
          </a>
        );
      })}
    </div>
  );
}

const usable = (links: ContactCardLink[]) => links.filter((l) => l.label && safe(l.url));

export function createContactCardBlock(startingValues: Partial<ContactCardProps>): ComponentConfig<ContactCardProps> {
  return {
    label: 'Contact card V1',
    fields: {
      label: { type: 'text', label: 'Small label at the top' },
      sublabel: { type: 'text', label: 'Line under the label' },
      name: { type: 'text', label: 'Name' },
      saveLabel: { type: 'text', label: 'Save button text' },
      saveFile: { type: 'text', label: 'Contact file address' },
      links: buttonList('Buttons'),
      moreLinks: buttonList('Buttons under a dividing line'),
    },
    defaultProps: { ...EMPTY, ...startingValues },
    render: ({ label, sublabel, name, saveLabel, saveFile, links, moreLinks, puck }) => {
      if (!label && !name && !links.length && !moreLinks?.length) {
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
              <Buttons links={usable(links)} />
              {usable(moreLinks ?? []).length > 0 && (
                <div className="mt-6 border-t border-border pt-4">
                  <Buttons links={usable(moreLinks ?? [])} />
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      );
    },
  };
}
