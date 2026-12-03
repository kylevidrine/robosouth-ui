// Shared hook that slices a list already in the browser into pages (25 per page by default). Pass a resetKey (for
// example the search text) and the page jumps back to 1 when it changes. No shadcn components.
import { useState } from 'react';

export const PAGE_SIZES = [25, 50, 100, 500];

export function useLocalPagination<T>(items: T[], resetKey?: string) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(PAGE_SIZES[0]);
  const [lastKey, setLastKey] = useState(resetKey);
  if (lastKey !== resetKey) {
    setLastKey(resetKey);
    setPage(1);
  }
  const total = items.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const current = Math.min(page, pageCount); // clamps when rows are deleted or the size grows
  const pageItems = items.slice((current - 1) * pageSize, current * pageSize);
  return {
    pageItems,
    page: current,
    pageSize,
    total,
    setPage,
    setPageSize: (n: number) => {
      setPageSize(n);
      setPage(1);
    },
  };
}
