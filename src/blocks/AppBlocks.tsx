// Blocks that show a site's own lists, calculators and request forms, plus the share button and route slider.
// Written once here and offered on every site; a site passes only its data (a "source"). Stock shadcn pieces from
// the site (button, card, dialog, dropdown-menu, input, label, select, slider, textarea).
import { useEffect, useState, type ComponentType, type FormEvent, type ReactNode } from 'react';
import type { ComponentConfig } from '@puckeditor/core';
import { Check, ChevronRight, Share2, Star } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Textarea } from '@/components/ui/textarea';
import { NotConnected } from './NotConnected';

// ---- Solutions list ----
export type SolutionRow = { label: string; path: string; flagship?: boolean };
export type SolutionsSource = {
  // A hook returning the rows to show, in order.
  useSolutions: () => SolutionRow[];
  // The site's outline button that links to one of its own pages.
  RowLink: ComponentType<{ to: string; className: string; children: ReactNode }>;
};

function SolutionList({ source: { useSolutions, RowLink } }: { source: SolutionsSource }) {
  const solutions = useSolutions();
  return (
    <div className="site-colors mx-auto flex w-full max-w-3xl flex-col gap-2">
      {solutions.map(({ label, path, flagship }) => (
        <RowLink key={path} to={path} className="h-auto w-full justify-between gap-4 px-5 py-4">
          <span className="flex min-w-0 items-center gap-2">
            <span className="truncate text-sm font-medium">{label}</span>
            {flagship && <Star className="size-3.5 shrink-0 fill-primary text-primary" />}
          </span>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
        </RowLink>
      ))}
    </div>
  );
}

// ---- Savings calculator ----
export type CalculatorInput = { key: string; label: string; min: number; max: number; step: number; start: number; show: (v: number) => ReactNode };
export type CalculatorDefinition = {
  // Shown in the "Which calculator" list.
  name: string;
  title: string;
  intro: string;
  inputs: CalculatorInput[];
  results: (values: Record<string, number>) => { boxes: [string, ReactNode, string][]; headline?: string; line?: string };
};
export type Calculators = Record<string, CalculatorDefinition>;

const first = (v: number | readonly number[]) => (Array.isArray(v) ? v[0] : (v as number));

