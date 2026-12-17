// The video tools' layout: a list on the left (actions, search, pager) and the chosen item on the right.
// Phone: the list fills the screen; choosing an item shows it with a Back button.
// Stock shadcn components: Badge, Button, Input, Select, Pagination (through TablePager).
import { useState, type ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TablePager } from '../frame/TablePager';

interface MasterDetailProps<T> {
  title: string;
  actions?: ReactNode;
  items: T[];
  getId: (item: T) => string;
  matches: (item: T, query: string) => boolean;
  renderItem: (item: T) => ReactNode;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  detail: ReactNode;
  searchPlaceholder?: string;
  emptyText: string;
  noSelectionText: string;
}

export function MasterDetail<T>({ title, actions, items, getId, matches, renderItem, selectedId, onSelect, detail, searchPlaceholder = 'Search…', emptyText, noSelectionText }: MasterDetailProps<T>) {
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const q = query.trim().toLowerCase();
  const found = q ? items.filter((item) => matches(item, q)) : items;
  const current = Math.min(page, Math.max(1, Math.ceil(found.length / pageSize)));
  const shown = found.slice((current - 1) * pageSize, current * pageSize);
  const open = Boolean(selectedId);
  return (
    <div className="flex min-h-0 flex-1 flex-col md:flex-row">
      <div className={`${open ? 'hidden md:flex' : 'flex'} min-h-0 w-full flex-col gap-3 overflow-y-auto border-border p-3 md:w-80 md:flex-none md:border-r`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-lg font-semibold">{title}</h1>
          {actions}
        </div>
        <Input value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} placeholder={searchPlaceholder} />
        {found.length === 0 ? (
          <p className="text-sm text-muted-foreground">{q ? 'Nothing matches that search.' : emptyText}</p>
        ) : (
          <div className="flex flex-col gap-1">
            {shown.map((item) => (
              <Button
                key={getId(item)}
                variant={getId(item) === selectedId ? 'secondary' : 'ghost'}
                className="h-auto w-full justify-start whitespace-normal py-2 text-left"
                onClick={() => onSelect(getId(item))}
              >
                {renderItem(item)}
              </Button>
            ))}
          </div>
        )}
        <div className="[&>div]:md:flex [&>div]:md:flex-col [&>div]:md:items-start">
          <TablePager page={current} pageSize={pageSize} total={found.length} onPageChange={setPage} onPageSizeChange={setPageSize} compactOnPhone />
        </div>
      </div>
      <div className={`${open ? 'flex' : 'hidden md:flex'} min-h-0 min-w-0 flex-1 flex-col gap-4 overflow-y-auto p-4`}>
        {open ? (
          <>
            <Button variant="ghost" size="sm" className="self-start md:hidden" onClick={() => onSelect(null)}><ArrowLeft /> {title}</Button>
            {detail}
          </>
        ) : (
          <p className="text-sm text-muted-foreground">{noSelectionText}</p>
        )}
      </div>
    </div>
  );
}
