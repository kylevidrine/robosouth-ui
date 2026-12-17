// Add a video: the two ways side by side, a file from this computer or one already in a storage folder
// (search box and pager; the folder is only read). Stock shadcn: Badge, Button, Dialog, Input, Label, Select, Pagination.
import { useState } from 'react';
import { ArrowLeft, FolderOpen } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TablePager } from '../frame/TablePager';
import { formatSize } from './format';

export type StorageVideo = { path: string; name: string; folder: string; size: number; modified: string; added?: boolean };

export function AddVideoDialog({ open, onOpenChange, folderLabel, onFile, onBrowse, videos, loading, error, busyPath, onPick }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // The storage folder's everyday name, for example "Acadiana Rewind folder".
  folderLabel: string;
  onFile: (file: File) => void;
  // Called when the folder is opened, to load its list.
  onBrowse: () => void;
  videos: StorageVideo[];
  loading?: boolean;
  error?: string | null;
  busyPath?: string | null;
  onPick: (video: StorageVideo) => void;
}) {
  const [folderOpen, setFolderOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const q = query.trim().toLowerCase();
  const found = q ? videos.filter((v) => `${v.folder} ${v.name}`.toLowerCase().includes(q)) : videos;
  const current = Math.min(page, Math.max(1, Math.ceil(found.length / pageSize)));
  const shown = found.slice((current - 1) * pageSize, current * pageSize);
  const change = (next: boolean) => { if (!next) setFolderOpen(false); onOpenChange(next); };
  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogContent className={folderOpen ? 'flex max-h-[90dvh] flex-col sm:max-w-2xl' : 'sm:max-w-md'}>
        <DialogHeader>
          <DialogTitle>{folderOpen ? folderLabel : 'Add a video'}</DialogTitle>
          <DialogDescription>{folderOpen ? 'Choose a video. The original is only read, never changed.' : 'Upload from your computer, or pick one that is already stored.'}</DialogDescription>
        </DialogHeader>
        {!folderOpen ? (
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="add-video-file">A file from my computer</Label>
              <Input
                id="add-video-file"
                type="file"
                accept="video/*,.mkv,.avi,.mpg,.mpeg,.ts"
                onChange={(e) => { const file = e.target.files?.[0]; if (file) { onFile(file); change(false); } }}
              />
              <p className="text-xs text-muted-foreground">It keeps uploading while you use the rest of the app.</p>
            </div>
            <Button variant="outline" onClick={() => { setFolderOpen(true); setPage(1); onBrowse(); }}><FolderOpen /> Pick from the {folderLabel}</Button>
          </div>
        ) : (
          <>
            <Button variant="ghost" size="sm" className="self-start" onClick={() => setFolderOpen(false)}><ArrowLeft /> Back</Button>
            <Input value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} placeholder="Search videos…" />
            <div className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto">
              {loading && <p className="text-sm text-muted-foreground">Loading…</p>}
              {error && <p className="text-sm text-destructive">{error}</p>}
              {!loading && !error && found.length === 0 && <p className="text-sm text-muted-foreground">No videos found.</p>}
              {shown.map((v) => (
                <div key={v.path} className="flex items-center justify-between gap-3 border-b border-border py-2">
                  <div className="min-w-0">
                    <p className="break-all text-sm font-medium">{v.name}</p>
                    <p className="text-xs text-muted-foreground">{v.folder ? `${v.folder} · ` : ''}{formatSize(v.size)}</p>
                  </div>
                  {v.added ? <Badge variant="secondary">Added</Badge> : (
                    <Button size="sm" variant="outline" disabled={Boolean(busyPath)} onClick={() => { onPick(v); }}>{busyPath === v.path ? 'Adding…' : 'Add'}</Button>
                  )}
                </div>
              ))}
            </div>
            <TablePager page={current} pageSize={pageSize} total={found.length} onPageChange={setPage} onPageSizeChange={setPageSize} compactOnPhone />
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
