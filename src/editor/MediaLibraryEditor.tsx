import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { MediaImage, MediaLibrary } from '../blocks/ImagePicker';
import { TablePager } from '../frame/TablePager';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';

// The media library screen (/edit?part=media on each website): upload pictures that are not on any page, search them,
// copy a picture's address, see it enlarged, and (when the site passes `media.delete`) delete it after a confirmation.
// Takes the site's media calls as a prop and never fetches on its own. Stock shadcn Card, Button, Input, Dialog, AlertDialog,
// Sonner (Toaster) and the shared TablePager.
export function MediaLibraryEditor({ media, onBack }: { media: MediaLibrary; onBack: () => void }) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [images, setImages] = useState<MediaImage[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [open, setOpen] = useState<MediaImage | null>(null);
  const [toDelete, setToDelete] = useState<MediaImage | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(() => {
    media.list()
      .then((list) => { setError(null); setImages(list); })
      .catch((e) => setError(e instanceof Error ? e.message : 'The pictures could not be loaded. Try again.'));
  }, [media]);
  useEffect(() => { load(); }, [load]);

  const upload = async (files: File[]) => {
    setUploadError(null);
    const failed: string[] = [];
    for (let i = 0; i < files.length; i++) {
      setProgress({ done: i, total: files.length });
      try {
        await media.upload(files[i]);
      } catch (e) {
        failed.push(`${files[i].name}${e instanceof Error && e.message ? ` (${e.message})` : ''}`);
      }
    }
    setProgress(null);
    if (fileInput.current) fileInput.current.value = '';
    if (failed.length) setUploadError(`These pictures could not be uploaded: ${failed.join(', ')}. Try again.`);
    setPage(1);
    load();
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (images || []).filter((i) => !q || i.name.toLowerCase().includes(q));
  }, [images, search]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const current = Math.min(page, pageCount);
  const shown = filtered.slice((current - 1) * pageSize, current * pageSize);

  const copy = async (image: MediaImage) => {
    try {
      await navigator.clipboard.writeText(new URL(image.url, window.location.origin).href);
      setCopiedId(image.id);
      window.setTimeout(() => setCopiedId((id) => (id === image.id ? null : id)), 2000);
    } catch {
      setUploadError('The address could not be copied. Try again.');
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      if (!media.delete) throw new Error('The picture could not be deleted. Try again.');
      await media.delete(toDelete.id);
      toast.success('Deleted');
      if (open?.id === toDelete.id) setOpen(null);
      setToDelete(null);
      load();
    } catch (e) {
      toast.error(e instanceof Error && e.message ? e.message : 'The picture could not be deleted. Try again.');
    } finally {
      setDeleting(false);
    }
  };

  const busy = progress !== null;

  return (
    <div className="min-h-dvh bg-background text-foreground flex justify-center px-4 py-10">
      <div className="w-full max-w-5xl flex flex-col gap-4">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-2xl font-bold">Media library</h1>
          <Button variant="outline" size="sm" onClick={onBack}>Back to pages</Button>
        </div>
        <p className="text-sm text-muted-foreground">Upload pictures here and copy their address to use anywhere.</p>
        <div className="flex flex-wrap items-center gap-2">
          <Button disabled={busy} onClick={() => fileInput.current?.click()}>
            {progress ? `Uploading ${Math.min(progress.done + 1, progress.total)} of ${progress.total}…` : 'Upload pictures'}
          </Button>
          <input
            ref={fileInput}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => { const files = Array.from(e.target.files || []); if (files.length) upload(files); }}
          />
        </div>
        {uploadError && <p className="text-sm text-destructive">{uploadError}</p>}
        <Input placeholder="Search pictures" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        {error && <p className="text-destructive">{error}</p>}
        {!error && !images && <p className="text-muted-foreground">Loading…</p>}
        {images && images.length === 0 && <p className="text-muted-foreground">No pictures yet. Use Upload pictures to add the first one.</p>}
        {images && images.length > 0 && filtered.length === 0 && <p className="text-muted-foreground">No pictures match your search.</p>}
        {shown.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {shown.map((image) => (
              <Card key={image.id} size="sm">
                <CardContent className="flex flex-col gap-2">
                <Button type="button" variant="ghost" className="h-auto p-0 w-full" onClick={() => setOpen(image)}>
                  <img src={image.thumbnailUrl} alt={image.name} className="aspect-square w-full rounded-md object-cover bg-muted" />
                </Button>
                <p className="text-xs truncate" title={image.name}>{image.name}</p>
                <Button type="button" variant="outline" size="sm" onClick={() => copy(image)}>
                  {copiedId === image.id ? 'Copied' : 'Copy address'}
                </Button>
                {media.delete && <Button type="button" variant="destructive" size="sm" onClick={() => setToDelete(image)}>Delete</Button>}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
        <TablePager page={current} pageSize={pageSize} total={filtered.length} onPageChange={setPage} onPageSizeChange={(s) => { setPageSize(s); setPage(1); }} />
      </div>
      <Dialog open={open !== null} onOpenChange={(o) => { if (!o) setOpen(null); }}>
        <DialogContent className="sm:max-w-3xl max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="truncate">{open?.name}</DialogTitle>
            <DialogDescription>Full-size picture.</DialogDescription>
          </DialogHeader>
          {open && <img src={open.url} alt={open.name} className="w-full max-h-[70dvh] object-contain rounded-md bg-muted" />}
          {open && <Button variant="outline" onClick={() => copy(open)}>{copiedId === open.id ? 'Copied' : 'Copy address'}</Button>}
          {open && media.delete && <Button variant="destructive" onClick={() => setToDelete(open)}>Delete</Button>}
        </DialogContent>
      </Dialog>
      <AlertDialog open={toDelete !== null} onOpenChange={(o) => { if (!o && !deleting) setToDelete(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this picture?</AlertDialogTitle>
            <AlertDialogDescription>It will be removed for good. If it is used on a page or in a post, it will stop showing there.</AlertDialogDescription>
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
