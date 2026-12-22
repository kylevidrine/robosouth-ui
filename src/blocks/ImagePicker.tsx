// Picture field for the website editor's blocks: shows the chosen picture with "Upload" (pick a file from the
// computer; the site's server saves it to the media library) and "Choose" (a dialog listing the pictures already in
// the media library, with a search box above and the shared TablePager below). Phone: the dialog fills the width and
// shows two pictures per row; desktop: four per row. Stock shadcn Button, Input, Dialog (+ Badge, Select, Pagination
// through TablePager). Never fetches on its own: the site passes a MediaLibrary that calls its own server.
// imageField() wraps it as a Puck custom field so every block's picture uses it.
import { useEffect, useMemo, useRef, useState } from 'react';
import { FieldLabel, type CustomField } from '@puckeditor/core';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { TablePager } from '../frame/TablePager';

export interface MediaImage {
  id: string;
  name: string;
  // Full picture address saved into the page.
  url: string;
  // Small version for the picker grid.
  thumbnailUrl: string;
}

// The site's calls to its own server (which holds the media library's write key). Each throws with a readable message.
export interface MediaLibrary {
  list: () => Promise<MediaImage[]>;
  upload: (file: File) => Promise<MediaImage>;
  // Removes one picture by its id. Optional: the Media library screen shows its Delete buttons only when the site passes it.
  delete?: (id: string) => Promise<void>;
}

interface ImagePickerProps {
  value: string;
  onChange: (url: string) => void;
  media: MediaLibrary;
  readOnly?: boolean;
  // Told true when an upload starts and false when it ends, so a form around the picker can hold its Save button until the picture is in.
  onBusyChange?: (busy: boolean) => void;
}

export function ImagePicker({ value, onChange, media, readOnly, onBusyChange }: ImagePickerProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  const upload = async (file: File) => {
    setBusy(true);
    onBusyChange?.(true);
    setError(null);
    try {
      const image = await media.upload(file);
      onChange(image.url);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The picture could not be uploaded. Try again.');
    } finally {
      setBusy(false);
      onBusyChange?.(false);
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  return (
    <div className="flex flex-col gap-2">
      {value && <img src={value} alt="" className="w-full max-h-40 object-contain rounded-md border bg-muted" />}
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" disabled={readOnly || busy} onClick={() => fileInput.current?.click()}>
          {busy ? 'Uploading…' : 'Upload'}
        </Button>
        <Button type="button" variant="outline" size="sm" disabled={readOnly || busy} onClick={() => setOpen(true)}>Choose</Button>
        {value && <Button type="button" variant="ghost" size="sm" disabled={readOnly || busy} onClick={() => onChange('')}>Remove</Button>}
      </div>
      <input
        ref={fileInput}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => { const file = e.target.files?.[0]; if (file) upload(file); }}
      />
      {error && <p className="text-sm text-destructive">{error}</p>}
      <MediaDialog open={open} onOpenChange={setOpen} media={media} onPick={(url) => { onChange(url); setOpen(false); }} />
    </div>
  );
}

function MediaDialog({ open, onOpenChange, media, onPick }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  media: MediaLibrary;
  onPick: (url: string) => void;
}) {
  const [images, setImages] = useState<MediaImage[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  useEffect(() => {
    if (!open) return;
    setImages(null);
    setError(null);
    media.list().then(setImages).catch((e) => setError(e instanceof Error ? e.message : 'The pictures could not be loaded. Try again.'));
  }, [open, media]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (images || []).filter((i) => !q || i.name.toLowerCase().includes(q));
  }, [images, search]);
  const shown = filtered.slice((page - 1) * pageSize, page * pageSize);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Choose a picture</DialogTitle>
          <DialogDescription>Pictures already in your media library.</DialogDescription>
        </DialogHeader>
        <Input placeholder="Search pictures" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        {error && <p className="text-sm text-destructive">{error}</p>}
        {!error && !images && <p className="text-sm text-muted-foreground">Loading…</p>}
        {images && filtered.length === 0 && <p className="text-sm text-muted-foreground">No pictures found.</p>}
        {shown.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {shown.map((image) => (
              <Button
                key={image.id}
                type="button"
                variant="outline"
                className="h-auto p-1 flex flex-col items-stretch gap-1 overflow-hidden"
                onClick={() => onPick(image.url)}
              >
                <img src={image.thumbnailUrl} alt={image.name} loading="lazy" className="aspect-square w-full object-cover rounded-sm" />
                <span className="truncate text-xs text-muted-foreground">{image.name}</span>
              </Button>
            ))}
          </div>
        )}
        {filtered.length > 0 && (
          <TablePager
            page={page}
            pageSize={pageSize}
            total={filtered.length}
            onPageChange={setPage}
            onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

// A Puck field that edits a picture address with the picker above.
export function imageField(label: string, media: MediaLibrary): CustomField<string> {
  return {
    type: 'custom',
    label,
    render: ({ value, onChange, readOnly }) => (
      <FieldLabel label={label} el="div" readOnly={readOnly}>
        <ImagePicker value={value || ''} onChange={onChange} media={media} readOnly={readOnly} />
      </FieldLabel>
    ),
  };
}
