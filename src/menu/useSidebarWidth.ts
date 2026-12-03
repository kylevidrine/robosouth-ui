// Shared hook that makes the desktop left menu only as wide as its widest label (icon + text + padding), between
// 128px and 320px; longer labels are cut off with "...". Measures the labels in the page's own font (again once web
// fonts finish loading) and returns a width such as "212px" for the app to hand to the stock shadcn SidebarProvider:
// style={{ '--sidebar-width': width }}. On a phone the stock slide-in menu keeps its own standard width.
// No shadcn components.
import { useEffect, useMemo, useState } from 'react';

const MIN_PX = 128; // 8rem
const MAX_PX = 320; // 20rem
const EXTRA_PX = 16 + 8 + 16 + 16 + 8; // icon + gap + button padding + group padding + room for the scrollbar

function textWidth(text: string, font: string): number {
  const ctx = document.createElement('canvas').getContext('2d');
  if (!ctx) return text.length * 8;
  ctx.font = font;
  return ctx.measureText(text).width;
}

export function useSidebarWidth(labels: string[]): string {
  const [fontsReady, setFontsReady] = useState(false);
  useEffect(() => {
    document.fonts.ready.then(() => setFontsReady(true));
  }, []);

  const key = labels.join('\n');
  const width = useMemo(() => {
    void fontsReady; // measure again once the real font has loaded
    const font = `500 14px ${getComputedStyle(document.body).fontFamily}`;
    const widest = Math.max(0, ...key.split('\n').map((l) => textWidth(l, font)));
    return Math.round(Math.min(MAX_PX, Math.max(MIN_PX, widest + EXTRA_PX)));
  }, [key, fontsReady]);

  return `${width}px`;
}
