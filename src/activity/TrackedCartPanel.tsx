// The shop's cart (ShopCartPanel), unchanged, with the activity log listening: opened, added to, changed, ship or pickup,
// checkout. Same look on phone and desktop: it draws only ShopCartPanel. A shop site that logs gives
// createTrackedCartPanel(tracker.track) as its cart's Panel. Its own entry so other sites never load it.
import { useEffect, useMemo, useRef } from 'react';
import type { ShopCartItem, ShopCartPanelProps, ShopDelivery } from '../blocks/Shop';
import { ShopCartPanel } from '../blocks/ShopCartPanel';
import type { ActivityTracker } from './createActivityTracker';

const keyOf = (i: ShopCartItem) => JSON.stringify([i.productId, i.choice ?? null, i.color ?? null]);
const deliveryName = (d: ShopDelivery) => (d === 'ship' ? 'Ship it' : 'Local pickup');

function logChanges(track: ActivityTracker['track'], before: ShopCartItem[], after: ShopCartItem[], wasOpen: boolean, products: ShopCartPanelProps['products']) {
  const old = new Map(before.map((i) => [keyOf(i), i]));
  const now = new Map(after.map((i) => [keyOf(i), i]));
  for (const key of new Set([...old.keys(), ...now.keys()])) {
    const item = (now.get(key) ?? old.get(key)) as ShopCartItem;
    const from = old.get(key)?.qty ?? 0;
    const to = now.get(key)?.qty ?? 0;
    if (from === to) continue;
    // Adding from the shop is done with the cart closed; changes inside the open cart are quantity changes.
    const added = to > from && !wasOpen;
    const change = added ? `Quantity ${to}` : to === 0 ? 'Removed' : `Quantity ${from} to ${to}`;
    track(added ? 'add_to_cart' : 'cart_change', { product: products.find((p) => p.id === item.productId)?.name, detail: [item.choice, item.color, change].filter(Boolean).join(', ') });
  }
}

export function createTrackedCartPanel(track: ActivityTracker['track']) {
  return function TrackedCartPanel(props: ShopCartPanelProps) {
    const { items, open, products } = props;
    const last = useRef({ items, open });

    useEffect(() => {
      const before = last.current;
      last.current = { items, open };
      try {
        if (before.items !== items) logChanges(track, before.items, items, before.open, products);
        if (open && !before.open) track('cart_open');
      } catch { /* logging never gets in the way */ }
    }, [items, open, products]);

    const cart = useMemo(() => {
      // The cart starts on Ship it; only a change is a choice.
      let delivery: ShopDelivery = 'ship';
      return {
        ...props.cart,
        quote: (list: ShopCartItem[], chosen: ShopDelivery) => {
          if (chosen !== delivery) { delivery = chosen; track('delivery_chosen', { detail: deliveryName(chosen) }); }
          return props.cart.quote(list, chosen);
        },
        checkout: (list: ShopCartItem[], chosen: ShopDelivery, blockId: string) => {
          track('checkout_tapped', { detail: `${deliveryName(chosen)}, ${list.reduce((n, i) => n + i.qty, 0)} in cart` });
          return props.cart.checkout(list, chosen, blockId);
        },
      };
    }, [props.cart]);

    return <ShopCartPanel {...props} cart={cart} />;
  }
}
