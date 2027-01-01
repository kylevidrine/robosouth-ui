// The "Shop" block for the website editor: the site's product list (grid of cards or one row per product) with a Buy
// button that starts checkout. Products, the owner's chosen layout and checkout all come from the site's own adapter
// (shop), so this package holds no site-specific fetching and never sees a secret: the site's server talks to Stripe
// and returns only the payment page address. Inside the editor the Buy button does nothing, and when the shop has no
// products yet sample cards are shown so the owner can see and place the block.
// There are two blocks: V1 (createShopBlock), and V2 (createShopV2Block), which is the same except that in the grid each
// picture sits in a same-size square and the whole picture shows, never cropped or stretched.
// Look: the website template's own look (font-header, brand-gold, theme text and card colors), like the other blocks in siteBlocks.tsx.
import { useEffect, useMemo, useState, type ComponentType } from 'react';
import type { ComponentConfig } from '@puckeditor/core';
import type { ThankYouStock } from './ThankYou';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

// choices = sizes or packs, each with its own price; colors = names only (no price). Both are optional.
export type ShopChoice = { name: string; price: number };
export type ShopProduct = { id: string; name: string; description: string; price: number; imageUrl: string | null; choices?: ShopChoice[]; colors?: string[];
  // Counted and on hand: no pre-order note is shown for it. Left out = as before.
  inStock?: boolean };
export type ShopDelivery = 'ship' | 'pickup';
// blockId = the Shop block the buyer used, sent with a delivery choice so the site can read that block's saved text.
export type ShopSelection = { choice?: string; color?: string; delivery?: ShopDelivery; blockId?: string };
// The pre-order sentence for each choice. The pop-up shows one note, below both buttons (ship, else pickup). Empty = nothing is shown.
export type ShopPreorder = { ship: string; pickup: string };
export type ShopViewMode = 'grid' | 'list';
// The cart (optional). The server behind quote and checkout works out every price and the one shipping charge.
export type ShopCartItem = { productId: string; choice?: string; color?: string; qty: number };
// lines follow the items' order. shipping null = 'ship' is not possible; unshippable then names the items.
export type ShopCartQuote = { lines: { price: number }[]; subtotal: number; shipping: number | null; unshippable: string[]; preorder?: boolean };
export type ShopCartPanelProps = {
  cart: ShopCart; items: ShopCartItem[]; products: ShopProduct[]; notice: string | null; onChange: (items: ShopCartItem[]) => void;
  blockId: string; note?: string; open: boolean; onOpenChange: (open: boolean) => void;
};
export interface ShopCart {
  // ShopCartPanel from '@robosouth/ui/shop-cart'; handed in so a site without a cart needs nothing extra.
  Panel: ComponentType<ShopCartPanelProps>;
  // Where this site's cart is kept in the buyer's browser.
  storageKey: string;
  // The most items one order holds, counting quantities, and what the buyer is told on trying to add more.
  limit: { items: number; message: string };
  quote: (items: ShopCartItem[], delivery: ShopDelivery) => Promise<ShopCartQuote>;
  // Returns the payment page address.
  checkout: (items: ShopCartItem[], delivery: ShopDelivery, blockId: string) => Promise<string>;
}
export interface ShopAdapter {
  // Given = products get "Add to cart" and are paid for together. Left out (the default) = a Buy button on each.
  cart?: ShopCart;
  // Active products for this site, in the owner's order.
  loadProducts: () => Promise<ShopProduct[]>;
  // The layout the owner chose in the site's Settings, or null when none is saved.
  loadViewMode: () => Promise<ShopViewMode | null>;
  // true = Buy first asks Ship it or Local pickup, and startCheckout gets the answer as selection.delivery.
  delivery?: boolean;
  // Given = this site sells on pre-order: the text each Shop block starts with (the owner can change or empty it in the
  // block). Left out = no text unless the owner types some. Only used with delivery.
  preorder?: ShopPreorder;
  // Given = the Thank you block gets messages for orders taken from stock, starting with this wording. Checkout must then
  // put stock=in or stock=mixed on the thank-you address.
  thankYouStock?: ThankYouStock;
  // Starts checkout for one product (with the size or pack and the color the buyer picked, when it has them) and returns the payment page address.
  startCheckout: (productId: string, selection?: ShopSelection) => Promise<string>;
}
// layout 'site' = follow the owner's Settings choice; 'grid' / 'list' = fixed by this block.
export type ShopProps = { heading: string; layout: 'site' | ShopViewMode; preorderShip?: string; preorderPickup?: string };

