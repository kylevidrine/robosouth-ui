// The website's site colors: one saved settings entry per site (the reserved page SITE_THEME_SLUG, same collection as the
// pages and the "Site header & footer" entry), edited in the visual editor and applied to the site as --theme-* CSS
// variables that every shared block reads. Contains: SiteTheme (applies the saved colors to the page it is drawn in,
// also inside the editor's preview frame), createSiteThemeConfig (the editor entry with a color picker per color),
// and the types. Phone and desktop: the picker rows stack in Puck's side panel. Stock shadcn Input.
// Fonts are picked from a list (stock shadcn Select; each site installs select) that also sets the font's stylesheet address.
// Never fetches on its own: the site passes `load`, which reads its saved colors from its own server.
import { useEffect, useLayoutEffect, useRef, type ComponentType, type ReactNode } from 'react';
import type { Config, CustomField } from '@puckeditor/core';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export const SITE_THEME_SLUG = '_site-theme';

export type SiteThemeValues = {
  primaryColor: string; secondaryColor: string; accentColor: string; backgroundColor: string; surfaceColor: string;
  textLight: string; textColor: string; mutedColor: string; cardColor: string; inkColor: string;
  shadowPrimary: string; shadowSecondary: string; gradientAccent: string;
  fontHeader: string; fontBody: string; fontHeaderUrl: string; fontBodyUrl: string;
};
type Key = keyof SiteThemeValues;

// Every saved setting, the CSS variable it sets, and how it is edited.
const FIELDS: { key: Key; cssVar: string; label: string; kind: 'color' | 'font' | 'hidden'; glow?: string }[] = [
  { key: 'primaryColor', cssVar: '--theme-primary', label: 'Main color (headings, buttons, highlights)', kind: 'color' },
  { key: 'secondaryColor', cssVar: '--theme-secondary', label: 'Second color', kind: 'color' },
  { key: 'accentColor', cssVar: '--theme-accent', label: 'Accent color', kind: 'color' },
  { key: 'backgroundColor', cssVar: '--theme-background', label: 'Page background', kind: 'color' },
  { key: 'surfaceColor', cssVar: '--theme-surface', label: 'Surface color', kind: 'color' },
  { key: 'textLight', cssVar: '--theme-text-light', label: 'Light text', kind: 'color' },
  { key: 'textColor', cssVar: '--theme-text', label: 'Heading and body text', kind: 'color' },
  { key: 'mutedColor', cssVar: '--theme-muted', label: 'Softer text', kind: 'color' },
  { key: 'cardColor', cssVar: '--theme-card', label: 'Card and box background', kind: 'color' },
  { key: 'inkColor', cssVar: '--theme-ink', label: 'Dark color (form fields, text on buttons)', kind: 'color' },
  { key: 'shadowPrimary', cssVar: '--theme-shadow-primary', label: 'Glow around main color', kind: 'color', glow: '0 0 15px -3px rgba(0, 0, 0, 0.4)' },
  { key: 'shadowSecondary', cssVar: '--theme-shadow-secondary', label: 'Glow around second color', kind: 'color', glow: '0 0 15px -3px rgba(0, 0, 0, 0.4)' },
  { key: 'gradientAccent', cssVar: '--theme-gradient-accent', label: 'Corner glow color', kind: 'color', glow: 'rgba(0,0,0,0.05)' },
  { key: 'fontHeader', cssVar: '--font-header', label: 'Heading font', kind: 'font' },
  { key: 'fontBody', cssVar: '--font-sans', label: 'Body font', kind: 'font' },
  { key: 'fontHeaderUrl', cssVar: '', label: 'Heading font stylesheet address', kind: 'hidden' },
  { key: 'fontBodyUrl', cssVar: '', label: 'Body font stylesheet address', kind: 'hidden' },
];

// Sets (or clears) the site colors on the document of the page that holds `anchor`: the live site, or the editor's preview frame.
function applySiteTheme(doc: Document, values: Partial<SiteThemeValues>) {
  const root = doc.documentElement;
  // Marks a page that has site colors, so the rules in site-theme.css apply there and nowhere else.
  root.setAttribute('data-site-theme', '');
  for (const f of FIELDS) {
    const v = values[f.key];
    if (f.cssVar) {
      if (typeof v === 'string' && v.trim()) root.style.setProperty(f.cssVar, v.trim());
      else root.style.removeProperty(f.cssVar);
    }
  }
  for (const key of ['fontHeaderUrl', 'fontBodyUrl'] as const) {
    const href = values[key];
    if (typeof href === 'string' && /^https:\/\//.test(href) && !Array.from(doc.querySelectorAll('link[rel=stylesheet]')).some((l) => (l as HTMLLinkElement).href === href)) {
      const link = doc.createElement('link');
      link.rel = 'stylesheet';
      link.href = href;
      doc.head.appendChild(link);
    }
  }
}

