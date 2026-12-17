// Review the clips cut from a video: play, keep or discard, give a title. Search box and pager.
// With toReviewOnly, only clips still undecided are listed (marking one takes it off the list) and the count shows how many are left.
// The app owns the data: it passes the clips (with addresses the browser can play) and saves changes in onSave.
// Stock shadcn components: Badge, Button, Card, Dialog, Input, Select, Pagination.
import { useState } from 'react';
import { Check, Play, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { TablePager } from '../frame/TablePager';
import { formatLength } from './format';

export type ReviewClip = {
  id: string;
  number: number;
  title: string;
  keep: 'undecided' | 'keep' | 'discard';
  start: number;
  end: number;
  duration: number;
  videoUrl: string;
  posterUrl: string;
  missing?: boolean;
};
export type ClipChange = Partial<Pick<ReviewClip, 'keep' | 'title'>>;

export function ClipList({ clips, onSave, emptyText = 'No clips yet.', toReviewOnly = false }: { toReviewOnly?: boolean; clips: ReviewClip[]; onSave: (id: string, change: ClipChange) => Promise<void> | void; emptyText?: string }) {
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [playing, setPlaying] = useState<ReviewClip | null>(null);
  const q = query.trim().toLowerCase();
  const listed = toReviewOnly ? clips.filter((c) => c.keep === 'undecided') : clips;
  const found = q ? listed.filter((c) => `clip ${c.number} ${c.title} ${c.keep}`.toLowerCase().includes(q)) : listed;
  const current = Math.min(page, Math.max(1, Math.ceil(found.length / pageSize)));
  const shown = found.slice((current - 1) * pageSize, current * pageSize);
  const reviewed = clips.filter((c) => c.keep !== 'undecided').length;

  if (clips.length === 0) return <p className="text-sm text-muted-foreground">{emptyText}</p>;
  if (listed.length === 0) return <p className="text-sm text-muted-foreground">All clips reviewed.</p>;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <Input className="max-w-sm" value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} placeholder="Search clips…" />
        <Badge variant="secondary">{toReviewOnly ? `${listed.length} left to review` : `${reviewed} of ${clips.length} reviewed`}</Badge>
      </div>
      {found.length === 0 && <p className="text-sm text-muted-foreground">Nothing matches that search.</p>}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {shown.map((clip) => (
          <Card key={clip.id} className="pt-0">
            <Button
              variant="ghost"
              className="relative block h-auto w-full overflow-hidden rounded-none p-0"
              disabled={clip.missing}
              onClick={() => setPlaying(clip)}
              aria-label={`Play clip ${clip.number}`}
            >
              <img src={clip.posterUrl} alt="" loading="lazy" className="aspect-video w-full object-cover" />
              <span className="absolute inset-0 flex items-center justify-center"><Badge><Play /> {formatLength(clip.duration)}</Badge></span>
            </Button>
            <CardContent className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium">Clip {clip.number}</span>
                <span className="text-xs text-muted-foreground">{formatLength(clip.start)} to {formatLength(clip.end)}</span>
              </div>
              {clip.missing && <p className="text-sm text-destructive">This clip's file could not be found.</p>}
              <Input
                key={`${clip.id}:${clip.title}`}
                defaultValue={clip.title}
                placeholder="Title"
                aria-label={`Title for clip ${clip.number}`}
                onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
                onBlur={(e) => { const title = e.target.value.trim(); if (title !== clip.title) void onSave(clip.id, { title }); }}
              />
              <div className="grid grid-cols-2 gap-2">
                <Button variant={clip.keep === 'keep' ? 'default' : 'outline'} onClick={() => void onSave(clip.id, { keep: clip.keep === 'keep' ? 'undecided' : 'keep' })}><Check /> Keep</Button>
                <Button variant={clip.keep === 'discard' ? 'destructive' : 'outline'} onClick={() => void onSave(clip.id, { keep: clip.keep === 'discard' ? 'undecided' : 'discard' })}><X /> Discard</Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      <TablePager page={current} pageSize={pageSize} total={found.length} onPageChange={setPage} onPageSizeChange={setPageSize} compactOnPhone />
      <Dialog open={Boolean(playing)} onOpenChange={(o: boolean) => { if (!o) setPlaying(null); }}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader><DialogTitle>{playing ? playing.title || `Clip ${playing.number}` : ''}</DialogTitle></DialogHeader>
          {playing && <video key={playing.id} src={playing.videoUrl} controls autoPlay playsInline className="max-h-[70dvh] w-full" />}
        </DialogContent>
      </Dialog>
    </div>
  );
}
