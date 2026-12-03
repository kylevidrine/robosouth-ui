// Shared block settings dialog for the block page builder: one form per block type (title, text, links as
// "name | web address" lines, button text and address, embed address and height, table columns and rows, tab names).
// Opening it always starts from the block's saved values; Cancel / Save. Same on phone and desktop.
// Stock shadcn Button, Dialog, Input and Textarea.
import { useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { newId } from '../kit/newId';
import type { Block } from './pageBlocks';

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm">
      <span className="text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

const lines = (s: string) => s.split('\n').map((l) => l.trim()).filter(Boolean);

function SettingsForm({ block, onSave, onClose }: { block: Block; onSave: (b: Block) => void; onClose: () => void }) {
  const [draft, setDraft] = useState<Block>(block);
  // text-area helpers for the list-like settings
  const [linksText, setLinksText] = useState(block.type === 'links' ? block.links.map((l) => `${l.label} | ${l.url}`).join('\n') : '');
  const [columnsText, setColumnsText] = useState(block.type === 'table' ? block.columns.join(', ') : '');
  const [rowsText, setRowsText] = useState(block.type === 'table' ? block.rows.map((r) => r.join(' | ')).join('\n') : '');
  const [tabsText, setTabsText] = useState(block.type === 'tabs' ? block.tabs.map((t) => t.title).join(', ') : '');

  function save() {
    let next = draft;
    if (draft.type === 'links') {
      next = {
        ...draft,
        links: lines(linksText).map((l) => {
          const [label, ...rest] = l.split('|');
          return rest.length ? { label: label.trim(), url: rest.join('|').trim() } : { label: l, url: l };
        }),
      };
    }
    if (draft.type === 'table') {
      const columns = columnsText.split(',').map((c) => c.trim()).filter(Boolean);
      next = { ...draft, columns, rows: lines(rowsText).map((r) => r.split('|').map((c) => c.trim())) };
    }
    if (draft.type === 'tabs') {
      const titles = tabsText.split(',').map((t) => t.trim()).filter(Boolean);
      next = {
        ...draft,
        tabs: titles.map((title, i) => ({ id: draft.tabs[i]?.id ?? newId(), title, blocks: draft.tabs[i]?.blocks ?? [] })),
      };
    }
    onSave(next);
    onClose();
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>Block settings</DialogTitle>
      </DialogHeader>
      <div className="flex flex-col gap-3">
        {draft.type === 'text' && (
          <>
            <Field label="Title">
              <Input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
            </Field>
            <Field label="Text">
              <Textarea value={draft.body} rows={5} onChange={(e) => setDraft({ ...draft, body: e.target.value })} />
            </Field>
          </>
        )}
        {draft.type === 'links' && (
          <>
            <Field label="Title">
              <Input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
            </Field>
            <Field label="Links (one per line: name | web address)">
              <Textarea value={linksText} rows={5} onChange={(e) => setLinksText(e.target.value)} />
            </Field>
          </>
        )}
        {draft.type === 'button' && (
          <>
            <Field label="Button text">
              <Input value={draft.label} onChange={(e) => setDraft({ ...draft, label: e.target.value })} />
            </Field>
            <Field label="Web address">
              <Input value={draft.url} placeholder="https://" onChange={(e) => setDraft({ ...draft, url: e.target.value })} />
            </Field>
          </>
        )}
        {draft.type === 'embed' && (
          <>
            <Field label="Title">
              <Input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
            </Field>
            <Field label="Web address">
              <Input value={draft.url} placeholder="https://" onChange={(e) => setDraft({ ...draft, url: e.target.value })} />
            </Field>
            <Field label="Height (pixels)">
              <Input type="number" value={draft.height} onChange={(e) => setDraft({ ...draft, height: Math.max(100, Number(e.target.value) || 400) })} />
            </Field>
          </>
        )}
        {draft.type === 'table' && (
          <>
            <Field label="Title">
              <Input value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
            </Field>
            <Field label="Columns (separated by commas)">
              <Input value={columnsText} onChange={(e) => setColumnsText(e.target.value)} />
            </Field>
            <Field label="Rows (one per line, cells separated by |)">
              <Textarea value={rowsText} rows={5} onChange={(e) => setRowsText(e.target.value)} />
            </Field>
          </>
        )}
        {draft.type === 'tabs' && (
          <Field label="Tab names (separated by commas)">
            <Input value={tabsText} onChange={(e) => setTabsText(e.target.value)} />
          </Field>
        )}
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button onClick={save}>Save</Button>
      </div>
    </>
  );
}

export function BlockSettingsDialog({ block, open, onOpenChange, onSave }: {
  block: Block;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSave: (b: Block) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <SettingsForm block={block} onSave={onSave} onClose={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}
