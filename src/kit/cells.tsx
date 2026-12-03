// Shared table cell helpers so every table looks the same on phone and desktop: CELL class names for cell content,
// dash() for empty values and StatusPill, a small pill whose tone picks one of the stock Badge variants (it follows
// the app's theme). Stock shadcn Badge. (The frame's StatusBadge takes a label and good/active/neutral/bad tones;
// StatusPill takes children and the Badge's own variant names.)
import type { ReactNode } from 'react';
import { Badge } from '@/components/ui/badge';

export const CELL = {
  strong: 'font-medium',
  mono: 'font-mono text-xs',
  small: 'text-sm',
  muted: 'text-muted-foreground',
  truncate: 'block max-w-[16rem] truncate',
};

// Shows an em dash when a value is empty.
export function dash(value: ReactNode): ReactNode {
  return value === null || value === undefined || value === '' ? '—' : value;
}

export type PillTone = 'default' | 'secondary' | 'destructive' | 'outline';

export function StatusPill({ children, tone = 'secondary' }: { children: ReactNode; tone?: PillTone }) {
  return <Badge variant={tone}>{children}</Badge>;
}
