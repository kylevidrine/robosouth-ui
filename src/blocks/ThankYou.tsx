// "Thank you after payment" block for the website editor: a heading, one message for a shipped order and one for a local
// pickup, and a button back to the shop. Which message shows comes from "delivery=ship" or "delivery=pickup" in the page
// address (the payment page sends the buyer back with it). No order is looked up and no order details are shown. The
// editor shows both messages so the owner can see them. Phone and desktop: one centered column. Stock shadcn Card and
// button styles (the site needs card and button installed). Colors: shadcn theme variables only. Every site gets it.
import type { ComponentType, ReactNode } from 'react';
import type { ComponentConfig } from '@puckeditor/core';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export interface ThankYouProps {
  heading: string;
  shipMessage: string;
  pickupMessage: string;
  buttonLabel: string;
}

type LinkComponent = ComponentType<{ to: string; className: string; children: ReactNode }>;

// Sites with "#" addresses keep the part after "?" inside the "#" part.
function deliveryFromAddress() {
  const { search, hash } = window.location;
  return new URLSearchParams(search || hash.slice(hash.indexOf('?') + 1)).get('delivery');
}

export function createThankYouBlock(Link: LinkComponent): ComponentConfig<ThankYouProps> {
  return {
    label: 'Thank you after payment V1',
    fields: {
      heading: { type: 'text', label: 'Heading' },
      shipMessage: { type: 'textarea', label: 'Message for shipping' },
      pickupMessage: { type: 'textarea', label: 'Message for pickup' },
      buttonLabel: { type: 'text', label: 'Button text' },
    },
    defaultProps: { heading: 'Thank you', shipMessage: '', pickupMessage: '', buttonLabel: 'Back to shop' },
    render: ({ heading, shipMessage, pickupMessage, buttonLabel, puck }) => {
      const delivery = puck.isEditing ? null : deliveryFromAddress();
      const messages = puck.isEditing ? [shipMessage, pickupMessage] : [delivery === 'ship' ? shipMessage : delivery === 'pickup' ? pickupMessage : ''];
      return (
        <Card className="site-colors mx-auto w-full max-w-3xl">
          <CardContent className="flex flex-col items-center gap-4 px-6 text-center">
            {heading && <h2 className="site-heading text-2xl font-bold text-foreground">{heading}</h2>}
            {messages.map((message, i) => message && <p key={i} className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">{message}</p>)}
            {buttonLabel && <Link to="/products" className={buttonVariants()}>{buttonLabel}</Link>}
          </CardContent>
        </Card>
      );
    },
  };
}