const CACHE_KEY = 'site-theme-colors';
function readCache(): Partial<SiteThemeValues> | null {
  try { return JSON.parse(localStorage.getItem(CACHE_KEY) || 'null'); } catch { return null; }
}
function writeCache(values: Partial<SiteThemeValues>) {
  try { localStorage.setItem(CACHE_KEY, JSON.stringify(values)); } catch { /* storage may be blocked; colors still apply */ }
}

interface SiteThemeProps {
  // Reads the site's saved colors from its own server; null when none are saved yet. Used on the live site and in page previews.
  load?: () => Promise<Partial<SiteThemeValues> | null>;
  // Colors to show right now (the editor's site colors entry); replaces `load`.
  values?: Partial<SiteThemeValues>;
}

// Draw once inside the site's frame. Applies the colors to the page it is drawn in. The last colors seen are kept in the
// browser so the next visit paints with the right colors before the saved ones arrive.
export function SiteTheme({ load, values }: SiteThemeProps) {
  const anchor = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    if (values || !anchor.current) return;
    const cached = readCache();
    if (cached) applySiteTheme(anchor.current.ownerDocument, cached);
  }, [values]);

  useEffect(() => {
    const doc = anchor.current?.ownerDocument;
    if (!doc) return;
    if (values) { applySiteTheme(doc, values); return; }
    if (!load) return;
    let live = true;
    load().then((saved) => {
      if (!live || !saved) return;
      applySiteTheme(doc, saved);
      writeCache(saved);
    }).catch(() => undefined);
    return () => { live = false; };
  }, [load, values]);

  return <span ref={anchor} hidden />;
}

