// The Automation screen (/edit?part=automation on each shop website): the address an automation sends products to, and the
// button that makes this site's key, with a line saying when the current key was made (Central time). A new key is shown once; pressing the button again replaces the old one.
// Phone and desktop: one narrow column (EditorShell), each value in a read-only box with Copy beside it.
// Takes the site's calls as a prop and never fetches on its own. Stock shadcn Card, Button, Input, Label and Sonner (Toaster).
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';
import { EditorShell } from './EditorShell';

export interface AutomationAdapter {
  // Makes a new key for this site, cancelling any earlier one, and returns it this one time.
  createKey: () => Promise<string>;
  // When this site's current key was made, or null before the first one. The key itself is never returned.
  keyMadeAt: () => Promise<string | null>;
}

const central = (iso: string) =>
  new Date(iso).toLocaleString('en-US', { timeZone: 'America/Chicago', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit' });

const copy = (value: string) =>
  navigator.clipboard.writeText(value).then(() => toast.success('Copied'), () => toast.error('Could not copy. Select the text and copy it.'));

function CopyRow({ id, label, value }: { id: string; label: string; value: string }) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex gap-2">
        <Input id={id} readOnly value={value} onFocus={(e) => e.target.select()} />
        <Button variant="outline" onClick={() => copy(value)}>Copy</Button>
      </div>
    </div>
  );
}

export function AutomationEditor({ automation, address, onBack }: { automation: AutomationAdapter; address: string; onBack: () => void }) {
  const [key, setKey] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [madeAt, setMadeAt] = useState<string | null>(null);

  // Read on opening and again after a new key is made. If it cannot be read, the line is simply left out.
  useEffect(() => {
    let live = true;
    automation.keyMadeAt().then((value) => { if (live) setMadeAt(value); }, () => {});
    return () => { live = false; };
  }, [automation, key]);

  const create = async () => {
    setBusy(true);
    try {
      setKey(await automation.createKey());
    } catch (error) {
      toast.error(error instanceof Error && error.message ? error.message : 'The key could not be made. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <EditorShell>
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Automation</h1>
        <Button variant="outline" size="sm" onClick={onBack}>Back to pages</Button>
      </div>
      <Card>
        <CardContent className="flex flex-col gap-4">
          <CopyRow id="automation-address" label="Address" value={address} />
          {key && <CopyRow id="automation-key" label="Key" value={key} />}
          {madeAt && <p className="text-sm text-muted-foreground">Key made {central(madeAt)}</p>}
          <Button className="self-start" onClick={create} disabled={busy}>Create key</Button>
        </CardContent>
      </Card>
      <Toaster />
    </EditorShell>
  );
}
