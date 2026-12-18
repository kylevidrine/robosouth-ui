// The products screen (/edit?part=products on each shop website): the owner adds, changes, hides and deletes the products the
// Shop block shows. A searchable list (25 per page by default, shared TablePager) where each product has its picture, name,
// price, a shown-in-shop switch, Edit and Delete; one Add/Edit dialog (name, description, price in dollars, picture chosen or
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

export interface ProductItem {
  // The product's id on the site's server.
  id: string;
  name: string;
  description: string;
  // Dollars.
  price: number;
  // The picture's id in the media library, and its full address for showing it (both null when the product has no picture).
  imageId: string | null;
  imageUrl: string | null;
  // Shown in the shop (true) or hidden (false).
  active: boolean;
  // Lower numbers show first in the shop.
  sortOrder: number;
}

export interface ProductInput {
  name: string;
  description: string;
  price: number;
  imageId: string | null;
  active: boolean;
  sortOrder: number;
}

// The site's calls to its own server (which holds the write key and always limits them to this site's products).
// Each throws with a readable message.
export interface ProductsAdapter {
  list: () => Promise<ProductItem[]>;
  create: (input: ProductInput) => Promise<ProductItem>;
  update: (id: string, input: Partial<ProductInput>) => Promise<ProductItem>;
  delete: (id: string) => Promise<void>;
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
        <p className="text-sm text-muted-foreground">The products your shop shows. Hidden products stay here but visitors do not see them.</p>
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
                    <p className="text-sm text-muted-foreground">{money(p.price)}</p>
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

      <ProductDialog
        key={editing === undefined ? 'closed' : editing === null ? 'new' : editing.id}
        open={editing !== undefined}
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
  const [imageUrl, setImageUrl] = useState(product?.imageUrl ?? '');
  const [active, setActive] = useState(product?.active ?? true);
  const [order, setOrder] = useState(String(product?.sortOrder ?? defaultOrder));
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const save = async () => {
    const trimmed = name.trim();
    if (!trimmed) return setFormError('Enter the product name.');
    if (!PRICE.test(price.trim())) return setFormError('Enter the price in dollars, for example 12 or 12.50.');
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
      const input: ProductInput = { name: trimmed, description: description.trim(), price: Number(price.trim()), imageId, active, sortOrder: Number(order.trim()) };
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
          <div className="flex flex-col gap-2">
            <Label htmlFor="product-price">Price (dollars)</Label>
            <Input id="product-price" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} />
          </div>
          <div className="flex flex-col gap-2">
            <Label>Picture</Label>
            <ImagePicker value={imageUrl} onChange={setImageUrl} media={products.media} readOnly={saving} />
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
          <Button disabled={saving} onClick={save}>{saving ? 'Saving…' : 'Save'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
