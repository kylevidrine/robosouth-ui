// The products screen (/edit?part=products on each shop website): the owner adds, changes, hides and deletes the products the
// Shop block shows. A searchable list (25 per page by default, shared TablePager) where each product has its picture, name,
// price (or "From" the lowest size or pack price), a shown-in-shop switch, Edit and Delete; one Add/Edit dialog (name, description, price in dollars or a list of sizes or packs each with its own price, a list of colors, picture chosen or
// uploaded through the shared picture picker, shown-in-shop switch, position number). Delete asks first and every result shows in a toast.
// Phone: each product is a stacked card (picture and name on top, switch and buttons below); desktop: one row per product.
// Takes the site's calls as a prop and never fetches on its own. Stock shadcn Card, Button, Input, Textarea, Label, Switch,
// Dialog, AlertDialog, Sonner (Toaster) and the shared TablePager (Badge, Select, Pagination). The site needs the shadcn Switch and Textarea installed.
import { useCallback, useEffect, useMemo, useState } from 'react';
import { ImagePicker, type MediaLibrary } from '../blocks/ImagePicker';
import { TablePager } from '../frame/TablePager';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';

export interface ProductChoice {
  name: string;
  price: number;
}

export interface ProductItem {
  // The product's id on the site's server.
  id: string;
  name: string;
  description: string;
  // Dollars. With sizes or packs, the lowest of their prices.
  price: number;
  // Sizes or packs, each with its own price in dollars (empty when the product has just one price), and colors (names only).
  choices: ProductChoice[];
  colors: string[];
  // The picture's id in the media library, and its full address for showing it (both null when the product has no picture).
  imageId: string | null;
  imageUrl: string | null;
  // Shown in the shop (true) or hidden (false).
  active: boolean;
  // Lower numbers show first in the shop.
  sortOrder: number;
  // How many are on hand, shown only; missing when the product is not counted.
  stock?: number | null;
}

export interface ProductInput {
  name: string;
  description: string;
  price: number;
  choices: ProductChoice[];
  colors: string[];
  imageId: string | null;
  active: boolean;
  sortOrder: number;
}

// The short Add form (photo, name, description, price, shipping) for a site whose new products go through its own
// automation instead of straight into the shop.
export interface QuickProductInput {
  photo: File;
  name: string;
  description: string;
  price: number;
  shipping: number;
}

// The site's calls to its own server (which holds the write key and always limits them to this site's products).
// Each throws with a readable message.
export interface ProductsAdapter {
  list: () => Promise<ProductItem[]>;
  create: (input: ProductInput) => Promise<ProductItem>;
  update: (id: string, input: Partial<ProductInput>) => Promise<ProductItem>;
  delete: (id: string) => Promise<void>;
  // When given, Add product opens the short form and sends it here (Edit is unchanged).
  quickAdd?: (input: QuickProductInput) => Promise<void>;
  // The site's picture library, used to choose or upload a product picture.
  media: MediaLibrary;
}

const PRICE = /^\d{1,7}(\.\d{1,2})?$/;
const money = (n: number) => `$${n.toFixed(2)}`;
const message = (e: unknown, fallback: string) => (e instanceof Error && e.message ? e.message : fallback);