function CalculatorSection({ calc }: { calc: CalculatorDefinition }) {
  const [values, setValues] = useState<Record<string, number>>({});
  const current = Object.fromEntries(calc.inputs.map((i) => [i.key, values[i.key] ?? i.start]));
  const { boxes, headline, line } = calc.results(current);
  return (
    <div className="site-colors mx-auto flex w-full max-w-3xl flex-col gap-6">
      <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">Your ROI Calculator</h2>
      <Card className="py-8">
        <CardContent className="flex flex-col gap-6 px-8">
          <div className="flex flex-col gap-2">
            <h3 className="site-heading font-(family-name:--font-heading) text-xl font-bold text-foreground">{calc.title}</h3>
            <p className="text-[13px] leading-normal text-muted-foreground">{calc.intro}</p>
          </div>
          {calc.inputs.map((i) => (
            <div key={i.key} className="flex flex-col gap-2.5">
              <Label className="text-xs font-semibold uppercase leading-snug tracking-wider text-muted-foreground">{i.label}</Label>
              <div className="flex items-center gap-3">
                <Slider aria-label={i.label} className="flex-1" min={i.min} max={i.max} step={i.step} value={[current[i.key]]}
                  onValueChange={(v) => setValues((all) => ({ ...all, [i.key]: first(v) }))} />
                <span className="font-(family-name:--font-heading) min-w-16 whitespace-nowrap text-right text-lg font-bold text-primary">{i.show(current[i.key])}</span>
              </div>
            </div>
          ))}
          <div className="grid grid-cols-1 gap-3 border-t border-border pt-7 min-[480px]:grid-cols-2">
            {boxes.map(([label, value, hint], n) => (
              <div key={label} className={`rounded-xl border px-4 py-4 ${n === 1 ? 'border-primary bg-primary/10' : 'border-border bg-muted'}`}>
                <p className={`mb-2 text-[11px] font-semibold uppercase tracking-widest ${n === 1 ? 'text-primary' : 'text-muted-foreground'}`}>{label}</p>
                <p className={`font-(family-name:--font-heading) text-2xl font-extrabold leading-none ${n === 1 ? 'text-primary' : 'text-foreground'}`}>{value}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">{hint}</p>
              </div>
            ))}
          </div>
          {headline && (
            <div className="rounded-xl border border-primary bg-primary/10 p-5 text-center">
              <p className="font-(family-name:--font-heading) text-4xl font-extrabold text-primary">{headline}</p>
              <p className="mt-1 text-[13px] text-muted-foreground">{line}</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ---- Route count slider ----
type RouteProps = { heading: string; question: string; max: number };

function RouteSelector({ heading, question, max }: RouteProps) {
  const [routes, setRoutes] = useState(1);
  const clamp = (v: string) => setRoutes(Math.max(1, Math.min(max, Number(v) || 1)));
  return (
    <div className="site-colors mx-auto mb-4! flex w-full max-w-3xl flex-col gap-6">
      {heading && <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">{heading}</h2>}
      <Card className="py-5">
        <CardContent className="flex flex-wrap items-center gap-6 px-7">
          <Label className="whitespace-nowrap text-[13px] font-semibold">{question}</Label>
          <Slider aria-label={question} className="min-w-40 flex-1" min={1} max={max} step={1} value={[routes]} onValueChange={(v) => setRoutes(first(v))} />
          <Input type="number" aria-label={question} className="w-16 text-center" min={1} max={max} value={routes} onChange={(e) => clamp(e.target.value)} />
          <span className="font-(family-name:--font-heading) whitespace-nowrap text-sm font-bold text-foreground">{routes} {routes === 1 ? 'route' : 'routes'}</span>
        </CardContent>
      </Card>
    </div>
  );
}

// ---- Sponsor request button ----
export type SponsorForm = { name: string; company: string; email: string; phone: string; message: string; website: string };
export type SponsorSource = {
  buttonText: string;
  title: string;
  intro: string;
  thanks: string;
  // Throws an Error with a readable message when sending fails.
  send: (form: SponsorForm) => Promise<void>;
};

const emptyForm: SponsorForm = { name: '', company: '', email: '', phone: '', message: '', website: '' };
const SPONSOR_FIELDS: [keyof SponsorForm, string, string, string, boolean][] = [
  ['name', 'Your name', 'text', 'name', true],
  ['company', 'Company', 'text', 'organization', true],
  ['email', 'Email', 'email', 'email', true],
  ['phone', 'Phone (optional)', 'tel', 'tel', false],
];

// `wide` stretches the button across its container (used inside a price card).
export function SponsorRequest({ label, source, wide }: { label: string; source: SponsorSource; wide?: boolean }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const set = (key: keyof SponsorForm, value: string) => setForm((f) => ({ ...f, [key]: value }));

  function change(next: boolean) {
    setOpen(next);
    if (!next) { setError(''); setSent(false); setForm(emptyForm); }
  }

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await source.send(form);
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="site-colors text-center">
      <Button type="button" size="lg" className={wide ? 'w-full' : undefined} onClick={() => setOpen(true)}>{label || source.buttonText}</Button>
      <Dialog open={open} onOpenChange={change}>
        <DialogContent>
          {sent ? (
            <>
              <DialogHeader>
                <DialogTitle>Thank you</DialogTitle>
                <DialogDescription>{source.thanks}</DialogDescription>
              </DialogHeader>
              <DialogFooter><Button type="button" onClick={() => change(false)}>Close</Button></DialogFooter>
            </>
          ) : (
            <form onSubmit={submit} className="space-y-4">
              <DialogHeader>
                <DialogTitle>{source.title}</DialogTitle>
                <DialogDescription>{source.intro}</DialogDescription>
              </DialogHeader>
              {error && <p className="text-sm text-destructive">{error}</p>}
              {SPONSOR_FIELDS.map(([key, text, type, auto, required]) => (
                <div key={key} className="space-y-1">
                  <Label htmlFor={`sponsor-${key}`}>{text}</Label>
                  <Input id={`sponsor-${key}`} type={type} autoComplete={auto} required={required} value={form[key]} onChange={(e) => set(key, e.target.value)} />
                </div>
              ))}
              <div className="space-y-1">
                <Label htmlFor="sponsor-message">Anything you would like us to know (optional)</Label>
                <Textarea id="sponsor-message" rows={3} value={form.message} onChange={(e) => set('message', e.target.value)} />
              </div>
              <div className="sr-only" aria-hidden="true">
                <label htmlFor="sponsor-website">Website</label>
                <input id="sponsor-website" tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => set('website', e.target.value)} />
              </div>
              <DialogFooter><Button type="submit" disabled={busy}>{busy ? 'Sending...' : 'Send'}</Button></DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ---- App release notes or beta list ----
export type AppDocumentKind = 'release-notes' | 'beta-testing';
export type AppDocsSource = {
  defaultApp: string;
  apps: () => Promise<{ key: string; label: string }[]>;
  load: (app: string, kind: AppDocumentKind) => Promise<string>;
  // Turns the document's text into page content.
  Markdown: ComponentType<{ children: string }>;
};

// Release notes or the beta testing list for the app picked in the box.
function AppDocument({ kind, source }: { kind: AppDocumentKind; source: AppDocsSource }) {
  const [apps, setApps] = useState<{ key: string; label: string }[]>([]);
  const [app, setApp] = useState(source.defaultApp);
  const [state, setState] = useState<{ loading?: boolean; content?: string; error?: string }>({ loading: true });

  useEffect(() => {
    source.apps().then(setApps).catch(() => {});
  }, [source]);

  useEffect(() => {
    setState({ loading: true });
    source.load(app, kind)
      .then((content) => setState({ content }))
      .catch((e: Error) => setState({ error: e.message }));
  }, [app, kind, source]);

  const text = 'text-sm leading-relaxed text-muted-foreground';
  return (
    <div className="site-colors flex w-full flex-col gap-6">
      <div className="w-full max-w-xs">
        <Select items={apps.map((a) => ({ value: a.key, label: a.label }))} value={app} onValueChange={(v) => setApp(String(v))}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>{apps.map((a) => <SelectItem key={a.key} value={a.key}>{a.label}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <Card className="rounded-2xl border-l-4 border-l-primary py-6 md:py-8">
        <CardContent className="px-6 md:px-8">
          <h2 className="mb-3 flex items-center gap-2 text-xl font-bold text-foreground">
            <span>{kind === 'release-notes' ? '📝' : '✅'}</span>
            {kind === 'release-notes' ? 'Release Notes' : 'Beta Testing'}
          </h2>
          {state.loading && <p className={text}>Loading...</p>}
          {state.error && <p className="text-sm text-destructive">{state.error}</p>}
          {state.content && (
            <source.Markdown>{state.content}</source.Markdown>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// ---- Share button V2: round button in the top corner; the phone's share sheet, or copy link / email on a computer ----
function ShareLink() {
  const [copied, setCopied] = useState(false);
  const share = async () => {
    try { await navigator.share({ title: document.title, url: window.location.href }); } catch { /* closed without sharing */ }
  };
  const copy = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  const title = copied ? 'Copied!' : 'Share this page';
  const icon = copied ? <Check className="size-4" /> : <Share2 className="size-4" />;
  if (navigator.maxTouchPoints > 0 && 'share' in navigator) {
    return (
      <div className="site-colors absolute right-4 top-4 z-20">
        <Button size="icon" className="rounded-full shadow-md" title={title} aria-label="Share this page" onClick={share}>{icon}</Button>
      </div>
    );
  }
  return (
    <div className="site-colors absolute right-4 top-4 z-20">
      <DropdownMenu>
        <DropdownMenuTrigger className={`${buttonVariants({ size: 'icon' })} rounded-full! shadow-md`} title={title} aria-label="Share this page">{icon}</DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={copy}>Copy link</DropdownMenuItem>
          <DropdownMenuItem onClick={() => { window.location.href = `mailto:?subject=${encodeURIComponent(document.title)}&body=${encodeURIComponent(window.location.href)}`; }}>Email</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

// ---- The blocks ----
export function createSolutionListBlock(source?: SolutionsSource): ComponentConfig<Record<string, never>> {
  return {
    label: 'Solutions list V1',
    fields: {},
    render: ({ puck }) => source
      ? <SolutionList source={source} />
      : <NotConnected editing={puck.isEditing} text="Solutions list V1: this site has no solutions list connected yet." />,
  };
}

export function createCalculatorBlock(calculators: Calculators = {}): ComponentConfig<{ kind: string }> {
  const keys = Object.keys(calculators);
  return {
    label: 'Savings calculator V1',
    fields: {
      kind: { type: 'select', label: 'Which calculator', options: keys.map((value) => ({ label: calculators[value].name, value })) },
    },
    defaultProps: { kind: keys[0] ?? '' },
    render: ({ kind, puck }) => calculators[kind]
      ? <CalculatorSection key={kind} calc={calculators[kind]} />
      : <NotConnected editing={puck.isEditing} text="Savings calculator V1: this site has no calculator set up yet." />,
  };
}

export function createSponsorRequestBlock(source?: SponsorSource): ComponentConfig<{ label: string }> {
  return {
    label: 'Sponsor request button V1',
    fields: { label: { type: 'text', label: 'Button text' } },
    defaultProps: { label: '' },
    render: ({ label, puck }) => source
      ? <SponsorRequest label={label} source={source} />
      : <NotConnected editing={puck.isEditing} text="Sponsor request button V1: this site has nowhere to send sponsor requests yet." />,
  };
}

export function createAppDocumentBlock(source?: AppDocsSource): ComponentConfig<{ kind: AppDocumentKind }> {
  return {
    label: 'App release notes or beta list V1',
    fields: {
      kind: { type: 'radio', label: 'Show', options: [{ label: 'Release notes', value: 'release-notes' }, { label: 'Beta testing', value: 'beta-testing' }] },
    },
    defaultProps: { kind: 'release-notes' },
    render: ({ kind, puck }) => source
      ? <AppDocument kind={kind} source={source} />
      : <NotConnected editing={puck.isEditing} text="App release notes or beta list V1: this site has no app documents connected yet." />,
  };
}

export const shareLinkBlock: ComponentConfig<Record<string, never>> = { label: 'Share button V2', fields: {}, render: () => <ShareLink /> };

export const routeSelectorBlock: ComponentConfig<RouteProps> = {
  label: 'Route count slider V1',
  fields: {
    heading: { type: 'text', label: 'Small heading (optional)' },
    question: { type: 'text', label: 'Question' },
    max: { type: 'number', label: 'Most routes', min: 1 },
  },
  defaultProps: { heading: '', question: '', max: 10 },
  render: (props) => <RouteSelector {...props} />,
};
