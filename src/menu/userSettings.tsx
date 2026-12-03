// Shared per-person settings store for the in-app editing pieces (menu layout, menu switches, user pages, page
// blocks). Nothing is kept in the browser: the app passes a settings adapter (load / save / delete) that talks to its
// own server, so every phone and computer the person signs in on shows the same. Loaded once when the provider
// mounts (give it key={user id} so a different sign-in loads again); every change is saved straight away.
// While loading it shows a Skeleton; if loading fails it shows the reason. Same on phone and desktop.
// Stock shadcn Skeleton.
//
// Reference server shape (Robo Marketing): GET /api/settings -> { settings: { key: value } },
// PUT /api/settings/:key with { value }, DELETE /api/settings/:key; errors answer { error }.
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Skeleton } from '@/components/ui/skeleton';

export type SettingsMap = Record<string, unknown>;

export interface SettingsAdapter {
  load: () => Promise<SettingsMap>; // every saved setting for the signed-in person
  save: (key: string, value: unknown) => Promise<void>; // throw with a readable message when the server refuses
  remove: (key: string) => Promise<void>;
}

export interface UserSettingsValue {
  settings: SettingsMap;
  save: (key: string, value: unknown) => Promise<void>;
  remove: (key: string) => Promise<void>;
}

// The setting names the menu and page pieces use. Apps can rename them through MenuConfig.keys; these defaults match
// what Robo Marketing already saves, so its people keep their menus.
export interface MenuSettingKeys {
  menuLayout: string;
  menuSwitches: string;
  customPages: string;
  menuStartExpanded: string;
  pageBlocksPrefix: string;
}

export const DEFAULT_MENU_KEYS: MenuSettingKeys = {
  menuLayout: 'app-menu-layout',
  menuSwitches: 'app-menu-switches',
  customPages: 'app-custom-pages',
  menuStartExpanded: 'app-menu-start-expanded',
  pageBlocksPrefix: 'app-page-blocks:',
};

export const blocksKey = (pageId: string, prefix: string = DEFAULT_MENU_KEYS.pageBlocksPrefix) => `${prefix}${pageId}`;

// Turns a failed save into the message shown after "Not saved:".
export const saveMessage = (e: unknown) => (e instanceof Error ? e.message : 'The server would not save it.');

const Ctx = createContext<UserSettingsValue | null>(null);

export function UserSettingsProvider({ adapter, children, loadErrorText = 'Your settings could not be loaded:' }: {
  adapter: SettingsAdapter;
  children: ReactNode;
  loadErrorText?: string;
}) {
  const [settings, setSettings] = useState<SettingsMap | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const adapterRef = useRef(adapter);
  adapterRef.current = adapter;
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    adapterRef.current.load().then(
      (s) => setSettings(s),
      (e: unknown) => setLoadError(e instanceof Error ? e.message : 'Please try again.'),
    );
  }, []);

  const save = useCallback(async (key: string, value: unknown) => {
    setSettings((s) => ({ ...s, [key]: value }));
    await adapterRef.current.save(key, value);
  }, []);

  const remove = useCallback(async (key: string) => {
    setSettings((s) => {
      const next = { ...s };
      delete next[key];
      return next;
    });
    await adapterRef.current.remove(key);
  }, []);

  if (loadError) return <p className="m-4 text-sm text-destructive">{loadErrorText} {loadError}</p>;
  if (settings === null) return <Skeleton className="m-4 h-12" />;
  return <Ctx.Provider value={{ settings, save, remove }}>{children}</Ctx.Provider>;
}

export function useUserSettings(): UserSettingsValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useUserSettings needs the UserSettingsProvider');
  return v;
}
