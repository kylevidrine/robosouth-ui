// "Thank you after payment" block for the website editor: a heading, one message for a shipped order and one for a local
// pickup, and a button back to the shop. Which message shows comes from "delivery=ship" or "delivery=pickup" in the page
// address (the payment page sends the buyer back with it). No order is looked up and no order details are shown. The
// editor shows both messages so the owner can see them. Phone and desktop: one centered column. Stock shadcn Card and
// button styles (the site needs card and button installed). Colors: shadcn theme variables only. Every site gets it.
// A shop that sells from stock switches on four more messages (ShopAdapter.thankYouStock, its starting wording): used when
// the address also says "stock=in" (everything is on hand) or "stock=mixed" (some is). Without it the two messages above show.
import type { ComponentType, ReactNode } from 'react';
import type { ComponentConfig } from '@puckeditor/core';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export interface ThankYouProps {
  heading: string;
  shipMessage: string;
  pickupMessage: string;
  buttonLabel: string;
  // Only on a site that switches on stock messages.
  inShipMessage?: string;
  inPickupMessage?: string;
  mixedShipMessage?: string;
  mixedPickupMessage?: string;
}

// The starting wording of the four stock messages.
export type ThankYouStock = Required<Pick<ThankYouProps, 'inShipMessage' | 'inPickupMessage' | 'mixedShipMessage' | 'mixedPickupMessage'>>;

type LinkComponent = ComponentType<{ to: string; className: string; children: ReactNode }>;

// Sites with "#" addresses keep the part after "?" inside the "#" part.
function fromAddress(name: string) {
  const { search, hash } = window.location;
  return new URLSearchParams(search || hash.slice(hash.indexOf('?') + 1)).get(name);
}

export function createThankYouBlock(Link: LinkComponent, stock?: ThankYouStock): ComponentConfig<ThankYouProps> {
  return {
    label: 'Thank you after payment V1',
    fields: {
      heading: { type: 'text', label: 'Heading' },
      shipMessage: { type: 'textarea', label: 'Message for shipping' },
      pickupMessage: { type: 'textarea', label: 'Message for pickup' },
      ...(stock ? {
        inShipMessage: { type: 'textarea' as const, label: 'In stock: message for shipping' },
        inPickupMessage: { type: 'textarea' as const, label: 'In stock: message for pickup' },
        mixedShipMessage: { type: 'textarea' as const, label: 'Some in stock: message for shipping' },
        mixedPickupMessage: { type: 'textarea' as const, label: 'Some in stock: message for pickup' },
      } : {}),
      buttonLabel: { type: 'text', label: 'Button text' },
    },
    defaultProps: { heading: 'Thank you', shipMessage: '', pickupMessage: '', buttonLabel: 'Back to shop', ...stock },
    // A block saved before the site had stock messages shows their starting wording in the editor; its own two are kept.
    ...(stock ? {
      resolveData: ({ props }: { props: ThankYouProps }) => ({
        props: {
          ...props,
          inShipMessage: props.inShipMessage ?? stock.inShipMessage, inPickupMessage: props.inPickupMessage ?? stock.inPickupMessage,
          mixedShipMessage: props.mixedShipMessage ?? stock.mixedShipMessage, mixedPickupMessage: props.mixedPickupMessage ?? stock.mixedPickupMessage,
        },
      }),
    } : {}),
    render: ({ heading, shipMessage, pickupMessage, buttonLabel, puck, ...saved }) => {
      const delivery = puck.isEditing ? null : fromAddress('delivery');
      const onHand = stock && !puck.isEditing ? fromAddress('stock') : null;
      // Never saved on this block = the starting wording.
      const own = (name: keyof ThankYouStock) => (stock ? (saved as Partial<ThankYouProps>)[name] ?? stock[name] : '');
      const ship = onHand === 'in' ? own('inShipMessage') : onHand === 'mixed' ? own('mixedShipMessage') : shipMessage;
      const pickup = onHand === 'in' ? own('inPickupMessage') : onHand === 'mixed' ? own('mixedPickupMessage') : pickupMessage;
      const messages = puck.isEditing
        ? [shipMessage, pickupMessage, ...(stock ? [own('inShipMessage'), own('inPickupMessage'), own('mixedShipMessage'), own('mixedPickupMessage')] : [])]
        : [delivery === 'ship' ? ship : delivery === 'pickup' ? pickup : ''];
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
