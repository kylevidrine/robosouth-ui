// Progress for work that carries on in the background (uploads, cutting), shown on every page without covering it.
// Stock shadcn: Button, Card, Input, Label, Progress.
import { useState } from 'react';
import { ChevronDown, ChevronUp, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { useUploads } from './UploadProvider';

export type BackgroundJob = { id: string; name: string; detail: string; percent: number; onOpen?: () => void };

export function JobsCard({ jobs = [] }: { jobs?: BackgroundJob[] }) {
  const uploads = useUploads();
  const [hidden, setHidden] = useState(false);
  const total = uploads.jobs.length + jobs.length;
  if (!total) return null;
  return (
    <div className="fixed inset-x-2 bottom-2 z-40 sm:left-auto sm:w-80">
      <Card className="gap-2 py-3 shadow-lg">
        <CardContent className="flex flex-col gap-3 px-3">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">Working ({total})</span>
            <Button size="icon-sm" variant="ghost" aria-label={hidden ? 'Show progress' : 'Hide progress'} onClick={() => setHidden(!hidden)}>{hidden ? <ChevronUp /> : <ChevronDown />}</Button>
          </div>
          {!hidden && (
            <div className="flex max-h-64 flex-col gap-3 overflow-y-auto">
              {uploads.jobs.map((j) => (
                <div key={j.key} className="flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="min-w-0 truncate text-sm">{j.name}</span>
                    <Button size="icon-sm" variant="ghost" aria-label={`Discard ${j.name}`} onClick={() => uploads.discard(j.key)}><X /></Button>
                  </div>
                  <Progress value={j.percent} />
                  <span className={`text-xs ${j.error ? 'text-destructive' : 'text-muted-foreground'}`}>
                    {j.error || (j.status === 'queued' ? 'Waiting to upload' : j.status === 'stopped' ? `Not finished · ${j.percent}% saved` : `Uploading · ${j.percent}%`)}
                  </span>
                  {j.status === 'failed' && <Button size="sm" variant="outline" onClick={() => uploads.retry(j.key)}>Retry</Button>}
                  {j.status === 'stopped' && (
                    <div className="flex flex-col gap-1">
                      <Label htmlFor={`resume-${j.key}`} className="text-xs">Choose the same file to carry on</Label>
                      <Input id={`resume-${j.key}`} type="file" onChange={(e) => { const file = e.target.files?.[0]; if (file) uploads.resume(j.key, file); e.target.value = ''; }} />
                      <Button size="sm" variant="outline" onClick={() => uploads.discard(j.key)}>Discard</Button>
                    </div>
                  )}
                </div>
              ))}
              {jobs.map((j) => (
                <div key={j.id} className="flex flex-col gap-1">
                  <Button variant="link" className="h-auto justify-start p-0" onClick={j.onOpen}><span className="min-w-0 truncate">{j.name}</span></Button>
                  <Progress value={j.percent} />
                  <span className="text-xs text-muted-foreground">{j.detail} · {Math.round(j.percent)}%</span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
