// The website editor's home: every page of the site with View, Edit and Delete, a pinned entry for the site's title bar
// and footer, and a box to start a new page. Delete asks first (AlertDialog) and reports the result in a toast.
// An Upload flyer row opens FlyerUploadForm when the site passes onUploadFlyer; when it also passes the three flyer list
// functions, the row has a View flyers button that opens FlyerList (every flyer, with delete).
// Phone and desktop: one column of rows (EditorShell). Stock shadcn Button, Input, AlertDialog, Dialog, Label and Sonner (Toaster).
// Which parts show is decided by the `features` prop (the site's Site Features entry): Pages module (list, New page box, delete)
// only when features.pages is true, Upload flyer row and View flyers only when features.flyers is true. Both false shows a notice.
// Takes the site's functions as props; never fetches on its own and never names a site.
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogAction,
} from '@/components/ui/alert-dialog';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';
import { EditorShell } from './EditorShell';
import { FlyerUploadForm, type FlyerUpload } from './FlyerUploadForm';
import { FlyerList, type FlyerSummary } from './FlyerList';

export type EditorPageSummary = { slug: string; updatedAt: string };
// Which editor parts a site has turned on (a site with no entry passes both as false).
export type SiteFeatures = { pages: boolean; flyers: boolean };
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

interface EditorPageListProps {
  email: string;
  // Which parts of this screen show. Required: the site reads it from its own server.
  features: SiteFeatures;
  pages: EditorPageSummary[] | null;
  error: string | null;
  // Where visitors see a page, shown under the New page box (for example "/#/p/about").
  pagePath: (slug: string) => string;
  onSignOut: () => void;
  onOpenPage: (slug: string) => void;
  onViewPage: (slug: string) => void;
  onEditSite: () => void;
  // Opens the site colors entry; the row is shown only when the site offers it.
  onEditColors?: () => void;
  // Opens the media library; the Media library row is shown only when the site offers it.
  onEditMedia?: () => void;
  onViewSite: () => void;
  // Saves an uploaded flyer on the site's server; the Upload flyer row is shown only when the site offers it.
  onUploadFlyer?: (flyer: FlyerUpload) => Promise<void>;
  // The flyer list (View flyers button) is shown only when the site passes all three of these.
  onListFlyers?: () => Promise<FlyerSummary[]>;
  onDeleteFlyer?: (id: string) => Promise<void>;
  onDeleteExpiredFlyers?: (ids: string[]) => Promise<number>;
  // Deletes the page on the site's server; throws with a readable message when it fails. The list reloads itself through `pages`.
  onDeletePage: (slug: string) => Promise<void>;
}

