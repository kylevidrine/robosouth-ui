// "Custom form V1" block for the website editor (saved name: CustomForm): an optional heading and intro, then a form
// whose fields the owner lists in the editor. Sending POSTs JSON { fieldName: value } to the owner's https webhook
// address; any 2xx answer counts as sent. Dates are sent as YYYY-MM-DD, times as HH:MM (24 hour) and switches as true
// or false. A field can be hidden while a switch is on (then it is not required and not sent), and a date can follow
// another date until the visitor picks a different one. Presets the owner lists in the editor fill in any fields
// except dates, and everything stays editable afterwards. Nothing is sent from inside the editor. The webhook must
// allow requests from the site's address, and the address is part of the saved page, so anyone who can see the page can
// see it. Phone and desktop: one centered column, full width on phone. Stock shadcn Button, Card, Input, Label, Select,
// Switch, Textarea. Colors and heading font come from the site (site-colors / site-heading).
import { useId, useState, type FormEvent } from 'react';
import { FieldLabel, type ComponentConfig, type Field, type Fields } from '@puckeditor/core';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { httpsUrl } from './EmbeddedForm';

export interface CustomFormField {
  label: string;
  // The name this answer has in the JSON that is sent.
  name: string;
  type: 'text' | 'textarea' | 'date' | 'time' | 'dropdown' | 'switch';
  // Dropdown only: one choice per line.
  options: string;
  required: boolean;
  // Field name of a switch: while it is on, this field is hidden, not required and not sent.
  hideWhen?: string;
  // Dates only: field name of another date this one follows while it is empty or still the same.
  copyFrom?: string;
}

export interface CustomFormPreset {
  name: string;
  // Field name to value; switches are 'on' or 'off'. An empty value leaves that field alone.
  values: Record<string, string | undefined>;
}

export interface CustomFormProps {
  heading: string;
  introText: string;
  webhookUrl: string;
  fields: CustomFormField[];
  presets?: CustomFormPreset[];
  submitText: string;
  successMessage: string;
}

const SEND_FAILED = 'This could not be sent. Please try again.';

type Values = Record<string, string | boolean>;

const dropdownChoices = (f: CustomFormField) => (f.options ?? '').split('\n').map((o) => o.trim()).filter(Boolean);
const usable = (fields: CustomFormField[] | undefined) => (fields ?? []).filter((f) => f.name?.trim() && f.label?.trim());

