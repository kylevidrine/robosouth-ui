// The Puck visual editor for one page (or the site's title bar and footer), in the app's own dark theme: Puck's design
// tokens are mapped to the shadcn theme variables on the wrapper, so the editor chrome (header, sidebars, fields, outline)
// follows the site's theme while the page preview keeps the site's own look. Header actions: publish status, All pages,
// View, and Puck's Publish button. Phone and desktop: Puck's own responsive layout. Stock shadcn Button.
// Needs @puckeditor/core in the app. Takes the site's blocks and publish function as props; never fetches on its own.
import { useState } from 'react';
import { Puck, type Config, type Data, type Permissions, type UiState } from '@puckeditor/core';
import '@puckeditor/core/puck.css';
import { Button } from '@/components/ui/button';

// Puck's colour tokens, each pointing at a shadcn theme variable (Tailwind arbitrary properties; no colours of our own).
const PUCK_THEME = [
  '[--puck-color-surface:var(--background)]',
  '[--puck-color-surface-subtle:var(--card)]',
  '[--puck-color-surface-muted:var(--muted)]',
  '[--puck-color-surface-inverse:var(--foreground)]',
  '[--puck-color-text:var(--foreground)]',
  '[--puck-color-text-secondary:var(--muted-foreground)]',
  '[--puck-color-text-muted:var(--muted-foreground)]',
  '[--puck-color-text-subtle:var(--muted-foreground)]',
  '[--puck-color-text-disabled:var(--muted-foreground)]',
  '[--puck-color-text-inverse:var(--background)]',
  '[--puck-color-border:var(--border)]',
  '[--puck-color-border-muted:var(--border)]',
  '[--puck-color-border-hover:var(--ring)]',
  '[--puck-color-border-inverse:var(--ring)]',
  '[--puck-color-bg-disabled:var(--muted)]',
  '[--puck-color-interactive:var(--primary)]',
  '[--puck-color-interactive-hover:var(--foreground)]',
  '[--puck-color-interactive-active:var(--foreground)]',
  '[--puck-color-interactive-subtle:var(--accent)]',
  '[--puck-color-interactive-soft:var(--accent)]',
  '[--puck-color-interactive-soft-hover:var(--secondary)]',
  '[--puck-color-interactive-neutral-hover:var(--accent)]',
  '[--puck-color-interactive-inverse-hover:var(--muted-foreground)]',
  '[--puck-color-interactive-inverse-active:var(--muted-foreground)]',
  '[--puck-color-focus-ring:var(--ring)]',
  '[--puck-color-selection-border:var(--ring)]',
  '[--puck-color-line-placeholder:var(--ring)]',
  '[--puck-button-primary-color-text:var(--primary-foreground)]',
  '[--puck-field-color-bg:var(--background)]',
  '[--puck-field-color-border:var(--input)]',
  '[--puck-canvas-preview-color-bg:var(--background)]',
  'text-foreground',
].join(' ');

interface PuckEditorProps<UserConfig extends Config> {
  config: UserConfig;
  data: Data;
  title: string;
  // The visitor address shown beside the title in Puck's header (for example "/#/p/about").
  path: string;
  viewLabel: string;
  // Saves to the site's server; throws with a readable message when it fails.
  onPublish: (data: Data) => Promise<void>;
  onBack: () => void;
  onView: () => void;
  permissions?: Partial<Permissions>;
  ui?: Partial<UiState>;
  // When set, replaces the block list on the left with this plain-language note (for editors that cannot add blocks).
  drawerNote?: string;
}

export function PuckEditor<UserConfig extends Config>({
  config, data, title, path, viewLabel, onPublish, onBack, onView, permissions, ui, drawerNote,
}: PuckEditorProps<UserConfig>) {
  const [status, setStatus] = useState<string | null>(null);

  const publish = async (next: Data) => {
    setStatus('Publishing…');
    try {
      await onPublish(next);
      setStatus('Published');
    } catch (e) {
      setStatus(e instanceof Error ? e.message : 'Could not publish. Try again.');
    }
  };

  return (
    <div className={PUCK_THEME}>
      <Puck
        config={config}
        data={data}
        onPublish={publish}
        permissions={permissions}
        ui={ui}
        headerTitle={title}
        headerPath={path}
        overrides={{
          ...(drawerNote ? { drawer: () => <p className="p-4 text-sm text-muted-foreground">{drawerNote}</p> } : {}),
          headerActions: ({ children }) => (
            <>
              {status && <span className="text-sm text-muted-foreground self-center">{status}</span>}
              <Button variant="outline" size="sm" onClick={onBack}>All pages</Button>
              <Button variant="outline" size="sm" onClick={onView}>{viewLabel}</Button>
              {children}
            </>
          ),
        }}
      />
    </div>
  );
}
