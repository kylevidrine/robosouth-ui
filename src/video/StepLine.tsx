// The line a video travels along (for example Upload, Cut, Review, Post). Steps before `now` are done.
// Theme variables only.
export function StepLine({ steps, now, note }: { steps: string[]; now: number; note?: string | null }) {
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
      {steps.map((label, i) => {
        const done = i < now;
        const here = i === now;
        return (
          <span key={label} className="flex items-center gap-2">
            {i > 0 && <span className={`h-px w-4 ${done ? 'bg-primary' : 'bg-border'}`} />}
            <span className={`size-2.5 rounded-full ${done ? 'bg-primary' : here ? 'bg-foreground ring-4 ring-primary/40' : 'bg-border'}`} />
            <span className={here ? 'font-medium text-foreground' : ''}>{label}{here && note ? ` · ${note}` : ''}</span>
          </span>
        );
      })}
    </div>
  );
}
