// Shared table for a list that is already in the browser (the frame's DataTable is for server lists): a search box
// above the table (outside it) that filters instantly, the table, and the shared TablePager underneath (25 per page,
// "Rows per page", numbered pages hidden on phones). A column can hide itself on phones with className
// 'hidden md:table-cell'. Rows can be clicked. Stock shadcn Input and Table, plus the shared TablePager.
import { useState, type ReactNode } from 'react';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { TablePager } from '../frame/TablePager';
import { useLocalPagination } from './useLocalPagination';

export interface LocalColumn<T> {
  id: string;
  header: string;
  cell: (row: T) => ReactNode;
  className?: string; // on body cells (e.g. 'hidden md:table-cell' to hide on phones)
  headClassName?: string; // on the header cell (use the same hiding class)
}

export interface LocalDataTableProps<T> {
  columns: LocalColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  onRowClick?: (row: T) => void;
  resetKey?: string; // when this changes the table goes back to page 1 (the search text is added automatically)
  emptyMessage?: string;
  searchPlaceholder?: string;
  searchText?: (row: T) => string; // what the search box looks at; default = every value of the row
  toolbar?: ReactNode; // extra buttons next to the search box (for example an Add button)
}

export function LocalDataTable<T>({
  columns,
  rows,
  rowKey,
  onRowClick,
  resetKey,
  emptyMessage = 'Nothing here yet.',
  searchPlaceholder = 'Search',
  searchText,
  toolbar,
}: LocalDataTableProps<T>) {
  const [search, setSearch] = useState('');
  const needle = search.trim().toLowerCase();
  const text = searchText ?? ((row: T) => Object.values(row as Record<string, unknown>).join(' '));
  const filtered = needle ? rows.filter((r) => text(r).toLowerCase().includes(needle)) : rows;
  const pager = useLocalPagination(filtered, `${resetKey ?? ''}|${needle}`);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute top-2 left-2.5 size-4 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="pl-8"
          />
        </div>
        {toolbar}
      </div>
      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              {columns.map((c) => (
                <TableHead key={c.id} className={c.headClassName ?? c.className}>
                  {c.header}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {pager.pageItems.map((row) => (
              <TableRow
                key={rowKey(row)}
                className={onRowClick ? 'cursor-pointer' : undefined}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
              >
                {columns.map((c) => (
                  <TableCell key={c.id} className={c.className}>
                    {c.cell(row)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
            {pager.total === 0 && (
              <TableRow>
                <TableCell colSpan={columns.length} className="py-10 text-center text-muted-foreground">
                  {needle ? 'Nothing matches your search.' : emptyMessage}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <TablePager
        page={pager.page}
        pageSize={pager.pageSize}
        total={pager.total}
        onPageChange={pager.setPage}
        onPageSizeChange={pager.setPageSize}
        pageSizeLabel="Rows per page"
        compactOnPhone
      />
    </div>
  );
}
