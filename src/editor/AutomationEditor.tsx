// The Automation screen (/edit?part=automation on each shop website): the address an automation sends products to, and this
// site's key. A new key is shown once; after that only its last 4 characters, when it was made and when it was last used
// (Central time). Replacing or deleting a key asks first.
// Phone and desktop: one narrow column (EditorShell), each value in a read-only box with Copy beside it.
// Takes the site's calls as a prop and never fetches on its own. Stock shadcn AlertDialog, Card, Button, Input, Label and Sonner (Toaster).
import { useCallback, useEffect, useState } from 'react';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Toaster } from '@/components/ui/sonner';
import { toast } from 'sonner';
import { EditorShell } from './EditorShell';

export interface AutomationKeyInfo {
  keyEnd: string | null;
  madeAt: string | null;
  lastUsedAt: string | null;
}

export interface AutomationAdapter {
  // Makes a new key for this site, cancelling any earlier one, and returns it this one time.
  createKey: () => Promise<string>;
  // Details of this site's current key, or null when there is none. The key itself is never returned.
  keyInfo: () => Promise<AutomationKeyInfo | null>;
  // Cancels this site's key.
  deleteKey: () => Promise<void>;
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
  const [busy, setBusy] = useState(true);
  // undefined while loading or if it cannot be read; the lines are then left out and replacing still asks first.
  const [info, setInfo] = useState<AutomationKeyInfo | null | undefined>(undefined);
  const [confirm, setConfirm] = useState<'replace' | 'delete' | null>(null);

  const load = useCallback(() => automation.keyInfo().then(setInfo, () => setInfo(undefined)), [automation]);
  useEffect(() => {
    load().finally(() => setBusy(false));
  }, [load]);

  // Runs one change to the key, then reads the details again. The buttons stay off until both are done.
  const run = async (change: () => Promise<void>, failed: string) => {
    setConfirm(null);
    setBusy(true);
    try {
      await change();
      setInfo(undefined);
      await load();
    } catch (error) {
      toast.error(error instanceof Error && error.message ? error.message : failed);
    } finally {
      setBusy(false);
    }
  };

  const create = () => run(async () => setKey(await automation.createKey()), 'The key could not be made. Try again.');
  const remove = () => run(async () => { await automation.deleteKey(); setKey(null); }, 'The key could not be deleted. Try again.');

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
          {info && (
            <div className="flex flex-col gap-1 text-sm text-muted-foreground">
              {info.keyEnd && <p>Key ends in {info.keyEnd}</p>}
              {info.madeAt && <p>Key made {central(info.madeAt)}</p>}
              {info.lastUsedAt && <p>Last used {central(info.lastUsedAt)}</p>}
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => (info === null ? create() : setConfirm('replace'))} disabled={busy}>Create key</Button>
            {info && <Button variant="destructive" onClick={() => setConfirm('delete')} disabled={busy}>Delete key</Button>}
          </div>
        </CardContent>
      </Card>
      <AlertDialog open={confirm === 'replace'} onOpenChange={(open) => !open && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Replace key?</AlertDialogTitle>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={create}>Replace</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={confirm === 'delete'} onOpenChange={(open) => !open && setConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete key?</AlertDialogTitle>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={remove}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <Toaster />
    </EditorShell>
  );
}
