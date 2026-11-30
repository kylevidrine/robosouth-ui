// The narrow centered column the website editor uses for its page list, sign-in messages, loading and errors.
// Phone: full width with a side gutter. Desktop: one column, at most a large-phone width, centered. No shadcn components.
import type { ReactNode } from 'react';

export function EditorShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh bg-background text-foreground flex justify-center px-4 py-10">
      <div className="w-full max-w-lg flex flex-col gap-6">{children}</div>
    </div>
  );
}