export function EditorPageList({
  email, features, pages, error, pagePath, onSignOut, onOpenPage, onViewPage, onEditSite, onEditColors, onEditMedia, onViewSite, onUploadFlyer, onListFlyers, onDeleteFlyer, onDeleteExpiredFlyers, onDeletePage,
}: EditorPageListProps) {
  const [newSlug, setNewSlug] = useState('');
  const [toDelete, setToDelete] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [flyerOpen, setFlyerOpen] = useState(false);
  const [flyersOpen, setFlyersOpen] = useState(false);

  const confirmDelete = async () => {
    if (!toDelete) return;
    const slug = toDelete;
    setDeleting(true);
    try {
      await onDeletePage(slug);
      toast.success(`Deleted ${slug}`);
      setToDelete(null);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not delete this page. Try again.');
    } finally {
      setDeleting(false);
    }
  };

  const valid = SLUG.test(newSlug);

  return (
    <EditorShell>
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Website pages</h1>
        <Button variant="outline" size="sm" onClick={onSignOut}>Sign out</Button>
      </div>
      <p className="text-sm text-muted-foreground">Signed in as {email}</p>

      <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
        <div className="min-w-0">
          <p className="font-medium truncate">Site header &amp; footer</p>
          <p className="text-xs text-muted-foreground">The site name and menu at the top of every page, and the footer credit line</p>
        </div>
        <div className="flex gap-2 shrink-0">
          <Button variant="outline" size="sm" onClick={onViewSite}>View</Button>
          <Button size="sm" onClick={onEditSite}>Edit</Button>
        </div>
      </div>

      {onEditColors && (
        <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
          <div className="min-w-0">
            <p className="font-medium truncate">Site colors</p>
            <p className="text-xs text-muted-foreground">The colors and fonts every page of the site uses</p>
          </div>
          <div className="flex gap-2 shrink-0">
            <Button size="sm" onClick={onEditColors}>Edit</Button>
          </div>
        </div>
      )}

      {onEditMedia && (
        <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
          <div className="min-w-0">
            <p className="font-medium truncate">Media library</p>
            <p className="text-xs text-muted-foreground">Upload pictures and see every picture on the site</p>
          </div>
          <div className="flex gap-2 shrink-0">
            <Button size="sm" onClick={onEditMedia}>Edit</Button>
          </div>
        </div>
      )}

      {features.flyers && onUploadFlyer && (
        <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
          <div className="min-w-0">
            <p className="font-medium truncate">Upload flyer</p>
            <p className="text-xs text-muted-foreground">Add a flyer for an upcoming event from your photos or camera</p>
          </div>
          <div className="flex gap-2 shrink-0">
            {onListFlyers && onDeleteFlyer && onDeleteExpiredFlyers && (
              <Button variant="outline" size="sm" onClick={() => setFlyersOpen(true)}>View flyers</Button>
            )}
            <Button size="sm" onClick={() => setFlyerOpen(true)}>Upload</Button>
          </div>
        </div>
      )}

      {!features.pages && !features.flyers && (
        <p className="text-sm text-muted-foreground">Page editing and flyers are not turned on for this website yet.</p>
      )}

      {features.pages && (
        <>
        {error && <p className="text-destructive">{error}</p>}
        {!pages && !error && <p className="text-muted-foreground">Loading…</p>}
        {pages && pages.length === 0 && <p className="text-muted-foreground">No pages yet. Make the first one below.</p>}
        {pages && pages.length > 0 && (
          <div className="flex flex-col gap-2">
            {pages.map((p) => (
              <div key={p.slug} className="flex items-center justify-between gap-3 rounded-lg border p-3">
                <div className="min-w-0">
                  <p className="font-medium truncate">{p.slug}</p>
                  <p className="text-xs text-muted-foreground">Last published {new Date(p.updatedAt).toLocaleString()}</p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <Button variant="outline" size="sm" onClick={() => onViewPage(p.slug)}>View</Button>
                  <Button size="sm" onClick={() => onOpenPage(p.slug)}>Edit</Button>
                  <Button variant="destructive" size="sm" onClick={() => setToDelete(p.slug)}>Delete</Button>
                </div>
              </div>
            ))}
          </div>
        )}

        <form className="flex flex-col gap-2" onSubmit={(e) => { e.preventDefault(); if (valid) onOpenPage(newSlug); }}>
          <label htmlFor="new-page" className="text-sm font-medium">New page</label>
          <div className="flex gap-2">
            <Input id="new-page" placeholder="Page name" value={newSlug}
              onChange={(e) => setNewSlug(e.target.value.toLowerCase().replace(/\s+/g, '-'))} />
            <Button type="submit" disabled={!valid}>Create</Button>
          </div>
          <p className="text-xs text-muted-foreground">Lowercase letters, numbers and dashes.{valid && ` Visitors will see it at ${pagePath(newSlug)}.`}</p>
        </form>
        </>
      )}

      <AlertDialog open={toDelete !== null} onOpenChange={(o) => { if (!o && !deleting) setToDelete(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {toDelete}?</AlertDialogTitle>
            <AlertDialogDescription>This can't be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" disabled={deleting} onClick={confirmDelete}>
              {deleting ? 'Deleting…' : 'Delete'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {features.flyers && onUploadFlyer && (
        <FlyerUploadForm open={flyerOpen} onOpenChange={setFlyerOpen} onUploadFlyer={onUploadFlyer}
          onUploaded={() => toast.success('Flyer uploaded')} />
      )}
      {features.flyers && onListFlyers && onDeleteFlyer && onDeleteExpiredFlyers && (
        <FlyerList open={flyersOpen} onOpenChange={setFlyersOpen} onListFlyers={onListFlyers}
          onDeleteFlyer={onDeleteFlyer} onDeleteExpiredFlyers={onDeleteExpiredFlyers} />
      )}
      <Toaster />
    </EditorShell>
  );
}
