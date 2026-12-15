// Shared admin console, modeled on the AI Accountant's /admin page. The app mounts it at the address /admin and
// puts NO link to it in any menu. It has its own sign-in card (email and password, or Google), a "no admin access"
// card for other accounts, and for administrators a header with the avatar menu (Sign Out only) above the Users list.
// The app's server decides who is an administrator (GET /api/auth/me returns isAdmin) and protects every
// /api/admin/* route; nothing here is trusted by the server.
// children: optional extra cards an app wants above the Users list (the Accountant puts its scan limit there).
// Stock shadcn components of each app: Avatar, Button, Card, DropdownMenu, Input, Separator, Spinner, sonner.
import React, { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { LogOut } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Spinner } from '@/components/ui/spinner';
import { Toaster } from '@/components/ui/sonner';
import { GoogleSignInButton } from '../SignInButtons';
import { AuthPage, AuthError } from '../AuthPage';
import { AppLogo } from '../AppLogo';
import { AppLabel } from '../AppLabel';
import { AppTagline } from '../AppTagline';
import { OrDivider } from '../OrDivider';
import { EmailForm } from '../EmailForm';
import { AdminUsersTable } from './AdminUsersTable';
import type { AdminTableOptions } from './AdminUsersTable';

// Same look as the app's regular sign-in page. Every app passes the same values its own Login passes.
// Colors are only for apps whose page is not on the shadcn theme yet (AMH purple, Sports navy).
export interface AdminAuthLook {
  logoSrc?: string;
  logoAlt?: string;
  logoBordered?: boolean;
  background?: string;
  labelColor?: string;
  taglineColor?: string;
  dividerLineColor?: string;
  dividerTextColor?: string;
  errorColor?: string;
  onDarkPage?: boolean;
  buttonColor?: string;
  buttonTextColor?: string;
  outlineColor?: string;
  textColor?: string;
  // Signed-in console only. Optional; when left out they are worked out from background and textColor.
  cardColor?: string;
  mutedTextColor?: string;
  borderColor?: string;
}

interface AdminConsoleProps {
  auth?: AdminAuthLook;
  appName: string;
  // Where the app keeps the sign-in token (the same key its customer app uses).
  tokenKey: string;
  // The icon shown on the sign-in card.
  logo: ReactNode;
  // Where the "Back to home" and "Go to the app" buttons go. Defaults to the home page.
  homeHref?: string;
  // Where the app's sign-in routes live (/email-login, /url, /me, /logout). Default /api/auth. An app whose customer sign-in already uses
  // those addresses gives the admin routes their own base (for example /api/admin/auth).
  apiBase?: string;
  // Address of the app's server when it is not the same site as the page (for example https://api.example.com). Put in front of every /api address the console calls. Default: the page's own site.
  serverUrl?: string;
  // Optional changes to the Users list for apps whose accounts need more than the standard columns.
  table?: AdminTableOptions;
  // Extra cards above the Users list. Either the cards, or a function that receives authFetch (adds the sign-in token) for cards that call the app's server.
  children?: ReactNode | ((ctx: { authFetch: (input: string, init?: RequestInit) => Promise<Response> }) => ReactNode);
  // Where the extra cards go: 'above' the Users list (default, how every app works today) or 'below' it.
  childrenPosition?: 'above' | 'below';
  // Further lists shown under the main list (for example the people behind the companies). Each one has its own server address (apiPath) and its own options.
  extraTables?: AdminTableOptions[];
  // Replaces the stacked layout: receives the lists (main first, then extraTables) and the extra cards and returns the page body,
  // for example tabs (see @robosouth/ui/admin-tabs). Default: lists and cards stacked as always.
  renderBody?: (parts: { tables: ReactNode[]; children: ReactNode }) => ReactNode;
}

const initials = (name: string) => name.split(' ').filter(Boolean).map((w) => w[0]).slice(0, 2).join('').toUpperCase();

