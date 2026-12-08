// "Price cards" block for the website editor: an optional small heading, plan cards (name, price, text, button) and an
// optional line underneath. Phone: one column; two across on wider screens (a single plan stays full width).
// Stock shadcn Card and button styles (the site needs card and button installed). Colors: shadcn theme variables only.
// Every site gets it, empty.
import type { ComponentType, ReactNode } from 'react';
import type { ComponentConfig } from '@puckeditor/core';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { SponsorRequest, type SponsorSource } from './AppBlocks';
import { NotConnected } from './NotConnected';

export interface PricePlan {
  name: string;
  price: string;
  suffix: string;
  caption: string;
  text: string;
  buttonLabel: string;
  buttonLink: string;
  look: 'normal' | 'featured' | 'faded';
  // Added later; no value means 'link'.
  buttonOpens?: 'link' | 'sponsor';
}

export interface PriceCardsProps {
  heading: string;
  plans: PricePlan[];
  note: string;
  // Added later. 'badge' shows the line under the price as a tag on the card's top edge; 'tier' keeps it under the price.
  style?: 'badge' | 'tier' | 'row';
  align?: 'left' | 'center';
  buttonLabel?: string;
  buttonLink?: string;
}

type LinkComponent = ComponentType<{ to: string; className: string; children: ReactNode }>;

export function createPriceCardsBlock(Link: LinkComponent, sponsor?: SponsorSource): ComponentConfig<PriceCardsProps> {
  return {
    label: 'Price cards V1',
    fields: {
      heading: { type: 'text', label: 'Small heading (optional)' },
      plans: {
        type: 'array',
        label: 'Plans',
        arrayFields: {
          name: { type: 'text', label: 'Plan name' },
          price: { type: 'text', label: 'Price' },
          suffix: { type: 'text', label: 'After the price, like / mo (optional)' },
          caption: { type: 'text', label: 'Short line or tag (optional)' },
          text: { type: 'textarea', label: 'Description' },
          buttonOpens: {
            type: 'radio',
            label: 'Button opens',
            options: [{ label: 'A link', value: 'link' }, { label: 'Sponsor request form', value: 'sponsor' }],
          },
          buttonLabel: { type: 'textarea', label: 'Button text (optional; one line per button)' },
          buttonLink: { type: 'textarea', label: 'Button address, one line per button (empty shows it switched off)' },
          look: {
            type: 'radio',
            label: 'Look',
            options: [
              { label: 'Normal', value: 'normal' },
              { label: 'Stands out', value: 'featured' },
              { label: 'Faded (not available)', value: 'faded' },
            ],
          },
        },
        defaultItemProps: { name: '', price: '', suffix: '', caption: '', text: '', buttonLabel: '', buttonLink: '', look: 'normal', buttonOpens: 'link' },
        getItemSummary: (item: PricePlan) => item.name || 'Plan',
      },
      buttonLabel: { type: 'text', label: 'Wide button under the plans (optional)' },
      buttonLink: { type: 'text', label: 'Wide button address' },
      note: { type: 'textarea', label: 'Line under the plans (optional)' },
      style: { type: 'radio', label: 'Card style', options: [{ label: 'Tag on top', value: 'badge' }, { label: 'Tiers', value: 'tier' }, { label: 'Single row', value: 'row' }] },
      align: { type: 'radio', label: 'Text', options: [{ label: 'Left', value: 'left' }, { label: 'Centered', value: 'center' }] },
    },
    defaultProps: { heading: '', plans: [], note: '', style: 'badge', align: 'left', buttonLabel: '', buttonLink: '' },
    render: ({ heading, plans, note, style, align, buttonLabel, buttonLink, puck }) => {
      if (!plans.length) {
        return puck.isEditing
          ? <div className="rounded-lg border border-dashed border-border p-8 text-center text-muted-foreground">Add plans in the panel on the right.</div>
          : <></>;
      }
      const tier = style === 'tier';
      const center = align === 'center';
      const buttons = (p: PricePlan) => {
        if (p.buttonOpens === 'sponsor') {
          return sponsor
            ? <SponsorRequest label={p.buttonLabel} source={sponsor} wide />
            : <NotConnected editing={puck.isEditing} text="This site has nowhere to send sponsor requests yet." />;
        }
        const links = p.buttonLink.split('\n');
        return p.buttonLabel.split('\n').filter(Boolean).map((label, n) => (links[n]
          ? <Link key={n} to={links[n]} className={`${buttonVariants({ size: 'lg' })} w-full`}>{label}</Link>
          : <span key={n} className={`${buttonVariants({ variant: 'secondary', size: 'lg' })} w-full opacity-60`}>{label}</span>));
      };
      return (
        <div className="site-colors mx-auto flex w-full max-w-3xl flex-col gap-5">
          {heading && <h2 className="site-heading mb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{heading}</h2>}
          {style === 'row' ? plans.map((p, i) => (
            <Card key={i} className="py-5">
              <CardContent className="flex flex-wrap items-center justify-between gap-3 px-5">
                <p className="text-sm text-muted-foreground"><strong className="block text-base text-foreground">{p.name}</strong>{p.text}</p>
                <p className="site-heading font-(family-name:--font-heading) text-[28px] font-extrabold text-foreground">{p.price}</p>
              </CardContent>
            </Card>
          )) : (
            <div className={plans.length > 1 ? 'grid grid-cols-1 gap-4 min-[480px]:grid-cols-2' : 'grid grid-cols-1'}>
              {plans.map((p, i) => (
                <Card key={i} className={`relative overflow-visible ${p.look === 'featured' ? (tier ? 'border-2 border-primary' : 'border-primary') : ''} ${p.look === 'faded' ? 'opacity-50' : ''}`}>
                  {!tier && p.caption && (
                    <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-primary px-3 py-0.5 text-[10px] font-bold uppercase tracking-widest text-primary-foreground">{p.caption}</span>
                  )}
                  <CardContent className={`flex h-full flex-col gap-2.5 px-6 ${center ? 'text-center' : ''}`}>
                    <p className={`${tier ? 'site-heading font-(family-name:--font-heading)' : ''} text-xs font-bold uppercase tracking-widest ${tier && p.look === 'featured' ? 'text-primary' : 'text-muted-foreground'}`}>{p.name}</p>
                    <p className={`site-heading font-(family-name:--font-heading) flex min-h-11 items-center gap-1.5 font-extrabold text-foreground ${center ? 'justify-center' : ''} ${tier && p.look === 'faded' ? 'text-sm' : 'text-4xl'}`}>
                      {p.price}
                      {p.suffix && <span className="text-sm font-medium text-muted-foreground"> {p.suffix}</span>}
                    </p>
                    {tier && p.caption && <p className="mb-2 text-[13px] text-muted-foreground">{p.caption}</p>}
                    {p.text && <p className="grow text-[13px] leading-[1.7] text-muted-foreground">{p.text}</p>}
                    {(p.buttonOpens === 'sponsor' ? sponsor || puck.isEditing : p.buttonLabel) && <div className="mt-3 flex flex-col gap-2.5">{buttons(p)}</div>}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
          {buttonLabel && buttonLink && <Link to={buttonLink} className={`${buttonVariants({ size: 'lg' })} h-13 w-full text-base`}>{buttonLabel}</Link>}
          {note && <p className="-mt-2 text-center text-xs leading-relaxed text-muted-foreground">{note}</p>}
        </div>
      );
    },
  };
}