const countOf = (list: ShopCartItem[]) => list.reduce((n, i) => n + i.qty, 0);

function savedCart(cart?: ShopCart): ShopCartItem[] {
  if (!cart) return [];
  const key = cart.storageKey;
  try {
    const list = JSON.parse(window.localStorage.getItem(key) || '[]');
    const good: ShopCartItem[] = Array.isArray(list) ? list.filter((i) => i && typeof i.productId === 'string' && Number.isInteger(i.qty) && i.qty > 0) : [];
    // A cart saved with more than the limit starts over.
    return countOf(good) <= cart.limit.items ? good : [];
  } catch { return []; }
}

const SAMPLE_PRODUCTS: ShopProduct[] = [
  { id: 'sample-1', name: 'Sample product', description: 'Your products from the shop list appear here, with their picture, price and Buy button.', price: 25, imageUrl: null },
  { id: 'sample-2', name: 'Another product', description: 'Add products on the Import products page and they show up here automatically.', price: 40, imageUrl: null },
  { id: 'sample-3', name: 'Third product', description: 'Layout, order and prices follow your shop list.', price: 15, imageUrl: null },
];

function ShopSection({ heading, layout, shop, isEditing, wholePicture, preorderShip, preorderPickup, blockId }: ShopProps & { shop: ShopAdapter; isEditing: boolean; wholePicture?: boolean; blockId: string }) {
  // Never saved on this block = the site's own starting text; saved empty = the owner turned it off.
  const shipNote = preorderShip ?? shop.preorder?.ship;
  const pickupNote = preorderPickup ?? shop.preorder?.pickup;
  const [products, setProducts] = useState<ShopProduct[] | null>(null);
  const [siteMode, setSiteMode] = useState<ShopViewMode>('grid');
  const [buyingId, setBuyingId] = useState<string | null>(null);
  const [picks, setPicks] = useState<Record<string, ShopSelection>>({});
  const [error, setError] = useState<string | null>(null);
  const [asking, setAsking] = useState<ShopProduct | null>(null);

  const [items, setItems] = useState<ShopCartItem[]>(() => savedCart(shop.cart));
  const [cartOpen, setCartOpen] = useState(false);
  // Only items still on sale. The same list until something changes, so the panel asks for the total only then.
  const cartItems = useMemo(() => items.filter((i) => products?.some((p) => p.id === i.productId)), [items, products]);

  const [notice, setNotice] = useState<string | null>(null);

  // Every change to the cart comes through here, so the limit holds however an item is added.
  const changeCart = (next: ShopCartItem[]) => {
    if (shop.cart && countOf(next) > shop.cart.limit.items && countOf(next) > countOf(cartItems)) return setNotice(shop.cart.limit.message);
    setNotice(null);
    setItems(next);
    if (shop.cart) try { window.localStorage.setItem(shop.cart.storageKey, JSON.stringify(next)); } catch { /* private browsing: the cart lasts for this visit */ }
  };

  useEffect(() => {
    let live = true;
    shop.loadProducts().then((list) => { if (live) setProducts(list); }).catch(() => { if (live) setProducts([]); });
    shop.loadViewMode().then((mode) => { if (live && mode) setSiteMode(mode); }).catch(() => {});
    return () => { live = false; };
  }, [shop]);

  const handleBuy = async (product: ShopProduct, delivery?: ShopDelivery) => {
    if (isEditing) return;
    const pick = picks[product.id] || {};
    if (product.choices?.length && !pick.choice) return setError(`Choose a size or pack for ${product.name} first.`);
    if (product.colors?.length && !pick.color) return setError(`Choose a color for ${product.name} first.`);
    setError(null);
    if (shop.delivery && !delivery) return setAsking(product);
    setAsking(null);
    setBuyingId(product.id);
    try {
      window.location.href = await shop.startCheckout(product.id, delivery ? { ...pick, delivery, blockId } : pick);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : 'Something went wrong starting checkout.');
      setBuyingId(null);
    }
  };

  const addToCart = (product: ShopProduct) => {
    if (isEditing) return;
    const { choice, color } = picks[product.id] || {};
    if (product.choices?.length && !choice) return setError(`Choose a size or pack for ${product.name} first.`);
    if (product.colors?.length && !color) return setError(`Choose a color for ${product.name} first.`);
    const at = cartItems.findIndex((i) => i.productId === product.id && i.choice === choice && i.color === color);
    setError(null);
    changeCart(at < 0 ? [...cartItems, { productId: product.id, choice, color, qty: 1 }] : cartItems.map((i, n) => (n === at ? { ...i, qty: i.qty + 1 } : i)));
    setCartOpen(true);
  };

  if (products === null) return <div className="text-theme-text text-center py-20">Loading...</div>;

  const showSamples = products.length === 0 && isEditing;
  const list = showSamples ? SAMPLE_PRODUCTS : products;
  const mode: ShopViewMode = layout === 'grid' || layout === 'list' ? layout : siteMode;

  const title = (
    <div className="mb-12 text-center">
      {heading && <h1 className="text-5xl md:text-7xl font-header uppercase tracking-tighter text-theme-text mb-4">{heading}</h1>}
      <div className="h-1 w-24 bg-brand-gold mx-auto"></div>
    </div>
  );

  if (list.length === 0) {
    return (
      <div className="animate-fade-in text-center py-24">
        {heading && <h1 className="text-5xl md:text-6xl font-header uppercase tracking-tighter text-theme-text mb-6">{heading}</h1>}
        <p className="text-theme-muted text-lg max-w-md mx-auto">There are no products in the shop yet. Please check back soon.</p>
      </div>
    );
  }

  const priceOf = (product: ShopProduct) => {
    const chosen = product.choices?.find((c) => c.name === picks[product.id]?.choice);
    if (chosen) return `$${chosen.price.toFixed(2)}`;
    if (product.choices?.length) return `From $${Math.min(...product.choices.map((c) => c.price)).toFixed(2)}`;
    return `$${product.price?.toFixed(2)}`;
  };

  const pickers = (product: ShopProduct) => (product.choices?.length || product.colors?.length) ? (
    <div className="flex flex-col sm:flex-row gap-3 mb-4">
      {!!product.choices?.length && (
        <Select value={picks[product.id]?.choice ?? null} onValueChange={(v) => setPicks((p) => ({ ...p, [product.id]: { ...p[product.id], choice: String(v) } }))}>
          <SelectTrigger aria-label={`Size or pack for ${product.name}`} className="w-full sm:w-48"><SelectValue placeholder="Choose size or pack" /></SelectTrigger>
          <SelectContent>{product.choices.map((c) => <SelectItem key={c.name} value={c.name}>{c.name} - ${c.price.toFixed(2)}</SelectItem>)}</SelectContent>
        </Select>
      )}
      {!!product.colors?.length && (
        <Select value={picks[product.id]?.color ?? null} onValueChange={(v) => setPicks((p) => ({ ...p, [product.id]: { ...p[product.id], color: String(v) } }))}>
          <SelectTrigger aria-label={`Color for ${product.name}`} className="w-full sm:w-48"><SelectValue placeholder="Choose color" /></SelectTrigger>
          <SelectContent>{product.colors.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
        </Select>
      )}
    </div>
  ) : null;

  const buyButton = (product: ShopProduct, extra: string) => shop.cart ? (
    <Button type="button" size="lg" className={extra} onClick={() => addToCart(product)}>Add to cart</Button>
  ) : (
    <button
      type="button"
      onClick={() => handleBuy(product)}
      disabled={buyingId === product.id}
      className={`bg-brand-gold text-theme-ink font-header uppercase tracking-widest text-sm py-3 px-6 rounded-full hover:bg-theme-text transition-all disabled:opacity-50 ${extra}`}
    >
      {buyingId === product.id ? 'Starting...' : 'Buy'}
    </button>
  );

  return (
    <div className="animate-fade-in">
      {title}
      {shop.delivery && (
        <Dialog open={!!asking} onOpenChange={(open) => { if (!open) setAsking(null); }}>
          <DialogContent className="sm:max-w-sm">
            <DialogHeader><DialogTitle>{asking?.name}</DialogTitle></DialogHeader>
            <Button type="button" size="lg" className="w-full h-12" onClick={() => asking && handleBuy(asking, 'ship')}>Ship it</Button>
            <Button type="button" size="lg" variant="outline" className="w-full h-12" onClick={() => asking && handleBuy(asking, 'pickup')}>Local pickup</Button>
            {/* One pre-order note for the whole box: the Ship it text, or the Local pickup text when that one is empty. */}
            {!asking?.inStock && (shipNote || pickupNote) && <p className="text-center text-sm text-muted-foreground">{shipNote || pickupNote}</p>}
          </DialogContent>
        </Dialog>
      )}
      {shop.cart && !isEditing && (
        <shop.cart.Panel cart={shop.cart} items={cartItems} products={list} notice={notice} onChange={changeCart} blockId={blockId} note={shipNote || pickupNote} open={cartOpen} onOpenChange={(open: boolean) => { setCartOpen(open); if (!open) setNotice(null); }} />
      )}
      {showSamples && <p className="mb-8 text-center text-sm text-theme-muted">Sample products shown in the editor until your shop has products.</p>}
      {error && (
        <div className="mb-8 max-w-2xl mx-auto border border-destructive/30 bg-destructive/5 p-4 rounded-lg text-destructive text-sm text-center">{error}</div>
      )}
      {mode === 'grid' ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {list.map((product) => (
            <div key={product.id} className="bg-theme-card/50 rounded-3xl border border-theme-text/5 overflow-hidden flex flex-col">
              <div className={`${wholePicture ? 'aspect-square overflow-hidden' : 'h-56'} bg-theme-ink flex items-center justify-center`}>
                {product.imageUrl ? (
                  <img src={product.imageUrl} alt={product.name} className={`w-full h-full ${wholePicture ? 'object-contain' : 'object-cover'}`} />
                ) : (
                  <span className="text-theme-muted/60 uppercase tracking-widest text-xs">No image set</span>
                )}
              </div>
              <div className="p-6 flex flex-col flex-grow">
                <h2 className="text-xl font-header uppercase tracking-wide text-theme-text mb-2">{product.name}</h2>
                <p className="text-theme-muted text-sm leading-relaxed flex-grow mb-4">{product.description}</p>
                {pickers(product)}
                <div className="flex items-center justify-between mt-auto">
                  <span className="text-brand-gold font-header text-2xl">{priceOf(product)}</span>
                  {buyButton(product, '')}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {list.map((product) => (
            <div key={product.id} className="bg-theme-card/50 rounded-2xl border border-theme-text/5 p-6 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-8">
              <div className="flex-grow">
                <h2 className="text-xl font-header uppercase tracking-wide text-theme-text mb-1">{product.name}</h2>
                <p className="text-theme-muted text-sm leading-relaxed mb-3">{product.description}</p>
                {pickers(product)}
              </div>
              <div className="flex items-center gap-6 sm:flex-shrink-0">
                <span className="text-brand-gold font-header text-2xl whitespace-nowrap">{priceOf(product)}</span>
                {buyButton(product, 'whitespace-nowrap')}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function createShopBlock(shop: ShopAdapter): ComponentConfig<ShopProps> {
  return {
    label: 'Shop (products and Buy buttons) V1',
    fields: {
      heading: { type: 'text', label: 'Heading (optional)' },
      layout: {
        type: 'radio',
        label: 'Layout',
        options: [
          { label: 'Follow the choice in Settings', value: 'site' },
          { label: 'Grid of cards', value: 'grid' },
          { label: 'One row per product', value: 'list' },
        ],
      },
      // Only a shop that asks Ship it or Local pickup has a place to show these.
      ...(shop.delivery ? {
        preorderShip: { type: 'textarea' as const, label: 'Pre-order note under Ship it (optional)' },
        preorderPickup: { type: 'textarea' as const, label: 'Pre-order note under Local pickup (optional)' },
      } : {}),
    },
    defaultProps: { heading: 'Shop', layout: 'site', ...(shop.preorder ? { preorderShip: shop.preorder.ship, preorderPickup: shop.preorder.pickup } : {}) },
    // A block placed before the site had a starting text shows that text in the editor too.
    ...(shop.preorder ? {
      resolveData: ({ props }: { props: ShopProps }) => ({
        props: { ...props, preorderShip: props.preorderShip ?? shop.preorder!.ship, preorderPickup: props.preorderPickup ?? shop.preorder!.pickup },
      }),
    } : {}),
    render: ({ id, heading, layout, preorderShip, preorderPickup, puck }) => <ShopSection blockId={id} heading={heading} layout={layout} preorderShip={preorderShip} preorderPickup={preorderPickup} shop={shop} isEditing={puck.isEditing} />,
  };
}

// Same fields and defaults as V1; only the grid picture differs. Saved pages store it under the block name ShopV2.
export function createShopV2Block(shop: ShopAdapter): ComponentConfig<ShopProps> {
  return {
    ...createShopBlock(shop),
    label: 'Shop (products and Buy buttons) V2',
    render: ({ id, heading, layout, preorderShip, preorderPickup, puck }) => <ShopSection blockId={id} heading={heading} layout={layout} preorderShip={preorderShip} preorderPickup={preorderPickup} shop={shop} isEditing={puck.isEditing} wholePicture />,
  };
}
