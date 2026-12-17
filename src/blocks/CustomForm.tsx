// "Custom form V1" block for the website editor (saved name: CustomForm): an optional heading and intro, then a form
// whose fields the owner lists in the editor. Sending POSTs JSON { fieldName: value } to the owner's https webhook
// address; any 2xx answer counts as sent. Dates are sent as YYYY-MM-DD and times as HH:MM (24 hour). Nothing is sent
// from inside the editor. The webhook must allow requests from the site's address, and the address is part of the
// saved page, so anyone who can see the page can see it. Phone and desktop: one centered column, full width on phone.
// Stock shadcn Button, Card, Input, Label, Select, Textarea. Colors and heading font come from the site
// (site-colors / site-heading).
import { useId, useState, type FormEvent } from 'react';
import type { ComponentConfig } from '@puckeditor/core';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { httpsUrl } from './EmbeddedForm';

export interface CustomFormField {
  label: string;
  // The name this answer has in the JSON that is sent.
  name: string;
  type: 'text' | 'textarea' | 'date' | 'time' | 'dropdown';
  // Dropdown only: one choice per line.
  options: string;
  required: boolean;
}

export interface CustomFormProps {
  heading: string;
  introText: string;
  webhookUrl: string;
  fields: CustomFormField[];
  submitText: string;
  successMessage: string;
}

const SEND_FAILED = 'This could not be sent. Please try again.';

function CustomFormView({ heading, introText, webhookUrl, fields, submitText, successMessage, isEditing }: CustomFormProps & { isEditing: boolean }) {
  const id = useId();
  const [values, setValues] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState('');
  const [failed, setFailed] = useState(false);
  const url = httpsUrl(webhookUrl);
  const shown = (fields ?? []).filter((f) => f.name.trim() && f.label.trim());

  if (!url || !shown.length) {
    return isEditing ? (
      <div className="rounded-2xl border border-dashed border-border p-8 text-center text-muted-foreground">
        Custom form V1: add the webhook address (starting with https://) and at least one field with a label and a field name in the panel on the right.
      </div>
    ) : <></>;
  }

  const set = (name: string, value: string) => setValues((v) => ({ ...v, [name]: value }));
  const finish = (text: string, isFailure: boolean) => { setFailed(isFailure); setMessage(text); };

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
        body: JSON.stringify(Object.fromEntries(shown.map((f) => [f.name.trim(), values[f.name.trim()] ?? '']))),
      });
      if (!res.ok) throw new Error();
      setValues({});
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
            {shown.map((f, i) => {
              const name = f.name.trim();
              const fieldId = `${id}-${i}`;
              const value = values[name] ?? '';
              const options = (f.options ?? '').split('\n').map((o) => o.trim()).filter(Boolean);
              return (
                <div key={fieldId} className="flex min-w-0 flex-col gap-2">
                  <Label htmlFor={fieldId}>{f.required ? `${f.label} *` : f.label}</Label>
                  {f.type === 'textarea' ? (
                    <Textarea id={fieldId} rows={4} required={f.required} value={value} onChange={(e) => set(name, e.target.value)} />
                  ) : f.type === 'dropdown' ? (
                    <Select value={value} onValueChange={(v) => set(name, String(v ?? ''))}>
                      <SelectTrigger id={fieldId} className="w-full">
                        <SelectValue>{value || 'Choose one'}</SelectValue>
                      </SelectTrigger>
                      <SelectContent className="site-colors">
                        {options.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}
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

export const customFormBlock: ComponentConfig<CustomFormProps> = {
  label: 'Custom form V1',
  fields: {
    heading: { type: 'text', label: 'Heading (optional)' },
    introText: { type: 'textarea', label: 'Intro text (optional)' },
    webhookUrl: { type: 'text', label: 'Webhook address (must start with https://)' },
    fields: {
      type: 'array',
      label: 'Form fields',
      arrayFields: {
        label: { type: 'text', label: 'Label shown on the form' },
        name: { type: 'text', label: 'Field name sent to the webhook' },
        type: {
          type: 'select',
          label: 'Type',
          options: [
            { label: 'Text', value: 'text' },
            { label: 'Long text', value: 'textarea' },
            { label: 'Date', value: 'date' },
            { label: 'Time', value: 'time' },
            { label: 'Dropdown', value: 'dropdown' },
          ],
        },
        options: { type: 'textarea', label: 'Dropdown choices, one per line (dropdown only)' },
        required: { type: 'radio', label: 'Required', options: [{ label: 'Yes', value: true }, { label: 'No', value: false }] },
      },
      defaultItemProps: { label: '', name: '', type: 'text', options: '', required: false },
      getItemSummary: (item) => item.label || 'Field',
    },
    submitText: { type: 'text', label: 'Button text' },
    successMessage: { type: 'textarea', label: 'Message after sending' },
  },
  defaultProps: {
    heading: '', introText: '', webhookUrl: '', fields: [],
    submitText: 'Send',
    successMessage: 'Your information was sent.',
  },
  render: ({ puck, ...props }) => <CustomFormView {...props} isEditing={puck.isEditing} />,
};
