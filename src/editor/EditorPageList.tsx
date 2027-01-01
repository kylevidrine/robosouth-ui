// The website editor's home, top to bottom: one Pages box (every page as a row with View, Edit and Delete, plus the New page form),
// then separate boxes for Left menu (only when the site passes onEditMenu), Site header & footer (only when the site passes onEditSite and onViewSite), Site colors, Media library (and the flyer row). Delete asks first (AlertDialog) and reports the result in a toast.
// An Upload flyer row opens FlyerUploadForm when the site passes onUploadFlyer; when it also passes the three flyer list
// functions, the row has a View flyers button that opens FlyerList (every flyer, with delete).
// Phone and desktop: one column of rows (EditorShell). Stock shadcn Card, Accordion (the Pages box opens and closes, starts closed), Button, Input, AlertDialog, Dialog, Label and Sonner (Toaster).
// When the site passes onChangeAccess, each page row and the New page box have a "Who can see this" drop-down
// (Everyone or Admin only; the home page is always Everyone). Which parts show is decided by the `features` prop (the site's Site Features entry): Pages module (list, New page box, delete)
// only when features.pages is true, Upload flyer row and View flyers only when features.flyers is true, Site colors box only when features.colors is true.
// The Media library box is always shown (when the site passes onEditMedia). All three false shows a notice.
// Takes the site's functions as props; never fetches on its own and never names a site.
import { useMemo, useState, type ReactNode } from 'react';
import { Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogAction,
} from '@/components/ui/alert-dialog';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';
import { EditorShell } from './EditorShell';
import { FlyerUploadForm, type FlyerUpload } from './FlyerUploadForm';
import { FlyerList, type FlyerSummary } from './FlyerList';
import { TablePager } from '../frame/TablePager';
import { Choice } from '../kit/Choice';

// One compact box for a section that has only buttons: the title on the left, the buttons on the right (stacked under on a phone).
function SectionRow({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader className="gap-3 sm:flex sm:items-center sm:justify-between">
        <CardTitle>{title}</CardTitle>
        <CardAction className="static flex shrink-0 gap-2">{children}</CardAction>
      </CardHeader>
    </Card>
  );
}

// One collapsed box for a section with two buttons: the title opens it and the buttons are inside.
function ButtonsAccordion({ title, value, children }: { title: string; value: string; children: ReactNode }) {
  return (
    <Card>
      <CardContent>
        <Accordion>
          <AccordionItem value={value}>
            <AccordionTrigger>
              <span className="text-base font-medium">{title}</span>
            </AccordionTrigger>
            <AccordionContent className="flex flex-wrap gap-2">{children}</AccordionContent>
          </AccordionItem>
        </Accordion>
      </CardContent>
    </Card>
  );
}

export type PageAccess = 'everyone' | 'admin';
export type EditorPageSummary = { slug: string; updatedAt: string; access?: PageAccess };
const ACCESS_OPTIONS = [{ value: 'everyone', label: 'Everyone' }, { value: 'admin', label: 'Admin only' }];
// Which editor parts a site has turned on (a site with no entry passes all three as false).
export type SiteFeatures = { pages: boolean; flyers: boolean; colors: boolean };
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

