// The Shop block's cart: a button with the item count and a window in the middle of the screen. A site turns it on by
// giving its shop adapter a `cart` (with this Panel); without one the Shop block buys straight from the product.
// Kept out of the blocks index so a site without a cart does not load it. Every price and the shipping charge come from the site's server.
import { useEffect, useState } from 'react';
import { ShoppingCart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { ShopCartPanelProps, ShopCartQuote, ShopDelivery } from './Shop';

const money = (n: number) => `$${n.toFixed(2)}`;

export function ShopCartPanel({ cart, items, products, notice, onChange, blockId, note, open, onOpenChange }: ShopCartPanelProps) {
  const [delivery, setDelivery] = useState<ShopDelivery>('ship');
  const [quote, setQuote] = useState<ShopCartQuote | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const count = items.reduce((n, i) => n + i.qty, 0);

  useEffect(() => {
    let live = true;
    setQuote(null);
    setError(null);
    if (!open || !items.length) return;
    cart.quote(items, delivery)
      .then((q) => { if (live) setQuote(q); })
      .catch((e) => { if (live) setError(e instanceof Error ? e.message : 'The total could not be loaded.'); });
    return () => { live = false; };
  }, [cart, items, delivery, open]);

  // Coming back from the payment page with the browser's Back button must not leave the button stuck.
  useEffect(() => {
    const reset = () => setStarting(false);
    window.addEventListener('pageshow', reset);
    return () => window.removeEventListener('pageshow', reset);
  }, []);

  const checkout = async () => {
    setStarting(true);
    setError(null);
    try {
      window.location.href = await cart.checkout(items, delivery, blockId);
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'Something went wrong starting checkout.');
      setStarting(false);
    }
  };

  const setQty = (index: number, qty: number) => onChange(qty < 1 ? items.filter((_, i) => i !== index) : items.map((item, i) => (i === index ? { ...item, qty } : item)));
  const noShipping = !!quote && delivery === 'ship' && quote.shipping === null;

  return (
    <>
      <div className="mb-6 flex justify-end">
        <Button type="button" variant="outline" size="lg" className="h-12" onClick={() => onOpenChange(true)} aria-label={`Cart, ${count} ${count === 1 ? 'item' : 'items'}`}>
          <ShoppingCart /> Cart ({count})
        </Button>
      </div>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent showCloseButton={false} className="flex max-h-[90dvh] flex-col sm:max-w-md">
          <DialogHeader className="flex-row items-center justify-between">
            <DialogTitle>Your cart</DialogTitle>
            <DialogClose render={<Button type="button" variant="outline" size="lg" />}>Add more</DialogClose>
          </DialogHeader>
          <div className="max-h-[23rem] min-h-0 flex-1 overflow-y-auto">
            {!items.length && <p className="text-muted-foreground">Your cart is empty.</p>}
            {items.map((item, index) => {
              const product = products.find((p) => p.id === item.productId);
              if (!product) return null;
              const price = quote?.lines[index]?.price ?? product.choices?.find((c) => c.name === item.choice)?.price ?? product.price;
              const options = [item.choice, item.color].filter(Boolean).join(', ');
              return (
                <div key={`${item.productId}|${item.choice}|${item.color}`} className="flex gap-3 border-b py-3">
                  {product.imageUrl && <img src={product.imageUrl} alt="" className="size-16 shrink-0 rounded-md object-contain" />}
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{product.name}</p>
                    {options && <p className="text-muted-foreground">{options}</p>}
                    <div className="mt-2 flex items-center gap-2">
                      <Button type="button" variant="outline" size="icon" aria-label={`One less ${product.name}`} onClick={() => setQty(index, item.qty - 1)}>-</Button>
                      <span className="w-6 text-center">{item.qty}</span>
                      <Button type="button" variant="outline" size="icon" aria-label={`One more ${product.name}`} onClick={() => setQty(index, item.qty + 1)}>+</Button>
                      <Button type="button" variant="ghost" onClick={() => setQty(index, 0)}>Remove</Button>
                    </div>
                  </div>
                  <p className="shrink-0 font-medium">{money(price * item.qty)}</p>
                </div>
              );
            })}
          </div>
          {!!items.length && (
            <div className="flex flex-col gap-2">
              <div className="grid grid-cols-2 gap-2">
                <Button type="button" size="lg" variant={delivery === 'ship' ? 'default' : 'outline'} aria-pressed={delivery === 'ship'} onClick={() => setDelivery('ship')}>Ship it</Button>
                <Button type="button" size="lg" variant={delivery === 'pickup' ? 'default' : 'outline'} aria-pressed={delivery === 'pickup'} onClick={() => setDelivery('pickup')}>Local pickup</Button>
              </div>
              {quote && !noShipping && (
                <div className="space-y-1">
                  {delivery === 'ship' && <p className="flex justify-between"><span>Shipping</span><span>{money(quote.shipping ?? 0)}</span></p>}
                  <p className="flex justify-between text-base font-medium"><span>Total</span><span>{money(quote.subtotal + (quote.shipping ?? 0))}</span></p>
                </div>
              )}
              {noShipping && <p className="text-destructive">Shipping is not available for {quote.unshippable.join(', ')}. Choose Local pickup.</p>}
              {notice && <p role="alert" className="text-destructive">{notice}</p>}
              {error && <p className="text-destructive">{error}</p>}
              <Button type="button" size="lg" className="h-12 w-full" disabled={starting || !quote || noShipping} onClick={checkout}>{starting ? 'Starting...' : 'Checkout'}</Button>
              {note && quote?.preorder !== false && <p className="text-center text-sm text-muted-foreground">{note}</p>}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