// The three color numbers inside rgb(...) or rgba(...); the see-through amount after them is not part of the match.
const RGB = /(rgba?\(\s*)([\d.]+%?)(\s*[,\s]\s*)([\d.]+%?)(\s*[,\s]\s*)([\d.]+%?)/gi;

// The picker's color for a saved glow; black when there is none to read.
function glowHex(value: string) {
  const m = new RegExp(RGB.source, 'i').exec(value);
  if (!m) return '#000000';
  return '#' + [m[2], m[4], m[6]].map((c) => {
    const n = c.endsWith('%') ? parseFloat(c) * 2.55 : parseFloat(c);
    return Math.min(255, Math.round(n) || 0).toString(16).padStart(2, '0');
  }).join('');
}

// Puts the picked color into a saved glow, keeping its size and see-through amount. An empty or unreadable value
// gets the default shape in the picked color.
function recolorGlow(value: string, hex: string, fallback: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const base = new RegExp(RGB.source, 'i').test(value) ? value : fallback;
  return base.replace(RGB, (_m, open: string, _r, s1: string, _g, s2: string) => `${open}${r}${s1}${g}${s2}${b}`);
}

// One editor row: a color picker (stock input type=color) next to the saved text. `glow` marks a glow setting, whose
// saved text holds more than the color; it is the default shape used when there is nothing to recolor.
function colorField(label: string, glow?: string): CustomField<string> {
  return {
    type: 'custom',
    label,
    render: ({ value, onChange, id }) => {
      const hex = glow ? glowHex(value || '') : /^#[0-9a-fA-F]{6}$/.test(value || '') ? value : '#000000';
      return (
        <div className="flex flex-col gap-1.5">
          <label htmlFor={id} className="text-sm font-medium">{label}</label>
          <div className="flex items-center gap-2">
            <Input type="color" className="w-12 p-1 shrink-0" aria-label={`${label} picker`} value={hex} onChange={(e) => onChange(glow ? recolorGlow(value || '', e.target.value, glow) : e.target.value)} />
            <Input id={id} value={value || ''} placeholder={glow ? undefined : '#rrggbb'} onChange={(e) => onChange(e.target.value)} />
          </div>
        </div>
      );
    },
  };
}

// The fonts the owner can pick (Google Fonts), each with the weights it really has.
const FONT_WEIGHTS: Record<string, string> = {
  Oswald: '300;400;700', Inter: '300;400;500;600;700', Montserrat: '300;400;600;700', Poppins: '300;400;600;700',
  Raleway: '300;400;600;700', Lato: '300;400;700', Roboto: '300;400;500;700', 'Open Sans': '300;400;600;700',
  Nunito: '300;400;600;700', 'Playfair Display': '400;600;700', Merriweather: '300;400;700', Lora: '400;700',
  'Bebas Neue': '', Lobster: '', Pacifico: '',
};
function fontUrl(name: string) {
  if (!(name in FONT_WEIGHTS)) return undefined;
  const weights = FONT_WEIGHTS[name] ? `:wght@${FONT_WEIGHTS[name]}` : '';
  return `https://fonts.googleapis.com/css2?family=${name.replace(/ /g, '+')}${weights}&display=swap`;
}

// The fonts that were already saved, with their stylesheet address: they stay selectable and keep that exact address.
type OwnFonts = Map<string, string>;

function fontField(label: string, own: OwnFonts): CustomField<string> {
  return {
    type: 'custom',
    label,
    render: ({ value, onChange, id }) => {
      const names = Array.from(new Set([...Object.keys(FONT_WEIGHTS), ...own.keys(), ...(value ? [value] : [])]));
      return (
        <div className="flex flex-col gap-1.5">
          <label htmlFor={id} className="text-sm font-medium">{label}</label>
          <Select value={value || ''} onValueChange={(v) => { if (v) onChange(String(v)); }}>
            <SelectTrigger id={id} className="w-full" aria-label={label}><SelectValue placeholder="Choose a font" /></SelectTrigger>
            <SelectContent>
              {names.map((name) => <SelectItem key={name} value={name}>{name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      );
    },
  };
}

// Follows one font setting (heading or body). The saved address is left exactly as it is until a different font is
// picked; then the address saved with that font is used, or the list's address for it.
function fontUrlFollower(own: OwnFonts) {
  let current: string | undefined;
  return (name: string | undefined, saved: string | undefined) => {
    const picked = current !== undefined && !!name && name !== current;
    if (name) current = name;
    if (picked) return own.get(name!) ?? fontUrl(name!) ?? saved;
    if (name && saved !== undefined && !own.has(name)) own.set(name, saved);
    return saved;
  };
}

export type SiteThemeRootProps = SiteThemeValues;

export interface SiteThemeOptions {
  // The site's real page frame, drawn around the sample so the colors are seen in the site's own title bar and footer.
  Frame: ComponentType<{ theme: SiteThemeValues; children: ReactNode }>;
  // Picker labels that say what a color controls on this site's own frame (title bar, footer and so on).
  labels?: Partial<Record<keyof SiteThemeValues, string>>;
}

// The sample block shown in the preview: headings, text, a box and a button in the chosen colors.
function Sample() {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <h1 className="text-5xl font-header text-brand-gold uppercase tracking-tighter italic">Main heading</h1>
      <p className="text-xl text-theme-muted leading-relaxed font-light">Softer text looks like this. It is used for paragraphs and small notes.</p>
      <div className="bg-theme-card/50 border border-theme-text/5 rounded-3xl p-6 space-y-3">
        <h2 className="text-2xl font-header text-theme-text uppercase">A card</h2>
        <p className="text-theme-text/80">Heading and body text sit on the card background.</p>
        <span className="inline-block bg-brand-gold text-theme-ink font-header uppercase tracking-widest py-3 px-8 rounded-full">A button</span>
      </div>
    </div>
  );
}

export function createSiteThemeConfig({ Frame, labels }: SiteThemeOptions): Config<{ Sample: Record<string, never> }, SiteThemeRootProps> {
  const ownFonts: OwnFonts = new Map();
  const headingUrl = fontUrlFollower(ownFonts);
  const bodyUrl = fontUrlFollower(ownFonts);
  const fields = Object.fromEntries(FIELDS.filter((f) => f.kind !== 'hidden').map((f) => {
    const label = labels?.[f.key] ?? f.label;
    return [f.key, f.kind === 'font' ? fontField(label, ownFonts) : colorField(label, f.glow)];
  }));
  return {
    root: {
      label: 'Site colors',
      fields: fields as never,
      // Keeps each font's stylesheet address in step with the picked font.
      resolveData: ({ props }) => {
        const theme = props as unknown as Partial<SiteThemeValues>;
        const fontHeaderUrl = headingUrl(theme.fontHeader, theme.fontHeaderUrl);
        const fontBodyUrl = bodyUrl(theme.fontBody, theme.fontBodyUrl);
        return {
          props: {
            ...props,
            ...(fontHeaderUrl !== undefined && { fontHeaderUrl }),
            ...(fontBodyUrl !== undefined && { fontBodyUrl }),
          },
        };
      },
      render: ({ children, puck: _puck, ...rest }) => {
        const theme = rest as unknown as SiteThemeValues;
        return <Frame theme={theme}>{children}</Frame>;
      },
    },
    components: {
      Sample: { label: 'Preview', fields: {}, render: () => <Sample /> },
    },
  };
}
