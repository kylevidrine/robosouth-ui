// Shared view of one block when it is not being edited: text, links, a button, an embedded page (fixed height, full
// width) or a table (the shared LocalDataTable with search and pager). Tabs are drawn by BlockList (it needs the
// nested lists). Same on phone and desktop. Stock shadcn Button, plus the kit's LocalDataTable (input, table,
// badge, select, pagination).
import { Button } from '@/components/ui/button';
import { LocalDataTable } from '../kit/LocalDataTable';
import { dash } from '../kit/cells';
import { safeUrl, type Block } from './pageBlocks';

export function BlockView({ block }: { block: Exclude<Block, { type: 'tabs' }> }) {
  switch (block.type) {
    case 'text':
      return (
        <div className="flex flex-col gap-1">
          {block.title && <h2 className="text-lg font-semibold">{block.title}</h2>}
          {block.body && <p className="whitespace-pre-wrap text-sm text-muted-foreground">{block.body}</p>}
        </div>
      );
    case 'links':
      return (
        <div className="flex flex-col gap-1">
          {block.title && <h2 className="text-lg font-semibold">{block.title}</h2>}
          <ul className="flex flex-col gap-1 text-sm">
            {block.links.map((l, i) => {
              const href = safeUrl(l.url);
              return (
                <li key={i}>
                  {href ? (
                    <a href={href} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">
                      {l.label || l.url}
                    </a>
                  ) : (
                    <span className="text-muted-foreground">{l.label}</span>
                  )}
                </li>
              );
            })}
          </ul>
          {block.links.length === 0 && <p className="text-sm text-muted-foreground">No links yet.</p>}
        </div>
      );
    case 'button': {
      const href = safeUrl(block.url);
      return href ? (
        <Button nativeButton={false} render={<a href={href} target="_blank" rel="noopener noreferrer" />}>
          {block.label || 'Open'}
        </Button>
      ) : (
        <Button disabled>{block.label || 'Open'}</Button>
      );
    }
    case 'embed': {
      const src = safeUrl(block.url);
      return (
        <div className="flex flex-col gap-1">
          {block.title && <h2 className="text-lg font-semibold">{block.title}</h2>}
          {src ? (
            <iframe src={src} title={block.title || 'Embedded page'} style={{ height: block.height }} className="w-full rounded-lg border" />
          ) : (
            <p className="text-sm text-muted-foreground">Add a web address in this block's settings.</p>
          )}
        </div>
      );
    }
    case 'table': {
      const rows = block.rows.map((cells, i) => ({ id: String(i), cells }));
      return (
        <div className="flex flex-col gap-1">
          {block.title && <h2 className="text-lg font-semibold">{block.title}</h2>}
          <LocalDataTable
            columns={block.columns.map((name, ci) => ({ id: String(ci), header: name, cell: (r: (typeof rows)[number]) => dash(r.cells[ci]) }))}
            rows={rows}
            rowKey={(r) => r.id}
            searchText={(r) => r.cells.join(' ')}
            emptyMessage="No rows yet."
          />
        </div>
      );
    }
  }
}
