// "Embedded form" block for the website editor: an optional heading and intro text, then a form hosted somewhere else
// (for example an n8n form) shown inside the page in a frame. The form's own service collects and sends the answers;
// this block only shows it. Only https addresses are shown. Phone and desktop: one column, full width.
// Look: the website template's look like the other shared blocks (font-header, brand-gold, theme text colors); the
// frame sits in the same panel style as the Contact form block's form.
import type { ComponentConfig } from '@puckeditor/core';

export interface EmbeddedFormProps {
  heading: string;
  introText: string;
  formUrl: string;
  height: number;
}

// Only a full https address is shown; anything else is treated as not set.
export function httpsUrl(value: string): string | null {
  try {
    const url = new URL(value.trim());
    return url.protocol === 'https:' ? url.toString() : null;
  } catch {
    return null;
  }
}

export const embeddedFormBlock: ComponentConfig<EmbeddedFormProps> = {
  label: 'Embedded form V1',
  fields: {
    heading: { type: 'text', label: 'Heading (optional)' },
    introText: { type: 'textarea', label: 'Intro text (optional)' },
    formUrl: { type: 'text', label: 'Form web address (must start with https://)' },
    height: { type: 'number', label: 'Form height in pixels', min: 200 },
  },
  defaultProps: { heading: '', introText: '', formUrl: '', height: 600 },
  render: ({ heading, introText, formUrl, height, puck }) => {
    const src = httpsUrl(formUrl);
    return (
      <div className="space-y-8 px-4">
        {heading && <h2 className="text-5xl font-header text-brand-gold uppercase tracking-tighter italic">{heading}</h2>}
        {introText && <p className="text-xl text-theme-muted leading-relaxed font-light whitespace-pre-line">{introText}</p>}
        {src ? (
          <div className="bg-theme-text/5 p-2 md:p-4 rounded-3xl border border-theme-text/5 overflow-hidden">
            <iframe src={src} title={heading || 'Form'} loading="lazy" className="w-full rounded-2xl border-0" style={{ height }} />
          </div>
        ) : (
          puck.isEditing && (
            <div className="rounded-2xl border border-dashed border-theme-muted/50 p-8 text-center text-theme-muted">
              Embedded form V1: add the form's web address (starting with https://) in the panel on the right.
            </div>
          )
        )}
      </div>
    );
  },
};
