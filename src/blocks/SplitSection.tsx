// "Text and form V1" block for the website editor (saved name: SplitSection): a rounded box with two equal columns
// (stacked on phones), large headings and text with an optional button on one side, and a rounded panel holding a form
// or chat window on the other. The form side is any https web address shown in a frame (same rule as Embedded form).
// Every site gets it, empty. No shadcn components.
// Colors: a newly added block uses the site's saved site colors. A block saved before that choice existed has no value
// and keeps the original purple and gold. The choice is set when the block is added (resolveData), not in
// defaultProps, because the editor fills defaultProps into saved blocks that lack a value.
import type { ComponentConfig } from '@puckeditor/core';
import { httpsUrl } from './EmbeddedForm';

export interface SplitSectionProps {
  heading1: string;
  text1: string;
  heading2: string;
  text2: string;
  buttonLabel: string;
  buttonUrl: string;
  formUrl: string;
  formHeight: number;
  formSide: 'right' | 'left';
  colors?: 'site' | 'purple';
}

const LOOKS = {
  purple: {
    box: 'bg-[#4a148c] text-white',
    heading: 'text-[#ffd700]',
    button: 'bg-[#ffd700] text-[#4a148c]',
    panel: 'bg-[#ffd700]',
    hint: 'text-[#4a148c]',
  },
  site: {
    box: 'bg-night-surface text-ice-white',
    heading: 'text-brand-gold',
    button: 'bg-brand-gold text-night-black',
    panel: 'bg-brand-gold',
    hint: 'text-night-black',
  },
};

export const splitSectionBlock: ComponentConfig<SplitSectionProps> = {
  label: 'Text and form V1',
  fields: {
    heading1: { type: 'text', label: 'First heading' },
    text1: { type: 'textarea', label: 'First text' },
    heading2: { type: 'text', label: 'Second heading (optional)' },
    text2: { type: 'textarea', label: 'Second text (optional; a blank line starts a new paragraph)' },
    buttonLabel: { type: 'text', label: 'Button text (optional)' },
    buttonUrl: { type: 'text', label: 'Button link (web address or page address)' },
    formUrl: { type: 'text', label: 'Form web address (must start with https://)' },
    formHeight: { type: 'number', label: 'Form height in pixels', min: 200 },
    formSide: {
      type: 'radio',
      label: 'Form side',
      options: [
        { label: 'Right', value: 'right' },
        { label: 'Left', value: 'left' },
      ],
    },
    colors: {
      type: 'radio',
      label: 'Colors',
      options: [
        { label: 'Site colors', value: 'site' },
        { label: 'Purple and gold', value: 'purple' },
      ],
    },
  },
  defaultProps: {
    heading1: '', text1: '', heading2: '', text2: '', buttonLabel: '', buttonUrl: '', formUrl: '',
    formHeight: 650,
    formSide: 'right',
  },
  resolveData: (data, { trigger }) =>
    trigger === 'insert' && !data.props.colors ? { ...data, props: { ...data.props, colors: 'site' } } : data,
  render: ({ heading1, text1, heading2, text2, buttonLabel, buttonUrl, formUrl, formHeight, formSide, colors, puck }) => {
    const src = httpsUrl(formUrl);
    const left = formSide === 'left';
    const look = LOOKS[colors === 'site' ? 'site' : 'purple'];
    if (!heading1 && !text1 && !heading2 && !text2 && !src && !puck.isEditing) return <></>;
    return (
      <div className="px-4">
        <div className={'grid grid-cols-1 md:grid-cols-2 gap-[34px] overflow-hidden rounded-2xl p-[34px] ' + look.box}>
          <div className={'space-y-5 text-[17px] leading-relaxed ' + (left ? 'md:order-2' : '')}>
            {heading1 && <h2 className={'text-[28px] font-bold leading-tight ' + look.heading}>{heading1}</h2>}
            {text1 && <p className="whitespace-pre-line">{text1}</p>}
            {heading2 && <h2 className={'text-[28px] font-bold leading-tight ' + look.heading}>{heading2}</h2>}
            {text2 && <p className="whitespace-pre-line">{text2}</p>}
            {buttonLabel && buttonUrl && (
              <a href={buttonUrl} className={'inline-block rounded-md px-5 py-2 font-semibold ' + look.button}>
                {buttonLabel}
              </a>
            )}
          </div>
          <div className={'overflow-hidden rounded-2xl ' + look.panel + (left ? ' md:order-1' : '')}>
            {src ? (
              <div className="overflow-hidden rounded-2xl p-5">
                <iframe src={src} title={heading1 || 'Form'} className="mx-auto block w-full rounded-2xl border-0" style={{ height: formHeight }} />
              </div>
            ) : (
              puck.isEditing && (
                <div className={'p-8 text-center ' + look.hint}>Add the form's web address (starting with https://) in the panel on the right.</div>
              )
            )}
          </div>
        </div>
      </div>
    );
  },
};
