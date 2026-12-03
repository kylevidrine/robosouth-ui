// Shared "Add block" button and dialog for the block page builder: one button per block type with a short hint, one
// column on a phone and two from the small breakpoint up. Stock shadcn Button and Dialog.
import { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { BLOCK_TYPES, createBlock, type Block } from './pageBlocks';

export function AddBlockDialog({ onAdd }: { onAdd: (b: Block) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <Plus /> Add block
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add block</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {BLOCK_TYPES.map((t) => (
              <Button
                key={t.type}
                variant="outline"
                className="h-auto flex-col items-start gap-0.5 py-2 text-left"
                onClick={() => {
                  onAdd(createBlock(t.type));
                  setOpen(false);
                }}
              >
                <span className="font-medium">{t.label}</span>
                <span className="text-xs font-normal text-muted-foreground">{t.hint}</span>
              </Button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
