// Shared admin Users list, modeled on the AI Accountant's: search box, table with a plan Select, a Protected checkbox and
// a Delete button with a confirmation dialog, then the shared pager. Only a protected account, or the signed-in admin's
// own account, cannot be deleted (the button is disabled and the server refuses as well). An unprotected admin can be deleted.
// A special account (accounts.js) gets SpecialDeleteDialog instead, and DELETE also carries {confirmEmail}.
// The app supplies authFetch (adds the sign-in token) and its server routes under /api/admin/users:
// GET (list), DELETE {email}, PUT /plan {email, plan}, PUT /protected {email, protected}.
// Stock shadcn components of each app: Table, Input, Badge, Button, Checkbox, Select, AlertDialog, Spinner, sonner toast.
// The Delete and Remove protection buttons are stock Buttons, not AlertDialogAction, whose props differ between the Base UI and Radix styles.
import { useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { TablePager } from './TablePager';
import { SpecialDeleteDialog } from './SpecialDeleteDialog';
import { isSpecialAccount } from '../accounts';

export interface AdminUserRow {
  email: string;
  name: string;
  methods: string[];
  plan: string;
  signed_up: string;
  last_sign_in: string;
  protected: boolean;
  admin?: boolean;
  // Apps whose accounts are not keyed by email send their own id; it travels with every change and delete request.
  id?: string;
  // Anything else the app wants to show or toggle for a row (read by extraColumns, emailNote and flags).
  // locked: true keeps the Protected box and the Delete button switched off for this row (accounts nobody may change here).
  [extra: string]: unknown;
}

// Optional changes an app can make to the standard list. Every field is optional, so an app that passes nothing gets the standard list.
export interface AdminTableOptions {
  // Plans offered in the Plan list, by value. Default: none, beta, paid. An app that sells the three packages passes
  // none, beta, basic, pro, growth; its rows then carry the bought package, or paid when no package is on record.
  plans?: string[];
  // Wording for plan values, replacing or adding to the standard labels (also for a row value that is not in plans).
  planLabels?: Record<string, string>;
  // A Clear button per row that removes the person's free access record (DELETE /api/admin/access-records {email}),
  // disabled unless row.has_access_record is true. A row with deleted: true is a record whose account is gone: its plan
  // reads Deleted and it has only the Clear button.
  clearAccess?: boolean;
  // Heading of the Method column (default "Method"), for lists whose rows are not people, for example "Trade".
  methodHeader?: string;
  // Extra columns after Last sign-in.
  extraColumns?: { header: string; render: (row: AdminUserRow) => ReactNode; className?: string }[];
  // A small line under the email.
  emailNote?: (row: AdminUserRow) => ReactNode;
  // Replaces the sentence in the delete confirmation.
  deleteText?: (row: AdminUserRow) => string;
  // On/off switches per account (for example Admin or Coach), saved with PUT /api/admin/users/flag {email, id, key, value}. The row carries the current value under row[key].
  flags?: { key: string; label: string }[];
  // Text used instead of "Users" / "Everyone who has signed up." (for example for businesses instead of people).
  title?: string;
  description?: string;
  searchPlaceholder?: string;
  // Where the app's server answers for this list (GET list, DELETE, PUT /plan, /protected, /flag). Default /api/admin/users.
  // A second list on the same page (see AdminConsole extraTables) uses its own address.
  apiPath?: string;
  // Leaves out the Plan column, for lists that have no plan (for example the logins behind the companies).
  hidePlan?: boolean;
}

interface AdminUsersTableProps {
  authFetch: (input: string, init?: RequestInit) => Promise<Response>;
  currentEmail: string;
  options?: AdminTableOptions;
}

const PLAN_LABEL: Record<string, string> = { none: 'No access', beta: 'Trial', paid: 'Paid', basic: 'Basic', pro: 'Pro', growth: 'Growth' };
const DEFAULT_PLANS = ['none', 'beta', 'paid'];
const when = (d: string) => (d ? new Date(d).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' }) : '-');

export function AdminUsersTable({ authFetch, currentEmail, options = {} }: AdminUsersTableProps) {
  const planKeys = options.plans ?? DEFAULT_PLANS;
  const planLabel: Record<string, string> = { ...PLAN_LABEL, ...options.planLabels };
  const extraColumns = options.extraColumns ?? [];
  const flags = options.flags ?? [];
  const api = options.apiPath ?? '/api/admin/users';
  const showPlan = !options.hidePlan;
  const sameRow = (a: AdminUserRow, b: AdminUserRow) => (b.id ? a.id === b.id : a.email === b.email);
  const colCount = (showPlan ? 8 : 7) + extraColumns.length + flags.length + (options.clearAccess ? 1 : 0);
  const [rows, setRows] = useState<AdminUserRow[] | null>(null);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [toDelete, setToDelete] = useState<AdminUserRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  // When the server answers 409 with confirmEmail, that address has to be typed before the delete goes through
  // (a company with a reviewer or owner login in it). Each typed address is kept and sent again with the next try.
  const [typedEmails, setTypedEmails] = useState<string[]>([]);
  const [askEmail, setAskEmail] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  const [planError, setPlanError] = useState('');
  const [toUnprotect, setToUnprotect] = useState<AdminUserRow | null>(null);

  useEffect(() => {
    authFetch(api)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`Could not load users (${r.status})`))))
      .then(setRows)
      .catch((err) => setError(err.message));
  }, [authFetch, reload, api]);

  const confirmDelete = async (confirmEmail?: string) => {
    if (!toDelete) return;
    setDeleting(true);
    setDeleteError('');
    const typed = confirmEmail ? [...typedEmails, confirmEmail] : typedEmails;
    try {
      const r = await authFetch(api, { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: toDelete.email, id: toDelete.id, confirmEmail, confirmEmails: typed }) });
      if (!r.ok) {
        const d = await r.json().catch(() => ({}));
        if (r.status === 409 && typeof d.confirmEmail === 'string') {
          setTypedEmails(typed);
          setAskEmail(d.confirmEmail);
          return;
        }
        setAskEmail(null);
        setDeleteError(d.error || 'Could not delete that account.');
        return;
      }
      setToDelete(null);
      setAskEmail(null);
      setTypedEmails([]);
      setReload((n) => n + 1);
    } catch {
      setDeleteError('Could not reach the server. Try again.');
    } finally {
      setDeleting(false);
    }
  };

  const changePlan = async (row: AdminUserRow, plan: string) => {
    const email = row.email;
    setPlanError('');
    try {
      const r = await authFetch(`${api}/plan`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, id: row.id, plan }) });
      if (!r.ok) {
        const d = await r.json().catch(() => ({}));
        setPlanError(d.error || 'Could not change that plan.');
        return;
      }
      setRows((prev) => (prev ? prev.map((u) => (sameRow(u, row) ? { ...u, plan } : u)) : prev));
    } catch {
      setPlanError('Could not reach the server. Try again.');
    }
  };

  const changeProtected = async (row: AdminUserRow, value: boolean) => {
    const email = row.email;
    setRows((prev) => (prev ? prev.map((u) => (sameRow(u, row) ? { ...u, protected: value } : u)) : prev));
    try {
      const r = await authFetch(`${api}/protected`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, id: row.id, protected: value }) });
      if (!r.ok) {
        const d = await r.json().catch(() => ({}));
        throw new Error(d.error || 'Could not change protection for that account.');
      }
      toast.success(value ? 'Account protected' : 'Account no longer protected');
    } catch (err) {
      setRows((prev) => (prev ? prev.map((u) => (sameRow(u, row) ? { ...u, protected: !value } : u)) : prev));
      toast.error(err instanceof Error && err.message !== 'Failed to fetch' ? err.message : 'Could not reach the server. Try again.');
    }
  };

  const [clearing, setClearing] = useState('');
  const clearAccess = async (row: AdminUserRow) => {
    setClearing(row.email);
    try {
      const r = await authFetch('/api/admin/access-records', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: row.email }) });
      if (!r.ok) {
        const d = await r.json().catch(() => ({}));
        throw new Error(d.error || 'Could not clear that record.');
      }
      setReload((n) => n + 1);
    } catch (err) {
      toast.error(err instanceof Error && err.message !== 'Failed to fetch' ? err.message : 'Could not reach the server. Try again.');
    } finally {
      setClearing('');
    }
  };

  const changeFlag = async (row: AdminUserRow, key: string, value: boolean) => {
    const set = (v: boolean) => setRows((prev) => (prev ? prev.map((u) => (sameRow(u, row) ? { ...u, [key]: v } : u)) : prev));
    set(value);
    try {
      const r = await authFetch(`${api}/flag`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: row.email, id: row.id, key, value }) });
      if (!r.ok) {
        const d = await r.json().catch(() => ({}));
        throw new Error(d.error || 'Could not save that change.');
      }
    } catch (err) {
      set(!value);
      toast.error(err instanceof Error && err.message !== 'Failed to fetch' ? err.message : 'Could not reach the server. Try again.');
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!rows) return [];
    return rows.filter((r) => !q || [r.name, r.email].some((v) => (v || '').toLowerCase().includes(q)));
  }, [rows, search]);

  if (error) return <p className="p-4 text-destructive">{error}</p>;
  if (!rows) return <div className="flex h-64 items-center justify-center"><Spinner className="size-8" /></div>;

  const visible = filtered.slice((page - 1) * pageSize, page * pageSize);
  const locked = (r: AdminUserRow) => r.protected || r.locked === true || r.email.toLowerCase() === currentEmail.toLowerCase();

  return (
    <div className="flex-1 overflow-y-auto p-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">{options.title ?? 'Users'} <Badge variant="secondary">{rows.length}</Badge></CardTitle>
          <CardDescription>{options.description ?? 'Everyone who has signed up.'}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <Input
            placeholder={options.searchPlaceholder ?? 'Search name or email'}
            aria-label="Search users"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          />
          {planError && <p className="text-sm text-destructive">{planError}</p>}
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead className="max-md:hidden">{options.methodHeader ?? 'Method'}</TableHead>
                {showPlan && <TableHead>Plan</TableHead>}
                <TableHead>Signed up</TableHead>
                <TableHead>Last sign-in</TableHead>
                {extraColumns.map((c) => <TableHead key={c.header} className={c.className}>{c.header}</TableHead>)}
                {flags.map((f) => <TableHead key={f.key}>{f.label}</TableHead>)}
                <TableHead>Protected</TableHead>
                {options.clearAccess && <TableHead><span className="sr-only">Clear</span></TableHead>}
                <TableHead className="w-12"><span className="sr-only">Delete</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visible.length === 0 ? (
                <TableRow><TableCell colSpan={colCount} className="py-8 text-center text-muted-foreground">No users found</TableCell></TableRow>
              ) : visible.map((r) => (
                <TableRow key={r.id ?? r.email}>
                  <TableCell className="whitespace-normal">{r.name || '-'}</TableCell>
                  <TableCell className="whitespace-normal break-all">{r.email}{options.emailNote?.(r)}</TableCell>
                  <TableCell className="max-md:hidden"><div className="flex gap-1">{r.methods.map((m) => <Badge key={m} variant="outline">{m}</Badge>)}</div></TableCell>
                  {showPlan && <TableCell>
                    {r.deleted ? 'Deleted' : (
                    <Select value={r.plan || planKeys[0]} onValueChange={(v) => void changePlan(r, v as string)}>
                      <SelectTrigger size="sm" className="w-28" aria-label={`Plan for ${r.name || r.email}`}><SelectValue>{planLabel[r.plan || planKeys[0]]}</SelectValue></SelectTrigger>
                      <SelectContent>
                        {planKeys.map((value) => <SelectItem key={value} value={value}>{planLabel[value]}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    )}
                  </TableCell>}
                  <TableCell>{when(r.signed_up)}</TableCell>
                  <TableCell>{when(r.last_sign_in)}</TableCell>
                  {extraColumns.map((c) => <TableCell key={c.header} className={c.className}>{c.render(r)}</TableCell>)}
                  {flags.map((f) => (
                    <TableCell key={f.key}>
                      {!r.deleted && <Checkbox checked={r[f.key] === true} onCheckedChange={(v) => void changeFlag(r, f.key, v === true)} aria-label={`${f.label} for ${r.name || r.email}`} />}
                    </TableCell>
                  ))}
                  <TableCell>
                    {!r.deleted && <Checkbox checked={r.protected} disabled={r.locked === true} onCheckedChange={(v) => { if (v === true) void changeProtected(r, true); else setToUnprotect(r); }} aria-label={`Protect ${r.name || r.email} from being deleted`} />}
                  </TableCell>
                  {options.clearAccess && (
                    <TableCell>
                      <Button variant="outline" size="sm" disabled={r.has_access_record !== true || clearing === r.email} onClick={() => void clearAccess(r)}>Clear</Button>
                    </TableCell>
                  )}
                  <TableCell>
                    {!r.deleted && <Button
                      variant="destructive"
                      size="icon"
                      aria-label={r.protected ? `${r.name || r.email} is protected and cannot be deleted` : `Delete ${r.name || r.email}`}
                      title={r.protected ? 'Protected. Uncheck Protected to delete.' : undefined}
                      disabled={locked(r)}
                      onClick={() => { if (locked(r)) return; setDeleteError(''); setTypedEmails([]); setAskEmail(null); setToDelete(r); }}
                    >
                      <Trash2 />
                    </Button>}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <TablePager page={page} pageSize={pageSize} total={filtered.length} onPageChange={setPage} onPageSizeChange={setPageSize} />
        </CardContent>
      </Card>
      <AlertDialog open={!!toUnprotect} onOpenChange={(o) => { if (!o) setToUnprotect(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove protection?</AlertDialogTitle>
            <AlertDialogDescription>
              {toUnprotect?.name || toUnprotect?.email} can be deleted again after you remove protection.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <Button type="button" variant="destructive" onClick={() => { if (toUnprotect) void changeProtected(toUnprotect, false); setToUnprotect(null); }}>Remove protection</Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={!!toDelete && !askEmail && !isSpecialAccount(toDelete.email)} onOpenChange={(o) => { if (!o) setToDelete(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {toDelete?.name || toDelete?.email}?</AlertDialogTitle>
            <AlertDialogDescription>
              {toDelete && options.deleteText ? options.deleteText(toDelete) : 'This permanently deletes the account and everything saved with it. It cannot be undone.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {deleteError && <p className="text-sm text-destructive">{deleteError}</p>}
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <Button type="button" variant="destructive" disabled={deleting} onClick={() => void confirmDelete()}>{deleting ? 'Deleting…' : 'Delete'}</Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <SpecialDeleteDialog
        email={askEmail ?? (toDelete && isSpecialAccount(toDelete.email) ? toDelete.email : null)}
        busy={deleting}
        error={deleteError}
        onCancel={() => { setToDelete(null); setAskEmail(null); setTypedEmails([]); }}
        onConfirm={(typed) => void confirmDelete(typed)}
      />
    </div>
  );
}