interface EditorPageListProps {
  email: string;
  // Which parts of this screen show. Required: the site reads it from its own server.
  features: SiteFeatures;
  pages: EditorPageSummary[] | null;
  error: string | null;
  // Where visitors see a page, shown under the New page box (the site decides the address).
  pagePath: (slug: string) => string;
  // Names the site already uses for other addresses; a new page cannot be given one of them.
  reservedSlugs?: string[];
  onSignOut: () => void;
  // For a new page, access is what was chosen in the New page box (only when onChangeAccess is passed).
  onOpenPage: (slug: string, access?: PageAccess) => void;
  // Saves who can see a page; the "Who can see this" drop-downs show only when passed. Throws with a readable message.
  onChangeAccess?: (slug: string, access: PageAccess) => Promise<void>;
  onViewPage: (slug: string) => void;
  // The Site header & footer box is shown only when the site passes this and onViewSite.
  onEditSite?: () => void;
  // Opens the site colors entry; the row is shown only when the site offers it.
  onEditColors?: () => void;
  // Opens the media library; the Media library row is shown only when the site offers it.
  onEditMedia?: () => void;
  // Opens the products screen; the Products box is shown only when the site offers it (shop websites).
  onEditProducts?: () => void;
  // Opens the orders screen; the Orders box is shown only when the site offers it.
  onEditOrders?: () => void;
  // Opens the reports screen; the Reports box is shown only when the site offers it.
  onOpenReports?: () => void;
  // Opens the activity log screen; the Logs box is shown only when the site offers it.
  onOpenLogs?: () => void;
  // Opens the Print screen (PrintPage.tsx); the Print box is shown only when the site offers it.
  onOpenPrint?: () => void;
  // Opens the Automation screen; the Automation box is shown only when the site offers it.
  onEditAutomation?: () => void;
  onViewSite?: () => void;
  // Opens the messages screen; that box is shown only when the site offers it.
  onEditMessages?: () => void;
  // Opens the site's left menu screen; the Left menu box is shown only when the site offers it.
  onEditMenu?: () => void;
  // Opens the site's Payments screen (and Sales tax screen when onOpenSalesTax is also passed); the Payments box is shown only when the site offers it.
  onOpenPayments?: () => void;
  onOpenSalesTax?: () => void;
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
  email, features, pages, error, pagePath, reservedSlugs, onSignOut, onOpenPage, onViewPage, onEditSite, onEditColors, onEditMedia, onEditProducts, onEditOrders, onOpenReports, onOpenLogs, onOpenPrint, onEditAutomation, onEditMessages, onEditMenu, onOpenPayments, onOpenSalesTax, onViewSite, onUploadFlyer, onListFlyers, onDeleteFlyer, onDeleteExpiredFlyers, onDeletePage, onChangeAccess,
}: EditorPageListProps) {
  const [newAccess, setNewAccess] = useState<PageAccess>('everyone');
  const [savingAccess, setSavingAccess] = useState<string | null>(null);
  const [newSlug, setNewSlug] = useState('');
  const [toDelete, setToDelete] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [flyerOpen, setFlyerOpen] = useState(false);
  const [flyersOpen, setFlyersOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  // Search and pager only appear once the site has more than 25 pages.
  const filtered = useMemo(() => {
    const all = pages ?? [];
    const q = search.trim().toLowerCase();
    return q && all.length > 25 ? all.filter((p) => p.slug.toLowerCase().includes(q)) : all;
  }, [pages, search]);
  const visible = pages && pages.length > 25 ? filtered.slice((page - 1) * pageSize, page * pageSize) : filtered;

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

  const changeAccess = async (slug: string, access: PageAccess) => {
    if (!onChangeAccess) return;
    setSavingAccess(slug);
    try {
      await onChangeAccess(slug, access);
      toast.success(access === 'admin' ? `${slug} is now admin only` : `${slug} is now visible to everyone`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Could not change who can see this page. Try again.');
    } finally {
      setSavingAccess(null);
    }
  };

  const reserved = reservedSlugs?.includes(newSlug) ?? false;
  const valid = SLUG.test(newSlug) && !reserved;

  return (
    <EditorShell>
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Website pages</h1>
        <Button variant="outline" size="sm" onClick={onSignOut}>Sign out</Button>
      </div>
      <p className="text-sm text-muted-foreground">Signed in as {email}</p>

      {features.pages && (
        <Card>
          <CardContent>
            <Accordion>
              <AccordionItem value="pages">
                <AccordionTrigger>
                  <span className="text-base font-medium">Pages</span>
                </AccordionTrigger>
                <AccordionContent className="flex flex-col gap-3">
            {error && <p className="text-destructive">{error}</p>}
            {!pages && !error && <p className="text-muted-foreground">Loading…</p>}
            {pages && pages.length === 0 && <p className="text-muted-foreground">No pages yet. Make the first one below.</p>}
            {pages && pages.length > 25 && (
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input className="pl-9" placeholder="Search pages" value={search}
                  onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
              </div>
            )}
            {pages && pages.length > 0 && visible.length === 0 && <p className="text-muted-foreground">No pages match your search.</p>}
            {visible.map((p) => (
              <div key={p.slug} className="flex flex-col gap-3">
                <Separator />
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="font-medium break-words">{p.slug}</p>
                    <p className="text-xs text-muted-foreground">Last published {new Date(p.updatedAt).toLocaleString()}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {onChangeAccess && p.slug !== 'home' && (
                      <div className="w-36">
                        <Choice label={`Who can see ${p.slug}`} value={savingAccess === p.slug ? '' : p.access ?? 'everyone'}
                          placeholder="Saving…" options={ACCESS_OPTIONS} onChange={(v) => changeAccess(p.slug, v as PageAccess)} />
                      </div>
                    )}
                    <Button variant="outline" size="sm" onClick={() => onViewPage(p.slug)}>View</Button>
                    <Button size="sm" onClick={() => onOpenPage(p.slug)}>Edit</Button>
                    <Button variant="destructive" size="sm" onClick={() => setToDelete(p.slug)}>Delete</Button>
                  </div>
                </div>
              </div>
            ))}
            {pages && pages.length > 25 && filtered.length > 0 && (
              <TablePager page={page} pageSize={pageSize} total={filtered.length} onPageChange={setPage}
                onPageSizeChange={(n) => { setPageSize(n); setPage(1); }} />
            )}
            <Separator />
            <form className="flex flex-col gap-2" onSubmit={(e) => { e.preventDefault(); if (valid) onOpenPage(newSlug, onChangeAccess ? newAccess : undefined); }}>
              <label htmlFor="new-page" className="text-sm font-medium">New page</label>
              <div className="flex gap-2">
                <Input id="new-page" placeholder="Page name" value={newSlug}
                  onChange={(e) => setNewSlug(e.target.value.toLowerCase().replace(/\s+/g, '-'))} />
                <Button type="submit" disabled={!valid}>Create</Button>
              </div>
              {onChangeAccess && (
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">Who can see this</span>
                  <div className="w-36">
                    <Choice label="Who can see the new page" value={newAccess} options={ACCESS_OPTIONS}
                      onChange={(v) => setNewAccess(v as PageAccess)} />
                  </div>
                </div>
              )}
              <p className="text-xs text-muted-foreground">Lowercase letters, numbers and dashes.{reserved && ' That name is already used by the site. Choose another.'}{valid && ` Visitors will see it at ${pagePath(newSlug)}.`}</p>
            </form>
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </CardContent>
        </Card>
      )}

      {onEditProducts && (
        <SectionRow title="Products">
          <Button size="sm" onClick={onEditProducts}>Edit</Button>
        </SectionRow>
      )}

      {onEditOrders && (
        <SectionRow title="Orders">
          <Button size="sm" onClick={onEditOrders}>View</Button>
        </SectionRow>
      )}

      {onOpenReports && (
        <SectionRow title="Reports">
          <Button size="sm" onClick={onOpenReports}>View</Button>
        </SectionRow>
      )}

      {onOpenLogs && (
        <SectionRow title="Logs">
          <Button size="sm" onClick={onOpenLogs}>View</Button>
        </SectionRow>
      )}

      {onOpenPrint && (
        <SectionRow title="Print">
          <Button size="sm" onClick={onOpenPrint}>View</Button>
        </SectionRow>
      )}

      {onEditMessages && (
        <SectionRow title="Messages">
          <Button size="sm" onClick={onEditMessages}>Edit</Button>
        </SectionRow>
      )}

      {onEditMedia && (
        <SectionRow title="Media library">
          <Button size="sm" onClick={onEditMedia}>Edit</Button>
        </SectionRow>
      )}

      {onEditAutomation && (
        <SectionRow title="Automation">
          <Button size="sm" onClick={onEditAutomation}>Edit</Button>
        </SectionRow>
      )}

      {features.flyers && onUploadFlyer && (
        <ButtonsAccordion title="Upload flyer" value="flyer">
          {onListFlyers && onDeleteFlyer && onDeleteExpiredFlyers && (
            <Button variant="outline" size="sm" onClick={() => setFlyersOpen(true)}>View flyers</Button>
          )}
          <Button size="sm" onClick={() => setFlyerOpen(true)}>Upload</Button>
        </ButtonsAccordion>
      )}

      {onOpenPayments && (
        <ButtonsAccordion title="Payments" value="payments">
          <Button size="sm" onClick={onOpenPayments}>Open</Button>
          {onOpenSalesTax && <Button variant="outline" size="sm" onClick={onOpenSalesTax}>Sales tax</Button>}
        </ButtonsAccordion>
      )}

      {(onEditMenu || (onEditSite && onViewSite) || (features.colors && onEditColors)) && (
        <h2 className="mt-4 text-lg font-semibold">Site settings</h2>
      )}

      {onEditMenu && (
        <SectionRow title="Left menu">
          <Button size="sm" onClick={onEditMenu}>Edit</Button>
        </SectionRow>
      )}

      {onEditSite && onViewSite && (
        <ButtonsAccordion title="Site header & footer" value="site-header">
          <Button variant="outline" size="sm" onClick={onViewSite}>View</Button>
          <Button size="sm" onClick={onEditSite}>Edit</Button>
        </ButtonsAccordion>
      )}

      {features.colors && onEditColors && (
        <SectionRow title="Site colors">
          <Button size="sm" onClick={onEditColors}>Edit</Button>
        </SectionRow>
      )}

      {!features.pages && !features.flyers && !features.colors && (
        <p className="text-sm text-muted-foreground">Page editing, flyers and site colors are not turned on for this website yet.</p>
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