// When an app passes a page background (its sign-in look), the signed-in console uses the same look: the shadcn theme
// variables are set from the passed colors for the console only, so nothing else in the app changes.
// Apps that pass no background get the app's own theme exactly as before.
function consoleTheme(auth?: AdminAuthLook): React.CSSProperties | undefined {
  if (!auth?.background) return undefined;
  const fg = auth.textColor ?? 'inherit';
  const border = auth.borderColor ?? `color-mix(in srgb, ${fg} 25%, transparent)`;
  const card = auth.cardColor ?? `color-mix(in srgb, ${fg} 10%, ${auth.background})`;
  return {
    '--background': auth.background, '--foreground': fg,
    '--card': card, '--card-foreground': fg,
    '--muted': card, '--muted-foreground': auth.mutedTextColor ?? `color-mix(in srgb, ${fg} 70%, transparent)`,
    '--border': border, '--input': border,
    ...(auth.textColor ? { color: auth.textColor } : {}),
  } as React.CSSProperties;
}

type Me = { email: string; name: string; picture: string } | null;

export function AdminConsole({ appName, tokenKey, logo, auth, homeHref = '/', apiBase = '/api/auth', serverUrl = '', table, children, childrenPosition = 'above', extraTables, renderBody }: AdminConsoleProps) {
  const [ready, setReady] = useState(false);
  const [user, setUser] = useState<Me>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const authFetch = React.useCallback((input: string, init: RequestInit = {}) => {
    const token = localStorage.getItem(tokenKey);
    const headers: Record<string, string> = { ...(init.headers as Record<string, string>) };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    return fetch(`${serverUrl}${input}`, { ...init, headers });
  }, [tokenKey, serverUrl]);

  const loadMe = React.useCallback(async () => {
    try {
      const r = await authFetch(`${apiBase}/me`);
      const data = await r.json();
      setUser(data.user ?? null);
      setIsAdmin(!!data.isAdmin);
    } catch {
      setUser(null);
      setIsAdmin(false);
    }
  }, [authFetch, apiBase]);

  useEffect(() => {
    void loadMe().finally(() => setReady(true));
  }, [loadMe]);

  const signOut = () => {
    const token = localStorage.getItem(tokenKey);
    if (token) void fetch(`${serverUrl}${apiBase}/logout`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, keepalive: true }).catch(() => {});
    localStorage.removeItem(tokenKey);
    setUser(null);
    setIsAdmin(false);
    setPassword('');
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const response = await fetch(`${serverUrl}${apiBase}/email-login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await response.json();
      if (!response.ok) { setError(data.error || 'Something went wrong.'); return; }
      localStorage.setItem(tokenKey, data.token);
      await loadMe();
    } catch {
      setError('Could not reach the server. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const google = async () => {
    const popup = window.open('', 'google-oauth', 'width=500,height=650');
    if (!popup) { setError('Your browser blocked the sign-in window.'); return; }
    try {
      const response = await fetch(`${serverUrl}${apiBase}/url`);
      const data = await response.json();
      if (!response.ok) { popup.close(); setError(data.error || 'Something went wrong.'); return; }
      popup.location.href = data.url;
      // The page that sends the result back is served from the return address the server gave Google.
      const returnAddress = new URL(data.url).searchParams.get('redirect_uri');
      if (!returnAddress) { popup.close(); setError('Something went wrong.'); return; }
      const callbackOrigin = new URL(returnAddress).origin;
      const onMessage = async (event: MessageEvent) => {
        if (event.origin !== callbackOrigin) return;
        if (event.data?.type === 'oauth-error') {
          window.removeEventListener('message', onMessage);
          popup.close();
          setError(event.data.message || 'Something went wrong.');
          return;
        }
        if (event.data?.type !== 'oauth-token') return;
        window.removeEventListener('message', onMessage);
        popup.close();
        localStorage.setItem(tokenKey, event.data.token);
        await loadMe();
      };
      window.addEventListener('message', onMessage);
    } catch {
      popup.close();
      setError('Could not reach the server. Try again.');
    }
  };

  if (!ready) {
    return (
      <div className="grid min-h-dvh place-items-center bg-background" style={consoleTheme(auth)}>
        <Spinner className="size-10" />
      </div>
    );
  }

  if (!user) {
    return (
      <AuthPage background={auth?.background}>
        {auth?.logoSrc ? (
          <AppLogo src={auth.logoSrc} alt={auth.logoAlt ?? appName} bordered={auth.logoBordered} />
        ) : (
          <div className="size-56 rounded-3xl mb-6 border-2 border-border bg-card flex items-center justify-center [&_svg]:size-28 [&_svg]:text-primary">
            {logo}
          </div>
        )}
        <AppLabel color={auth?.labelColor}>{appName}</AppLabel>
        <AppTagline color={auth?.taglineColor}>Sign in to the {appName} admin console.</AppTagline>

        <EmailForm
          mode="signin"
          values={{ name: '', email, password }}
          onChange={(field, value) => { if (field === 'email') setEmail(value); else if (field === 'password') setPassword(value); }}
          onSubmit={submit}
          busy={busy}
          onDarkPage={auth?.onDarkPage}
          buttonColor={auth?.buttonColor}
          buttonTextColor={auth?.buttonTextColor}
        />

        <OrDivider lineColor={auth?.dividerLineColor} textColor={auth?.dividerTextColor} />

        <GoogleSignInButton onClick={() => void google()} disabled={busy} />
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="w-full h-12 text-base font-bold mb-3"
          style={auth?.outlineColor ? { borderColor: auth.outlineColor, borderWidth: 2, backgroundColor: 'transparent', color: auth.textColor } : undefined}
          onClick={() => { window.location.href = homeHref; }}
        >
          Back to home
        </Button>

        <AuthError message={error} color={auth?.errorColor} />
      </AuthPage>
    );
  }

  if (!isAdmin) {
    return (
      <div className="grid min-h-dvh place-items-center bg-background p-4" style={consoleTheme(auth)}>
        <div className="w-full max-w-sm">
          <Card>
            <CardHeader className="justify-items-center text-center">
              <CardTitle>Admin</CardTitle>
              <CardDescription>This account does not have admin access</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button className="w-full" onClick={() => { window.location.href = homeHref; }}>Go to the app</Button>
              <Button type="button" variant="outline" className="w-full" onClick={signOut}>Sign out</Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground" style={consoleTheme(auth)}>
      <header className="flex items-center justify-between gap-2 border-b px-4 py-3">
        <p className="truncate text-lg font-semibold">{appName} Admin</p>
        <DropdownMenu>
          <DropdownMenuTrigger className="rounded-full focus:outline-none" aria-label="Account menu">
            <Avatar className="cursor-pointer">
              {user.picture ? <AvatarImage src={user.picture} alt={user.name} referrerPolicy="no-referrer" /> : null}
              <AvatarFallback>{initials(user.name || user.email)}</AvatarFallback>
            </Avatar>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-56">
            <DropdownMenuGroup>
              <DropdownMenuLabel>
                <p className="font-medium">{user.name}</p>
                <p className="text-xs font-normal text-muted-foreground">{user.email}</p>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="cursor-pointer" onClick={signOut}>
              <LogOut /> Sign Out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>
      {(() => {
        const cards = typeof children === 'function' ? children({ authFetch }) : children;
        const tables = [
          <AdminUsersTable key="main" authFetch={authFetch} currentEmail={user.email} options={table} />,
          ...(extraTables ?? []).map((t) => <AdminUsersTable key={t.apiPath ?? t.title} authFetch={authFetch} currentEmail={user.email} options={t} />),
        ];
        if (renderBody) return renderBody({ tables, children: cards });
        return (
          <>
            {children && childrenPosition === 'above' && <div className="px-4 pt-4">{cards}</div>}
            {tables}
            {children && childrenPosition === 'below' && <div className="px-4 pb-4">{cards}</div>}
          </>
        );
      })()}
      <Toaster />
    </div>
  );
}