function CustomFormView({ heading, introText, webhookUrl, fields, presets, submitText, successMessage, isEditing }: CustomFormProps & { isEditing: boolean }) {
  const id = useId();
  const [values, setValues] = useState<Values>({});
  const [preset, setPreset] = useState('');
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState('');
  const [failed, setFailed] = useState(false);
  const url = httpsUrl(webhookUrl);
  const all = usable(fields);
  const namedPresets = (presets ?? []).filter((p) => p.name?.trim());

  if (!url || !all.length) {
    return isEditing ? (
      <div className="rounded-2xl border border-dashed border-border p-8 text-center text-muted-foreground">
        Custom form V1: add the webhook address (starting with https://) and at least one field with a label and a field name in the panel on the right.
      </div>
    ) : <></>;
  }

  const switches = new Set(all.filter((f) => f.type === 'switch').map((f) => f.name.trim()));
  const hidden = (f: CustomFormField) => !!f.hideWhen && switches.has(f.hideWhen) && values[f.hideWhen] === true;
  const shown = all.filter((f) => !hidden(f));
  const text = (name: string) => String(values[name] ?? '');

  const set = (name: string, value: string | boolean) => setValues((v) => {
    const next: Values = { ...v, [name]: value };
    for (const f of all) {
      const target = f.name.trim();
      if (f.type === 'date' && f.copyFrom === name && (!v[target] || v[target] === v[name])) next[target] = value;
    }
    return next;
  });
  const finish = (line: string, isFailure: boolean) => { setFailed(isFailure); setMessage(line); };

  const choosePreset = (index: string) => {
    setPreset(index);
    setMessage('');
    const chosen = namedPresets[Number(index)]?.values ?? {};
    setValues((v) => {
      const next: Values = { ...v };
      for (const f of all) {
        const name = f.name.trim();
        const value = chosen[name];
        if (f.type === 'date' || !value) continue;
        next[name] = f.type === 'switch' ? value === 'on' : value;
      }
      return next;
    });
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // Inside the editor the form is only a preview: nothing is sent.
    if (isEditing) return;
    const unpicked = shown.find((f) => f.type === 'dropdown' && f.required && !values[f.name.trim()]);
    if (unpicked) return finish(`Please choose a value for ${unpicked.label}.`, true);
    setSending(true);
    setMessage('');
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(shown.map((f) => {
          const name = f.name.trim();
          return [name, f.type === 'switch' ? values[name] === true : text(name)];
        }))),
      });
      if (!res.ok) throw new Error();
      setValues({});
      setPreset('');
      finish(successMessage, false);
    } catch {
      finish(SEND_FAILED, true);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="site-colors mx-auto flex w-full max-w-xl flex-col gap-4 px-4">
      {heading && <h2 className="site-heading text-center text-3xl font-bold tracking-tight text-foreground md:text-4xl">{heading}</h2>}
      {introText && <p className="whitespace-pre-line text-center text-muted-foreground">{introText}</p>}
      <Card>
        <CardContent>
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {namedPresets.length > 0 && (
              <div className="flex min-w-0 flex-col gap-2">
                <Label htmlFor={`${id}-preset`}>Preset</Label>
                <Select value={preset} onValueChange={(v) => choosePreset(String(v ?? ''))}>
                  <SelectTrigger id={`${id}-preset`} className="w-full">
                    <SelectValue>{namedPresets[Number(preset || -1)]?.name ?? 'Choose one'}</SelectValue>
                  </SelectTrigger>
                  <SelectContent className="site-colors">
                    {namedPresets.map((p, i) => <SelectItem key={i} value={String(i)}>{p.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            )}
            {shown.map((f) => {
              const name = f.name.trim();
              const fieldId = `${id}-${name}`;
              const value = text(name);
              if (f.type === 'switch') {
                return (
                  <div key={name} className="flex items-center justify-between gap-4">
                    <Label htmlFor={fieldId}>{f.label}</Label>
                    <Switch id={fieldId} checked={values[name] === true} onCheckedChange={(on) => set(name, on === true)} />
                  </div>
                );
              }
              return (
                <div key={name} className="flex min-w-0 flex-col gap-2">
                  <Label htmlFor={fieldId}>{f.required ? `${f.label} *` : f.label}</Label>
                  {f.type === 'textarea' ? (
                    <Textarea id={fieldId} rows={4} required={f.required} value={value} onChange={(e) => set(name, e.target.value)} />
                  ) : f.type === 'dropdown' ? (
                    <Select value={value} onValueChange={(v) => set(name, String(v ?? ''))}>
                      <SelectTrigger id={fieldId} className="w-full">
                        <SelectValue>{value || 'Choose one'}</SelectValue>
                      </SelectTrigger>
                      <SelectContent className="site-colors">
                        {dropdownChoices(f).map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  ) : (
                    <Input id={fieldId} type={f.type} required={f.required} value={value} onChange={(e) => set(name, e.target.value)} />
                  )}
                </div>
              );
            })}
            <Button type="submit" size="lg" disabled={sending} className="w-full">{sending ? 'Sending…' : submitText || 'Send'}</Button>
            {message && <p role="status" className={failed ? 'text-center text-sm text-destructive' : 'text-center text-sm font-medium text-foreground'}>{message}</p>}
          </form>
        </CardContent>
      </Card>
    </div>
  );
}

// The preset's time box: the editor's own field types have no time picker, so this is a stock Input.
const timeSetting = (label: string): Field<string | undefined> => ({
  type: 'custom',
  label,
  render: ({ value, onChange }) => (
    <FieldLabel label={label}>
      <Input type="time" value={value ?? ''} onChange={(e) => onChange(e.target.value)} />
    </FieldLabel>
  ),
});

// One editor box per form field (dates left out), so adding a preset is just a name and the values.
function presetSetting(f: CustomFormField): Field {
  const label = f.label;
  const choices = (list: string[][]) => ({
    type: 'select' as const,
    label,
    options: [{ label: 'Leave as is', value: '' }, ...list.map(([name, value]) => ({ label: name, value }))],
  });
  if (f.type === 'switch') return choices([['On', 'on'], ['Off', 'off']]);
  if (f.type === 'dropdown') return choices(dropdownChoices(f).map((o) => [o, o]));
  if (f.type === 'time') return timeSetting(label) as Field;
  return { type: f.type === 'textarea' ? 'textarea' : 'text', label };
}

// The "Form fields" and "Presets" settings, built from the fields already listed.
function listSettings(fields: CustomFormField[] | undefined) {
  const list = usable(fields);
  const named = (type: CustomFormField['type'], none: string) => [
    { label: none, value: '' },
    ...list.filter((f) => f.type === type).map((f) => ({ label: f.label, value: f.name.trim() })),
  ];
  return {
    fields: {
      type: 'array' as const,
      label: 'Form fields',
      arrayFields: {
        label: { type: 'text' as const, label: 'Label shown on the form' },
        name: { type: 'text' as const, label: 'Field name sent to the webhook' },
        type: {
          type: 'select' as const,
          label: 'Type',
          options: [
            { label: 'Text', value: 'text' },
            { label: 'Long text', value: 'textarea' },
            { label: 'Date', value: 'date' },
            { label: 'Time', value: 'time' },
            { label: 'Dropdown', value: 'dropdown' },
            { label: 'On/off switch', value: 'switch' },
          ],
        },
        options: { type: 'textarea' as const, label: 'Dropdown choices, one per line (dropdown only)' },
        required: { type: 'radio' as const, label: 'Required', options: [{ label: 'Yes', value: true }, { label: 'No', value: false }] },
        hideWhen: { type: 'select' as const, label: 'Hide while this switch is on', options: named('switch', 'Always show') },
        copyFrom: { type: 'select' as const, label: 'Start with the same day as (date only)', options: named('date', 'Nothing') },
      },
      defaultItemProps: { label: '', name: '', type: 'text' as const, options: '', required: false, hideWhen: '', copyFrom: '' },
      getItemSummary: (item: CustomFormField) => item.label || 'Field',
    },
    presets: {
      type: 'array' as const,
      label: 'Presets',
      arrayFields: {
        name: { type: 'text' as const, label: 'Preset name' },
        values: {
          type: 'object' as const,
          label: 'Fills in',
          objectFields: Object.fromEntries(list.filter((f) => f.type !== 'date').map((f) => [f.name.trim(), presetSetting(f)])),
        },
      },
      defaultItemProps: { name: '', values: {} },
      getItemSummary: (item: CustomFormPreset) => item.name || 'Preset',
    },
  };
}

export const customFormBlock: ComponentConfig<CustomFormProps> = {
  label: 'Custom form V1',
  resolveFields: (data, { fields }) => ({ ...fields, ...listSettings(data.props.fields) }) as Fields<CustomFormProps>,
  fields: {
    heading: { type: 'text', label: 'Heading (optional)' },
    introText: { type: 'textarea', label: 'Intro text (optional)' },
    webhookUrl: { type: 'text', label: 'Webhook address (must start with https://)' },
    ...(listSettings([]) as unknown as Pick<Fields<CustomFormProps>, 'fields' | 'presets'>),
    submitText: { type: 'text', label: 'Button text' },
    successMessage: { type: 'textarea', label: 'Message after sending' },
  },
  defaultProps: {
    heading: '', introText: '', webhookUrl: '', fields: [], presets: [],
    submitText: 'Send',
    successMessage: 'Your information was sent.',
  },
  render: ({ puck, ...props }) => <CustomFormView {...props} isEditing={puck.isEditing} />,
};
