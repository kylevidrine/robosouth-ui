// "Contact form" block for the website editor: page title, a side column (intro, contact details, social links) and
// the form (name, email, message). Every word is an editable field, so a business can call it "Contact Us" and a
// band "Book Us". Phone: one column (side column above the form); desktop: two columns. Stock shadcn Label, Input,
// Textarea, Button, styled with the website template's look like the other shared blocks.
// Never sends on its own: the site passes onSubmit (its own delivery, e.g. its webhook) and that function throws an
// Error with a readable message when sending fails; the message is shown under the button.
import { useState, type FormEvent } from 'react';
import type { ComponentConfig } from '@puckeditor/core';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';

// What the visitor typed, plus the block's inquiry type (e.g. "Booking Inquiry"), handed to the site's onSubmit.
export interface ContactFormSubmission {
  name: string;
  email: string;
  message: string;
  inquiryType: string;
}

export type ContactFormSubmit = (submission: ContactFormSubmission) => Promise<void>;

export interface ContactFormProps {
  title: string;
  introHeading: string;
  introText: string;
  detailsHeading: string;
  email: string;
  phone: string;
  socialHeading: string;
  socialLinks: { label: string; link: string }[];
  inquiryType: string;
  nameLabel: string;
  namePlaceholder: string;
  emailLabel: string;
  emailPlaceholder: string;
  messageLabel: string;
  messagePlaceholder: string;
  submitText: string;
  successHeading: string;
  successMessage: string;
  sendAnotherText: string;
}

const headingClass = 'text-2xl font-header uppercase tracking-widest text-brand-gold mb-4';
const labelClass = 'block text-theme-muted/65 uppercase tracking-widest font-header text-sm mb-2';
const fieldClass = 'h-auto w-full bg-theme-ink dark:bg-theme-ink border-theme-text/10 rounded-xl px-4 py-3 text-base md:text-base text-theme-text focus-visible:border-brand-gold focus-visible:ring-0 transition-colors';

