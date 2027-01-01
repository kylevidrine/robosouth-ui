// "Shipping label" block for the website editor, one form in two steps: the site's owner or editor types who the package
// goes to and taps "Get prices" (nothing is bought), then picks a price (cheapest first and already picked) and taps to
// buy that label and send it to the printer. The label PDF can be opened. A visitor who is not signed in sees only
// the site's sign-in page. Never sends on its own: the site passes a ShippingAdapter, and its own server checks the
// sign-in again before anything is bought (../shipping.js). Stock shadcn Card, Input, Label, Button in site colors.
import { useCallback, useEffect, useRef, useState, type ComponentProps, type ComponentType, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import type { ComponentConfig } from '@puckeditor/core';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CustomerPicker } from './CustomerPicker';
import type { Customer, CustomerBook } from './customerBook';

export interface ShippingInput {
  name: string;
  street1: string;
  street2: string;
  city: string;
  state: string;
  zip: string;
  email: string;
  mailer: string;
  weight_oz: string;
  second_package: boolean;
  print_again: boolean;
  // The price the person picked from the list this form got back; empty when asking for prices.
  rate_id: string;
  shipment_id: string;
}

export interface ShippingRate {
  rate_id: string;
  carrier: string;
  service: string;
  price: string;
  days: number | null;
}

export interface ShippingResult {
  ok: boolean;
  message: string;
  // The answer to "Get prices": what can be bought. Nothing has been bought.
  quote?: boolean;
  shipment_id?: string;
  rates?: ShippingRate[];
  // A label for this person already existed, so nothing new was bought.
  reused?: boolean;
  // A practice label that must not be mailed.
  test?: boolean;
  // What happened at the printer.
  print?: 'sent' | 'already' | 'failed';
  tracking_number?: string;
  // The label as a PDF (base64), or the label's web address when there is no PDF.
  pdf?: string;
  file_name?: string;
  label_url?: string;
}

export interface ShippingAdapter {
  access: () => Promise<'ok' | 'signed-out' | 'not-allowed'>;
  SignIn: ComponentType<{ onSignedIn: () => void }>;
  signOut: () => void;
  make: (input: ShippingInput) => Promise<ShippingResult>;
  // The mailers the site uses; the first one starts selected.
  mailers: string[];
  // Where the label prints, shown after it is sent.
  printingText: string;
  // Saved customers to pick from and to manage (CustomerList.tsx). Left out, the form is typed by hand only.
  customers?: CustomerBook;
}

export interface ShippingLabelProps {
  title: string;
  buttonText: string;
}

const empty = (mailer: string): ShippingInput => ({
  name: '', street1: '', street2: '', city: '', state: '', zip: '', email: '', mailer, weight_oz: '', second_package: false, print_again: false, rate_id: '', shipment_id: '',
});

const big = 'h-12 text-base md:text-base';

// What was typed is kept in this browser tab (through a reload or leaving the page) until the label is made.
const KEPT = 'shipping-label-form';
function kept(mailers: string[]): ShippingInput {
  const blank = empty(mailers[0]);
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEPT) || '{}') as Partial<ShippingInput>;
    for (const key of ['name', 'street1', 'street2', 'city', 'state', 'zip', 'email', 'weight_oz'] as const) {
      const value = saved[key];
      if (typeof value === 'string') blank[key] = value;
    }
    if (saved.mailer && mailers.includes(saved.mailer)) blank.mailer = saved.mailer;
  } catch { /* storage blocked: the form just starts empty */ }
  return blank;
}

function Field({ id, label, ...input }: { id: string; label: string } & ComponentProps<typeof Input>) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} name={id} autoComplete="off" className={big} {...input} />
    </div>
  );
}

function pdfAddress(base64: string) {
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  return URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
}

