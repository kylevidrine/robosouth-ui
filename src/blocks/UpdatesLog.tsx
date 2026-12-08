// "Updates log" block: an optional title, then one card per update (date, optional status and product badges on the same row, title, short text), newest date first.
// The entries are saved in the page itself (the block's "entries" list). Dates are saved as YYYY-MM-DD; entries with
// the same date show the one added last first. A search box sits above the list and the shared TablePager below it
// (25 per page). Phone and desktop: one column of full-width cards, smaller padding and title on phones.
// Look: the website template's look like the other shared blocks (font-header, brand-gold, theme text and card colors).
// Stock shadcn Input, Badge (+ Badge, Select, Pagination through TablePager).
import { useState } from 'react';
import { FieldLabel, type ComponentConfig } from '@puckeditor/core';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { TablePager } from '../frame/TablePager';

export type UpdateEntry = { date: string; status?: '' | 'Being built' | 'Live'; product?: string; title: string; text: string };
export type UpdatesLogProps = { title: string; entries: UpdateEntry[] };

// Today in the person's own time zone, as YYYY-MM-DD.
function today() {
  const d = new Date();
  const two = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}

// Built from the parts so the day never shifts with the time zone.
function formatDate(value: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value || '');
  if (!m) return value || '';
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

function UpdatesLogSection({ title, entries }: UpdatesLogProps) {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  const sorted = (entries || [])
    .map((entry, index) => ({ ...entry, index }))
    .filter((e) => e.title || e.text)
    .sort((a, b) => (b.date || '').localeCompare(a.date || '') || b.index - a.index);
  const words = search.trim().toLowerCase();
  const found = words
    ? sorted.filter((e) => `${formatDate(e.date)} ${e.status || ''} ${e.product || ''} ${e.title || ''} ${e.text || ''}`.toLowerCase().includes(words))
    : sorted;
  const current = Math.min(page, Math.max(1, Math.ceil(found.length / pageSize)));
  const shown = found.slice((current - 1) * pageSize, current * pageSize);

  return (
    <div className="max-w-3xl mx-auto px-4">
      {title && <h2 className="mb-8 text-4xl md:text-5xl font-header text-brand-gold uppercase tracking-tighter italic break-words">{title}</h2>}
      {sorted.length === 0 ? (
        <div className="text-center py-12 px-6 border border-dashed border-theme-text/10 rounded-3xl">
          <p className="text-theme-muted">No updates yet. Please check back soon.</p>
        </div>
      ) : (
        <>
          <Input
            type="search"
            className="mb-4"
            aria-label="Search updates"
            placeholder="Search updates"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
          <div className="flex flex-col gap-4">
            {shown.length === 0 && <p className="py-8 text-center text-theme-muted">No updates match your search.</p>}
            {shown.map((entry) => (
              <article key={entry.index} className="bg-theme-card/50 border border-theme-text/5 rounded-3xl p-5 md:p-8 break-words">
                {(entry.date || entry.status || entry.product) && (
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    {entry.date && <p className="text-sm font-header text-brand-gold uppercase tracking-widest">{formatDate(entry.date)}</p>}
                    {entry.status && <Badge>{entry.status}</Badge>}
                    {entry.product && <Badge variant="secondary">{entry.product}</Badge>}
                  </div>
                )}
                {entry.title && <h3 className="text-xl md:text-2xl font-header text-theme-text uppercase tracking-tight">{entry.title}</h3>}
                {entry.text && <p className="mt-2 text-theme-muted leading-relaxed whitespace-pre-line">{entry.text}</p>}
              </article>
            ))}
          </div>
          <TablePager page={current} pageSize={pageSize} total={found.length} onPageChange={setPage} onPageSizeChange={setPageSize} />
        </>
      )}
    </div>
  );
}

export const updatesLogBlock: ComponentConfig<UpdatesLogProps> = {
  label: 'Updates log V1',
  fields: {
    title: { type: 'text', label: 'Title (optional)' },
    entries: {
      type: 'array',
      label: 'Updates (the newest date shows first)',
      arrayFields: {
        date: {
          type: 'custom',
          label: 'Date',
          render: ({ value, onChange, readOnly }) => (
            <FieldLabel label="Date">
              <Input type="date" value={value || ''} disabled={readOnly} onChange={(e) => onChange(e.target.value)} />
            </FieldLabel>
          ),
        },
        status: {
          type: 'select',
          label: 'Status',
          options: [
            { label: 'None', value: '' },
            { label: 'Being built', value: 'Being built' },
            { label: 'Live', value: 'Live' },
          ],
        },
        product: { type: 'text', label: 'Product' },
        title: { type: 'text', label: 'Title' },
        text: { type: 'textarea', label: 'Short text' },
      },
      defaultItemProps: () => ({ date: today(), status: '', product: '', title: '', text: '' }),
      getItemSummary: (entry) => [formatDate(entry.date), entry.title].filter(Boolean).join(' - ') || 'New update',
    },
  },
  defaultProps: { title: '', entries: [] },
  render: ({ title, entries }) => <UpdatesLogSection title={title} entries={entries} />,
};