function ContactFormView(props: ContactFormProps & { onSubmit: ContactFormSubmit; isEditing: boolean }) {
  const { title, introHeading, introText, detailsHeading, email, phone, socialHeading, socialLinks, inquiryType,
    nameLabel, namePlaceholder, emailLabel, emailPlaceholder, messageLabel, messagePlaceholder, submitText,
    successHeading, successMessage, sendAnotherText, onSubmit, isEditing } = props;
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // Inside the editor the form is only a preview: nothing is sent.
    if (isEditing) return;
    setSending(true);
    setError(null);
    try {
      await onSubmit({ ...form, inquiryType });
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setSending(false);
    }
  };

  if (sent) {
    return (
      <div className="text-center py-24 space-y-8">
        <div className="inline-block p-6 rounded-full bg-brand-gold/10 border border-brand-gold/30 mb-4 animate-pulse">
          <svg className="w-16 h-16 text-brand-gold" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        {successHeading && <h1 className="text-5xl md:text-7xl font-header uppercase tracking-tighter text-theme-text mb-4">{successHeading}</h1>}
        {successMessage && <p className="text-xl text-theme-muted uppercase tracking-[0.2em] font-light max-w-md mx-auto leading-relaxed">{successMessage}</p>}
        {sendAnotherText && (
          <button type="button" onClick={() => { setSent(false); setForm({ name: '', email: '', message: '' }); }} className="text-brand-gold font-header uppercase tracking-[0.3em] text-sm hover:text-theme-text transition-colors border-b border-brand-gold/30 py-2">
            {sendAnotherText}
          </button>
        )}
      </div>
    );
  }

  const links = socialLinks.filter((s) => s.label && s.link);
  return (
    <div className="max-w-4xl mx-auto">
      {title && (
        <div className="mb-12 text-center">
          <h1 className="text-5xl md:text-7xl font-header uppercase tracking-tighter text-theme-text mb-4">{title}</h1>
          <div className="h-1 w-24 bg-brand-gold mx-auto"></div>
        </div>
      )}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
        <div className="space-y-8">
          {(introHeading || introText) && (
            <div>
              {introHeading && <h2 className={headingClass}>{introHeading}</h2>}
              {introText && <p className="text-theme-muted text-lg leading-relaxed whitespace-pre-line">{introText}</p>}
            </div>
          )}
          {(email || phone) && (
            <div>
              {detailsHeading && <h2 className={headingClass}>{detailsHeading}</h2>}
              <p className="text-theme-muted text-lg leading-relaxed">
                {email && <>Email: {email}<br /></>}
                {phone && <>Phone: {phone}</>}
              </p>
            </div>
          )}
          {links.length > 0 && (
            <div>
              {socialHeading && <h2 className={headingClass}>{socialHeading}</h2>}
              <div className="flex space-x-6">
                {links.map((s) => (
                  <a key={s.link} href={s.link} target="_blank" rel="noopener noreferrer" className="text-theme-muted font-header text-sm uppercase tracking-widest hover:text-brand-gold transition-colors">
                    {s.label}
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
        <form onSubmit={handleSubmit} className="space-y-6 bg-theme-text/5 p-8 rounded-3xl border border-theme-text/5">
          <div>
            <Label htmlFor="contact-name" className={labelClass}>{nameLabel}</Label>
            <Input id="contact-name" type="text" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={fieldClass} placeholder={namePlaceholder} />
          </div>
          <div>
            <Label htmlFor="contact-email" className={labelClass}>{emailLabel}</Label>
            <Input id="contact-email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className={fieldClass} placeholder={emailPlaceholder} />
          </div>
          <div>
            <Label htmlFor="contact-message" className={labelClass}>{messageLabel}</Label>
            <Textarea id="contact-message" rows={4} required value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className={`${fieldClass} min-h-[120px]`} placeholder={messagePlaceholder} />
          </div>
          <Button type="submit" disabled={sending} className="w-full h-auto bg-brand-gold hover:bg-brand-gold/80 text-theme-ink font-header text-base uppercase tracking-[0.2em] py-4 rounded-xl transition-all duration-300 hover:scale-[1.02] disabled:opacity-50">
            {sending ? <div className="h-6 w-6 border-2 border-theme-ink border-t-transparent rounded-full animate-spin"></div> : submitText}
          </Button>
          {error && (
            <div className="mt-6 border border-destructive/30 bg-destructive/5 p-4 rounded-lg">
              <p className="text-destructive text-xs uppercase tracking-widest font-bold leading-relaxed">{error}</p>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}

export function createContactFormBlock(onSubmit: ContactFormSubmit): ComponentConfig<ContactFormProps> {
  return {
    label: 'Text and form V3',
    fields: {
      title: { type: 'text', label: 'Page title (for example Contact Us or Book Us)' },
      introHeading: { type: 'text', label: 'Intro heading' },
      introText: { type: 'textarea', label: 'Intro text' },
      detailsHeading: { type: 'text', label: 'Contact details heading' },
      email: { type: 'text', label: 'Email shown on the page' },
      phone: { type: 'text', label: 'Phone shown on the page' },
      socialHeading: { type: 'text', label: 'Social links heading' },
      socialLinks: {
        type: 'array',
        label: 'Social links',
        arrayFields: { label: { type: 'text', label: 'Name (for example Facebook)' }, link: { type: 'text', label: 'Web address' } },
        defaultItemProps: { label: '', link: '' },
        getItemSummary: (item) => item.label || 'Social link',
      },
      inquiryType: { type: 'text', label: 'Inquiry type sent with each message (for example Booking Inquiry)' },
      nameLabel: { type: 'text', label: 'Name field label' },
      namePlaceholder: { type: 'text', label: 'Name field hint' },
      emailLabel: { type: 'text', label: 'Email field label' },
      emailPlaceholder: { type: 'text', label: 'Email field hint' },
      messageLabel: { type: 'text', label: 'Message field label' },
      messagePlaceholder: { type: 'textarea', label: 'Message field hint' },
      submitText: { type: 'text', label: 'Send button text' },
      successHeading: { type: 'text', label: 'Heading after sending' },
      successMessage: { type: 'textarea', label: 'Message after sending' },
      sendAnotherText: { type: 'text', label: '"Send another" button text' },
    },
    defaultProps: {
      title: 'Contact Us', introHeading: '', introText: '', detailsHeading: 'Contact Information', email: '', phone: '',
      socialHeading: 'Social', socialLinks: [], inquiryType: 'Contact Form',
      nameLabel: 'Name', namePlaceholder: 'Your Name', emailLabel: 'Email', emailPlaceholder: 'your@email.com',
      messageLabel: 'Message', messagePlaceholder: '', submitText: 'Send Message',
      successHeading: 'Message Received', successMessage: '', sendAnotherText: 'Send Another Message',
    },
    render: ({ puck, ...props }) => <ContactFormView {...props} onSubmit={onSubmit} isEditing={puck.isEditing} />,
  };
}