export function ShippingLabelView({ title, buttonText, adapter, isEditing }: ShippingLabelProps & { adapter: ShippingAdapter; isEditing: boolean }) {
  const [access, setAccess] = useState<'loading' | 'ok' | 'signed-out' | 'not-allowed' | 'error'>(isEditing ? 'ok' : 'loading');
  const [form, setForm] = useState(() => (isEditing ? empty(adapter.mailers[0]) : kept(adapter.mailers)));
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ShippingResult | null>(null);
  const [pdf, setPdf] = useState<string | null>(null);
  const [quote, setQuote] = useState<ShippingResult | null>(null);
  const [picked, setPicked] = useState('');
  const busy = useRef(false);
  const prices = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isEditing) return;
    try {
      if (result) sessionStorage.removeItem(KEPT);
      else sessionStorage.setItem(KEPT, JSON.stringify(form));
    } catch { /* storage blocked: kept only while the page is open */ }
  }, [form, result, isEditing]);

  const check = useCallback(() => {
    if (isEditing) return;
    setAccess('loading');
    adapter.access().then(setAccess).catch(() => setAccess('error'));
  }, [adapter, isEditing]);
  useEffect(() => { check(); }, [check]);
  useEffect(() => () => { if (pdf) URL.revokeObjectURL(pdf); }, [pdf]);
  useEffect(() => { if (result) top.current?.scrollIntoView({ block: 'center' }); }, [result]);
  useEffect(() => { if (quote) prices.current?.scrollIntoView({ block: 'start' }); }, [quote]);

  const send = async (input: ShippingInput) => {
    // Inside the editor the form is only a preview: nothing is bought or printed.
    if (isEditing || busy.current) return;
    busy.current = true;
    setSending(true);
    setError(null);
    setForm(input);
    try {
      const answer = await adapter.make(input);
      // A refused or out of date price is cleared so the next tap asks again.
      if (!answer.ok) { setResult(null); setQuote(null); setError(answer.message); return; }
      if (answer.quote) { setResult(null); setQuote(answer); setPicked(answer.rates?.[0]?.rate_id ?? ''); return; }
      setQuote(null);
      setPdf(answer.pdf ? pdfAddress(answer.pdf) : null);
      setResult(answer);
    } catch (err) {
      const status = (err as { status?: number }).status;
      if (status === 401) setAccess('signed-out');
      else if (status === 403) setAccess('not-allowed');
      else { setResult(null); setError(err instanceof Error ? err.message : String(err)); }
    } finally {
      busy.current = false;
      setSending(false);
    }
  };

  // What was typed, asking for prices: nothing is bought.
  const ask = (input: ShippingInput) => ({ ...input, print_again: false, rate_id: '', shipment_id: '' });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    send(ask({ ...form, second_package: false }));
  };
  // A changed entry makes the listed prices wrong, so they are cleared.
  const change = (key: keyof ShippingInput, value: string) => {
    setForm((f) => ({ ...f, [key]: value, second_package: false }));
    setQuote(null);
  };
  const set = (key: keyof ShippingInput) => (e: { target: { value: string } }) => change(key, e.target.value);
  // A picked customer fills the address and email; the mailer and weight stay as they are.
  const pick = ({ name, street1, street2, city, state, zip, email }: Customer) => {
    setForm((f) => ({ ...f, name, street1, street2, city, state, zip, email, second_package: false }));
    setQuote(null);
    setError(null);
  };
  const chosen = quote?.rates?.find((r) => r.rate_id === picked);

  if (access === 'signed-out') {
    // Signed out, the whole screen is the site's sign-in page, the same as at /edit. It is drawn on the page body because
    // the site's page box would otherwise trap it inside its own frame.
    return createPortal(<div className="fixed inset-0 z-[100]"><adapter.SignIn onSignedIn={check} /></div>, document.body);
  }

  const heading = !result ? title : result.print === 'sent' ? 'Printing' : result.print === 'already' ? 'Already printed' : result.print ? 'Label ready' : 'Already made';

  return (
    <div ref={top} className="site-colors mx-auto w-full max-w-lg">
      <Card>
        <CardHeader>
          <CardTitle className="site-heading text-2xl uppercase">{heading}</CardTitle>
        </CardHeader>
        <CardContent>
          {access === 'loading' && <p className="text-muted-foreground">Loading…</p>}
          {access === 'error' && (
            <div className="space-y-4">
              <p className="text-destructive">Could not check your sign-in.</p>
              <Button type="button" className="h-12 w-full text-base" onClick={check}>Try again</Button>
            </div>
          )}
          {access === 'not-allowed' && (
            <div className="space-y-4">
              <p>This account cannot make labels.</p>
              <Button type="button" variant="outline" className="h-12 w-full text-base" onClick={() => { adapter.signOut(); check(); }}>Sign out</Button>
            </div>
          )}

          {access === 'ok' && result && (
            <div className="space-y-4 text-base" aria-live="polite">
              {result.test && <p className="font-bold text-destructive">Practice label only. Do not mail it.</p>}
              <p>{result.message}</p>
              {result.print === 'sent' && <p className="font-bold">{adapter.printingText}</p>}
              {result.print === 'already' && <p>It was not printed again.</p>}
              {result.print === 'failed' && <p className="text-destructive">It could not be sent to the printer. Open the label PDF and print it at Actual size.</p>}
              {result.tracking_number && <p className="break-all text-sm text-muted-foreground">Tracking number: {result.tracking_number}</p>}
              <Button type="button" className="h-12 w-full text-base" onClick={() => { setResult(null); setQuote(null); setPdf(null); setError(null); setForm(empty(adapter.mailers[0])); }}>Make another label</Button>
              {pdf && <a href={pdf} download={result.file_name} className={buttonVariants({ variant: 'outline', className: 'h-12 w-full text-base' })}>Open label PDF</a>}
              {!pdf && result.label_url && <a href={result.label_url} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: 'outline', className: 'h-12 w-full text-base' })}>Open label</a>}
              {result.reused && (
                <Button type="button" variant="outline" className="h-12 w-full text-base" disabled={sending} onClick={() => send({ ...form, print_again: true, rate_id: '', shipment_id: '' })}>{result.print ? 'Print it again' : 'Print it'}</Button>
              )}
              {result.reused && !form.second_package && (
                <Button type="button" variant="outline" className="h-12 w-full text-base" disabled={sending} onClick={() => { setResult(null); setPdf(null); send(ask({ ...form, second_package: true })); }}>Second package to this person today</Button>
              )}
              {sending && <p className="text-center text-muted-foreground">Working…</p>}
            </div>
          )}

          {access === 'ok' && !result && (
            <form className="space-y-4" onSubmit={submit}>
              {adapter.customers && !isEditing && <CustomerPicker book={adapter.customers} onPick={pick} />}
              <Field id="ship-name" label="Name" required value={form.name} onChange={set('name')} />
              <Field id="ship-street1" label="Street address" required value={form.street1} onChange={set('street1')} />
              <Field id="ship-street2" label="Apartment or unit (optional)" value={form.street2} onChange={set('street2')} />
              <Field id="ship-city" label="City" required value={form.city} onChange={set('city')} />
              <div className="grid grid-cols-2 gap-4">
                <Field id="ship-state" label="State (2 letters)" required maxLength={2} autoCapitalize="characters" value={form.state} onChange={set('state')} />
                <Field id="ship-zip" label="ZIP code" required inputMode="numeric" maxLength={10} value={form.zip} onChange={set('zip')} />
              </div>
              <Field id="ship-email" label="Email (optional)" type="email" value={form.email} onChange={set('email')} />
              <div className="space-y-2">
                <Label>Mailer</Label>
                <div className="grid gap-2">
                  {adapter.mailers.map((mailer) => (
                    <Button key={mailer} type="button" variant={form.mailer === mailer ? 'default' : 'outline'} aria-pressed={form.mailer === mailer}
                      className="h-12 w-full text-base" onClick={() => change('mailer', mailer)}>
                      {mailer}
                    </Button>
                  ))}
                </div>
              </div>
              <Field id="ship-weight" label="Weight (ounces)" required type="number" inputMode="decimal" min="0.1" max="1120" step="any" value={form.weight_oz} onChange={set('weight_oz')} />
              {error && <p role="alert" className="text-destructive">{error}</p>}
              {!quote && <Button type="submit" className="h-14 w-full text-lg" disabled={sending}>{sending ? 'Working…' : buttonText}</Button>}
              {quote && (
                <div ref={prices} className="scroll-mt-28 space-y-3" aria-live="polite">
                  {quote.test && <p className="font-bold text-destructive">Practice prices.</p>}
                  <p>{quote.message}</p>
                  {chosen && (
                    <Button type="button" className="h-14 w-full text-lg" disabled={sending}
                      onClick={() => send({ ...form, print_again: false, rate_id: chosen.rate_id, shipment_id: quote.shipment_id ?? '' })}>
                      {sending ? 'Working…' : `Buy and print: $${chosen.price}`}
                    </Button>
                  )}
                  <div className="grid gap-2">
                    {quote.rates?.map((r) => (
                      <Button key={r.rate_id} type="button" variant={r.rate_id === picked ? 'default' : 'outline'} aria-pressed={r.rate_id === picked}
                        className="h-auto min-h-14 w-full justify-between gap-3 whitespace-normal px-4 py-2 text-left text-base" onClick={() => setPicked(r.rate_id)}>
                        <span>
                          {r.carrier} {r.service}
                          {r.days !== null && <span className="block text-sm">{r.days === 1 ? '1 day' : `${r.days} days`}</span>}
                        </span>
                        <span className="font-bold">${r.price}</span>
                      </Button>
                    ))}
                  </div>
                </div>
              )}
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export function createShippingLabelBlock(adapter: ShippingAdapter): ComponentConfig<ShippingLabelProps> {
  return {
    label: 'Shipping label V1',
    fields: {
      title: { type: 'text', label: 'Title' },
      buttonText: { type: 'text', label: 'Button words' },
    },
    defaultProps: { title: 'Make a shipping label', buttonText: 'Get prices' },
    render: ({ title, buttonText, puck }) => <ShippingLabelView title={title} buttonText={buttonText} adapter={adapter} isEditing={puck.isEditing} />,
  };
}