export function ProductsEditor({ products, onBack }: { products: ProductsAdapter; onBack: () => void }) {
  const [items, setItems] = useState<ProductItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  // `undefined` = dialog closed, `null` = adding a new product, a product = editing it.
  const [editing, setEditing] = useState<ProductItem | null | undefined>(undefined);
  const [toDelete, setToDelete] = useState<ProductItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(() => {
    products.list()
      .then((list) => { setError(null); setItems(list); })
      .catch((e) => setError(message(e, 'The products could not be loaded. Try again.')));
  }, [products]);
  useEffect(() => { load(); }, [load]);

  const sorted = useMemo(
    () => [...(items || [])].sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)),
    [items],
  );
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sorted.filter((p) => !q || p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q));
  }, [sorted, search]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pageCount);
  const shown = filtered.slice((current - 1) * pageSize, current * pageSize);
  const nextOrder = (items || []).reduce((max, p) => Math.max(max, p.sortOrder), -1) + 1;

  const toggle = async (p: ProductItem, active: boolean) => {
    setBusyId(p.id);
    try {
      await products.update(p.id, { active });
      toast.success(active ? `${p.name} is now shown in the shop` : `${p.name} is now hidden from the shop`);
      load();
    } catch (e) {
      toast.error(message(e, 'The product could not be changed. Try again.'));
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await products.delete(toDelete.id);
      toast.success(`Deleted ${toDelete.name}`);
      setToDelete(null);
      load();
    } catch (e) {
      toast.error(message(e, 'The product could not be deleted. Try again.'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="min-h-dvh bg-background text-foreground flex justify-center px-4 py-10">
      <div className="w-full max-w-5xl flex flex-col gap-4">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-2xl font-bold">Products</h1>
          <Button variant="outline" size="sm" onClick={onBack}>Back to pages</Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={() => setEditing(null)}>Add product</Button>
        </div>
        <Input placeholder="Search products" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        {error && <p className="text-destructive">{error}</p>}
        {!error && !items && <p className="text-muted-foreground">Loading…</p>}
        {items && items.length === 0 && <p className="text-muted-foreground">No products yet. Use Add product to make the first one.</p>}
        {items && items.length > 0 && filtered.length === 0 && <p className="text-muted-foreground">No products match your search.</p>}
        <div className="flex flex-col gap-2">
          {shown.map((p) => (
            <Card key={p.id} size="sm">
              <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  {p.imageUrl
                    ? <img src={p.imageUrl} alt={p.name} loading="lazy" className="size-14 shrink-0 rounded-md bg-muted object-cover" />
                    : <div className="flex size-14 shrink-0 items-center justify-center rounded-md bg-muted text-xs text-muted-foreground">No picture</div>}
                  <div className="min-w-0">
                    <p className="font-medium break-words">{p.name}</p>
                    <p className="text-sm text-muted-foreground">{p.choices.length ? `From ${money(Math.min(...p.choices.map((c) => c.price)))}` : money(p.price)}{p.colors.length ? ` · ${p.colors.length} colors` : ''}{typeof p.stock === 'number' ? ` · ${p.stock} in stock` : ''}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-3 sm:shrink-0">
                  <Label className="flex items-center gap-2 text-sm">
                    <Switch checked={p.active} disabled={busyId === p.id} onCheckedChange={(v) => toggle(p, v)} />
                    {p.active ? 'Shown' : 'Hidden'}
                  </Label>
                  <Button size="sm" onClick={() => setEditing(p)}>Edit</Button>
                  <Button variant="destructive" size="sm" onClick={() => setToDelete(p)}>Delete</Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
        <TablePager page={current} pageSize={pageSize} total={filtered.length} onPageChange={setPage} onPageSizeChange={(s) => { setPageSize(s); setPage(1); }} />
      </div>

      {products.quickAdd && (
        <QuickAddDialog
          key={editing === null ? 'quick' : 'quick-closed'}
          open={editing === null}
          quickAdd={products.quickAdd}
          onClose={() => setEditing(undefined)}
          onSaved={() => { setEditing(undefined); setSearch(''); setPage(1); toast.success('Added.'); load(); }}
        />
      )}

      <ProductDialog
        key={editing === undefined ? 'closed' : editing === null ? 'new' : editing.id}
        open={editing !== undefined && !(editing === null && products.quickAdd)}
        product={editing ?? null}
        defaultOrder={nextOrder}
        products={products}
        onClose={() => setEditing(undefined)}
        onSaved={(wasNew, name) => { setEditing(undefined); setSearch(''); setPage(1); toast.success(wasNew ? `Added ${name}` : `Saved ${name}`); load(); }}
      />

      <AlertDialog open={toDelete !== null} onOpenChange={(o) => { if (!o && !deleting) setToDelete(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {toDelete?.name}?</AlertDialogTitle>
            <AlertDialogDescription>It will be removed from your shop for good. To keep it but stop showing it, switch it to Hidden instead.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" disabled={deleting} onClick={confirmDelete}>
              {deleting ? 'Deleting…' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Toaster />
    </div>
  );
}

function ProductDialog({ open, product, defaultOrder, products, onClose, onSaved }: {
  open: boolean;
  product: ProductItem | null;
  defaultOrder: number;
  products: ProductsAdapter;
  onClose: () => void;
  onSaved: (wasNew: boolean, name: string) => void;
}) {
  const [name, setName] = useState(product?.name ?? '');
  const [description, setDescription] = useState(product?.description ?? '');
  const [price, setPrice] = useState(product ? String(product.price) : '');
  const [choices, setChoices] = useState<{ name: string; price: string }[]>((product?.choices ?? []).map((c) => ({ name: c.name, price: String(c.price) })));
  const [colors, setColors] = useState<string[]>(product?.colors ?? []);
  const [imageUrl, setImageUrl] = useState(product?.imageUrl ?? '');
  const [active, setActive] = useState(product?.active ?? true);
  const [order, setOrder] = useState(String(product?.sortOrder ?? defaultOrder));
  const [saving, setSaving] = useState(false);
  // A picture is still uploading: Save waits, so the product is never saved without it.
  const [uploading, setUploading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const save = async () => {
    const trimmed = name.trim();
    if (!trimmed) return setFormError('Enter the product name.');
    const cleanChoices = choices.map((c) => ({ name: c.name.trim(), price: c.price.trim() }));
    const cleanColors = colors.map((c) => c.trim());
    if (cleanChoices.some((c) => !c.name || !PRICE.test(c.price) || Number(c.price) <= 0)) return setFormError('Every size or pack needs a name and a price above zero, for example 15 or 15.50.');
    if (new Set(cleanChoices.map((c) => c.name.toLowerCase())).size !== cleanChoices.length) return setFormError('Two sizes or packs have the same name. Give each its own name.');
    if (cleanColors.some((c) => !c)) return setFormError('Every color needs a name. Remove the empty ones.');
    if (new Set(cleanColors.map((c) => c.toLowerCase())).size !== cleanColors.length) return setFormError('Two colors have the same name. Give each its own name.');
    if (!cleanChoices.length && !PRICE.test(price.trim())) return setFormError('Enter the price in dollars, for example 12 or 12.50.');
    if (cleanChoices.length && !cleanChoices.every((c) => PRICE.test(c.price))) return setFormError('Enter every price in dollars, for example 12 or 12.50.');
    if (!/^\d{1,6}$/.test(order.trim())) return setFormError('The position must be a whole number, 0 or higher.');
    setSaving(true);
    setFormError(null);
    try {
      let imageId: string | null = null;
      if (imageUrl) {
        if (product && imageUrl === product.imageUrl) imageId = product.imageId;
        else {
          const found = (await products.media.list()).find((i) => i.url === imageUrl);
          if (!found) throw new Error('That picture could not be found in your media library. Choose it again.');
          imageId = found.id;
        }
      }
      const typedChoices = cleanChoices.map((c) => ({ name: c.name, price: Number(c.price) }));
      const basePrice = typedChoices.length ? Math.min(...typedChoices.map((c) => c.price)) : Number(price.trim());
      const input: ProductInput = { name: trimmed, description: description.trim(), price: basePrice, choices: typedChoices, colors: cleanColors, imageId, active, sortOrder: Number(order.trim()) };
      if (product) await products.update(product.id, input);
      else await products.create(input);
      onSaved(!product, trimmed);
    } catch (e) {
      setFormError(message(e, 'The product could not be saved. Try again.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o && !saving) onClose(); }}>
      <DialogContent className="sm:max-w-lg max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{product ? 'Edit product' : 'Add product'}</DialogTitle>
          <DialogDescription>{product ? 'Change this product and save.' : 'Fill in the product and save. It shows in your shop right away unless you hide it.'}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="product-name">Name</Label>
            <Input id="product-name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="product-description">Description</Label>
            <Textarea id="product-description" rows={4} value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          {choices.length === 0 && (
            <div className="flex flex-col gap-2">
              <Label htmlFor="product-price">Price (dollars)</Label>
              <Input id="product-price" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} />
            </div>
          )}
          <div className="flex flex-col gap-2">
            <Label>Sizes or packs (each with its own price)</Label>
            <p className="text-xs text-muted-foreground">Use this for sizes, or for packs such as 2 pack and 3 pack. When you add one, the buyer picks it and the price above is not used.</p>
            {choices.map((c, i) => (
              <div key={i} className="flex gap-2">
                <Input aria-label={`Size or pack ${i + 1} name`} placeholder="Name, for example Large" value={c.name} disabled={saving} onChange={(e) => setChoices((list) => list.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
                <Input aria-label={`Size or pack ${i + 1} price in dollars`} className="w-28 shrink-0" inputMode="decimal" placeholder="Price" value={c.price} disabled={saving} onChange={(e) => setChoices((list) => list.map((x, j) => (j === i ? { ...x, price: e.target.value } : x)))} />
                <Button type="button" variant="outline" disabled={saving} aria-label={`Remove size or pack ${i + 1}`} onClick={() => setChoices((list) => list.filter((_, j) => j !== i))}>Remove</Button>
              </div>
            ))}
            <Button type="button" variant="outline" className="w-full sm:w-auto sm:self-start" disabled={saving || choices.length >= 20} onClick={() => setChoices((list) => [...list, { name: '', price: choices.length ? choices[choices.length - 1].price : '' }])}>Add a size or pack</Button>
          </div>
          <div className="flex flex-col gap-2">
            <Label>Colors</Label>
            <p className="text-xs text-muted-foreground">Colors do not change the price. The buyer picks one.</p>
            {colors.map((c, i) => (
              <div key={i} className="flex gap-2">
                <Input aria-label={`Color ${i + 1}`} placeholder="Color name" value={c} disabled={saving} onChange={(e) => setColors((list) => list.map((x, j) => (j === i ? e.target.value : x)))} />
                <Button type="button" variant="outline" disabled={saving} aria-label={`Remove color ${i + 1}`} onClick={() => setColors((list) => list.filter((_, j) => j !== i))}>Remove</Button>
              </div>
            ))}
            <Button type="button" variant="outline" className="w-full sm:w-auto sm:self-start" disabled={saving || colors.length >= 20} onClick={() => setColors((list) => [...list, ''])}>Add a color</Button>
          </div>
          <div className="flex flex-col gap-2">
            <Label>Picture</Label>
            <ImagePicker value={imageUrl} onChange={setImageUrl} media={products.media} readOnly={saving} onBusyChange={setUploading} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="product-order">Position in the shop</Label>
            <Input id="product-order" inputMode="numeric" value={order} onChange={(e) => setOrder(e.target.value)} />
            <p className="text-xs text-muted-foreground">Products with a lower number show first.</p>
          </div>
          <Label className="flex items-center gap-2">
            <Switch checked={active} onCheckedChange={setActive} disabled={saving} />
            Show in the shop
          </Label>
          {formError && <p className="text-sm text-destructive">{formError}</p>}
        </div>
        <DialogFooter>
          <Button variant="outline" disabled={saving} onClick={onClose}>Cancel</Button>
          <Button disabled={saving || uploading} onClick={save}>{saving ? 'Saving…' : uploading ? 'Uploading…' : 'Save'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function QuickAddDialog({ open, quickAdd, onClose, onSaved }: {
  open: boolean;
  quickAdd: (input: QuickProductInput) => Promise<void>;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [photo, setPhoto] = useState<File | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [shipping, setShipping] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const add = async () => {
    if (!photo) return setFormError('Choose a photo.');
    if (!name.trim()) return setFormError('Enter the product name.');
    if (!description.trim()) return setFormError('Enter the description.');
    if (!PRICE.test(price.trim()) || Number(price) <= 0) return setFormError('Enter the price in dollars, for example 12 or 12.50.');
    if (!PRICE.test(shipping.trim())) return setFormError('Enter the shipping in dollars, for example 5.');
    setSaving(true);
    setFormError(null);
    try {
      await quickAdd({ photo, name: name.trim(), description: description.trim(), price: Number(price), shipping: Number(shipping) });
      onSaved();
    } catch (e) {
      setFormError(message(e, 'The product could not be added. Try again.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o && !saving) onClose(); }}>
      <DialogContent aria-describedby={undefined} className="sm:max-w-lg max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add a product</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="quick-photo">Photo</Label>
            <Input id="quick-photo" type="file" accept=".jpg,.jpeg,.png" disabled={saving} onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="quick-name">Name</Label>
            <Input id="quick-name" value={name} disabled={saving} onChange={(e) => setName(e.target.value)} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="quick-description">Description (255 letters max)</Label>
            <Textarea id="quick-description" rows={4} maxLength={255} value={description} disabled={saving} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="quick-price">Price</Label>
            <Input id="quick-price" inputMode="decimal" value={price} disabled={saving} onChange={(e) => setPrice(e.target.value)} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="quick-shipping">Shipping</Label>
            <Input id="quick-shipping" inputMode="decimal" value={shipping} disabled={saving} onChange={(e) => setShipping(e.target.value)} />
          </div>
          {formError && <p className="text-sm text-destructive">{formError}</p>}
        </div>
        <DialogFooter>
          <Button variant="outline" disabled={saving} onClick={onClose}>Cancel</Button>
          <Button disabled={saving} onClick={add}>{saving ? 'Adding…' : 'Add'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
