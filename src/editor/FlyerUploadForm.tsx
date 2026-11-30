// The "Upload flyer" form on the website editor's page list: a flyer name, the event date and a picture picked from the
// phone's photos or camera (or a file on a computer). Shown in a dialog; the page list opens it from its Upload flyer row.
// Phone and desktop: the dialog is one column; the picture picker is a native file input limited to pictures.
// Stock shadcn Dialog, Button, Input and Label. Takes the site's save function as a prop; never fetches on its own.
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';

export type FlyerUpload = { title: string; eventDate: string; file: File };

interface FlyerUploadFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  // Saves the flyer on the site's server; throws with a readable message when it fails.
  onUploadFlyer: (flyer: FlyerUpload) => Promise<void>;
  // Called after a successful save (the page list shows a confirmation).
  onUploaded: () => void;
}

export function FlyerUploadForm({ open, onOpenChange, onUploadFlyer, onUploaded }: FlyerUploadFormProps) {
  const [title, setTitle] = useState('');
  const [eventDate, setEventDate] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const ready = title.trim() !== '' && eventDate !== '' && file !== null;

  const reset = () => { setTitle(''); setEventDate(''); setFile(null); setError(null); if (fileInput.current) fileInput.current.value = ''; };
  const close = (next: boolean) => { if (saving) return; if (!next) reset(); onOpenChange(next); };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ready || !file) return;
    setSaving(true);
    setError(null);
    try {
      await onUploadFlyer({ title: title.trim(), eventDate, file });
      reset();
      onOpenChange(false);
      onUploaded();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not upload this flyer. Try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent>
        <form className="flex flex-col gap-4" onSubmit={submit}>
          <DialogHeader>
            <DialogTitle>Upload flyer</DialogTitle>
            <DialogDescription>Flyers are hidden from the site automatically after the event date.</DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <Label htmlFor="flyer-title">Flyer name</Label>
            <Input id="flyer-title" value={title} onChange={(e) => setTitle(e.target.value)} disabled={saving} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="flyer-date">Event date</Label>
            <Input id="flyer-date" type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} disabled={saving} />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="flyer-file">Flyer picture</Label>
            <Input id="flyer-file" ref={fileInput} type="file" accept="image/*" disabled={saving}
              onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" disabled={saving} onClick={() => close(false)}>Cancel</Button>
            <Button type="submit" disabled={!ready || saving}>{saving ? 'Uploading…' : 'Upload flyer'}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
