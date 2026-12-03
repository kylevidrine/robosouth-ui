// Shared Add/Edit dialog: fields in, onSave / onDelete out. One column of inputs on a phone, two columns from the
// small breakpoint up. A save or delete that throws keeps the dialog open and shows "Not saved: <message>". Delete
// (editing only) asks "Delete this entry?" inline first. The form is a child of the dialog so it starts fresh every
// time it opens. Stock shadcn Button, Dialog and Input.
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';

export interface FieldDef {
  key: string;
  label: string;
  type?: 'text' | 'number' | 'email';
  placeholder?: string;
}

export type FormValues = Record<string, string>;

export interface AddEditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  fields: FieldDef[];
  initial: FormValues | null; // null = adding a new entry, values = editing
  onSave: (values: FormValues) => Promise<void> | void; // throw to show "Not saved: ..." and keep the dialog open
  onDelete?: () => Promise<void> | void; // only editing shows Delete
}

export function AddEditDialog(props: AddEditDialogProps) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent>
        <DialogForm {...props} />
      </DialogContent>
    </Dialog>
  );
}

function DialogForm({ onOpenChange, title, fields, initial, onSave, onDelete }: AddEditDialogProps) {
  const [form, setForm] = useState<FormValues>(() => Object.fromEntries(fields.map((f) => [f.key, initial?.[f.key] ?? ''])));
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  async function run(action: () => Promise<void> | void) {
    setSaving(true);
    setSaveError(null);
    try {
      await action();
      onOpenChange(false);
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
      </DialogHeader>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {fields.map((f) => (
          <label key={f.key} className="flex flex-col gap-1.5 text-sm">
            <span className="text-muted-foreground">{f.label}</span>
            <Input
              type={f.type ?? 'text'}
              value={form[f.key]}
              placeholder={f.placeholder}
              onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
            />
          </label>
        ))}
      </div>
      {saveError && <p className="text-sm text-destructive">Not saved: {saveError}</p>}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          {initial && onDelete &&
            (confirmDelete ? (
              <span className="flex flex-wrap items-center gap-2 text-sm">
                Delete this entry?
                <Button variant="destructive" size="sm" disabled={saving} onClick={() => run(onDelete)}>
                  Yes, delete
                </Button>
                <Button variant="outline" size="sm" onClick={() => setConfirmDelete(false)}>
                  No
                </Button>
              </span>
            ) : (
              <Button variant="outline" size="sm" onClick={() => setConfirmDelete(true)}>
                Delete
              </Button>
            ))}
        </div>
        <div className="flex gap-2">
          <Button variant="outline" disabled={saving} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button disabled={saving} onClick={() => run(() => onSave(form))}>
            {saving ? 'Saving...' : 'Save'}
          </Button>
        </div>
      </div>
    </>
  );
}
