// Listing blocks for the website editor: "Artist sign-up form", "Venue sign-up form", "Artist and venue sign-up forms"
// (both side by side on desktop, stacked on phone), "Book an artist form" and "Directory list" (artists or venues). Both sign-up forms ask a permission question that needs a Yes or No before they
// send (neither is picked to start with; a No is sent too); its wording is fixed here so it cannot be changed in the editor. The directory has a search box above the list and
// the shared TablePager footer, 25 per page. Phone and desktop: forms are one centered column; the directory shows
// one, two or three cards across. Stock shadcn Button, Card, Input, Label, Select, Textarea (plus Badge and
// Pagination through TablePager). Colors and heading font come from the site (site-colors / site-heading).
// Never sends or fetches on its own: the site passes a ListingsSource. Its functions throw when something fails.
import { useEffect, useId, useState, type ComponentType, type FormEvent, type ReactNode } from 'react';
import type { ComponentConfig } from '@puckeditor/core';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { TablePager } from '../frame/TablePager';
import { NotConnected } from './NotConnected';

export interface ArtistSignupData { artistName: string; genre?: string; email: string; phone: string; contactName: string; consent: boolean }
export interface VenueSignupData { venueName: string; address?: string; city: string; state?: string; contactName: string; email: string; phone: string; consent: boolean }
export interface BookingRequestData {
  name: string; email: string; phone: string; artist: string; eventType: string; date: string; venue: string; details: string;
}
export interface DirectoryEntry { name: string; genre?: string; city?: string; contactName: string; phone: string; email: string }

export interface ConsentChoiceProps { id: string; question: string; value: boolean | null; onChange: (value: boolean) => void }

export interface ListingsSource {
  // The site's own Yes/No control for the permission question (stock shadcn RadioGroup). Passed in by the site so that
  // sites without listings need no extra component installed.
  ConsentChoice: ComponentType<ConsentChoiceProps>;
  // When true, the artist form also offers an optional genre box.
  artistGenre?: boolean;
  // When given, the venue form also asks for a street address and a state picked from this list (both required).
  venueStates?: string[];
  signupArtist: (data: ArtistSignupData) => Promise<void>;
  signupVenue: (data: VenueSignupData) => Promise<void>;
  bookArtist: (data: BookingRequestData) => Promise<void>;
  // Only listings the site is allowed to show in public.
  loadArtists: () => Promise<DirectoryEntry[]>;
  loadVenues: () => Promise<DirectoryEntry[]>;
  // Names offered in the booking form's artist list.
  loadBookableArtists: () => Promise<string[]>;
}

export interface SignupFormProps { heading: string; introText: string; noteText: string; submitText: string; successMessage: string }
export type BookArtistProps = SignupFormProps;
export interface BothSignupProps { artist: SignupFormProps; venue: SignupFormProps }
export interface DirectoryProps { heading: string; show: 'artists' | 'venues' }

const CONSENT_TEXT = 'I give Acadiana Music Hub permission to publicly post the contact name, phone number and email I entered on its website.';
const CONSENT_MISSING = 'Please choose Yes or No to continue.';
const SEND_FAILED = 'Error submitting form. Please try again.';

// 3371234567 -> 337-123-4567 while typing.
function dashPhone(value: string) {
  const digits = value.replace(/\D/g, '').slice(0, 10);
  if (digits.length > 6) return `${digits.slice(0, 3)}-${digits.slice(3, 6)}-${digits.slice(6)}`;
  if (digits.length > 3) return `${digits.slice(0, 3)}-${digits.slice(3)}`;
  return digits;
}

type FieldSpec = { key: string; label: string; type?: 'text' | 'email' | 'tel'; required?: boolean; max: number; placeholder?: string; options?: string[] };

const ARTIST_FIELDS: FieldSpec[] = [
  { key: 'artistName', label: 'Artist/Band Name *', required: true, max: 120 },
  { key: 'firstName', label: 'First Name *', required: true, max: 60 },
  { key: 'lastName', label: 'Last Name *', required: true, max: 59 },
  { key: 'email', label: 'Email *', type: 'email', required: true, max: 200 },
  { key: 'phone', label: 'Phone Number *', type: 'tel', required: true, max: 12, placeholder: '337-123-4567' },
];

const VENUE_FIELDS: FieldSpec[] = [
  { key: 'venueName', label: 'Venue Name *', required: true, max: 120 },
  { key: 'city', label: 'City *', required: true, max: 80 },
  { key: 'firstName', label: 'First Name *', required: true, max: 60 },
  { key: 'lastName', label: 'Last Name *', required: true, max: 59 },
  { key: 'email', label: 'Email *', type: 'email', required: true, max: 200 },
  { key: 'phone', label: 'Phone Number *', type: 'tel', required: true, max: 12, placeholder: '337-123-4567' },
];

// The artist fields, with an optional genre box for sites that ask for it.
function artistFields(genre?: boolean): FieldSpec[] {
  if (!genre) return ARTIST_FIELDS;
  const [artistName, ...contact] = ARTIST_FIELDS;
  return [artistName, { key: 'genre', label: 'Genre', max: 100 }, ...contact];
}

// The venue fields, with address and state added for sites that ask for them.
function venueFields(states?: string[]): FieldSpec[] {
  if (!states) return VENUE_FIELDS;
  const [venueName, city, ...contact] = VENUE_FIELDS;
  return [venueName, { key: 'address', label: 'Address *', required: true, max: 200 }, city,
    { key: 'state', label: 'State *', required: true, max: 40, options: states }, ...contact];
}

function Panel({ heading, introText, noteText, children }: { heading: string; introText: string; noteText: string; children: ReactNode }) {
  return (
    <div className="site-colors mx-auto flex w-full max-w-xl flex-col gap-4">
      {heading && <h2 className="site-heading text-center text-3xl font-bold tracking-tight text-foreground md:text-4xl">{heading}</h2>}
      {introText && <p className="whitespace-pre-line text-center text-muted-foreground">{introText}</p>}
      <Card>
        <CardContent>{children}</CardContent>
      </Card>
      {noteText && <p className="whitespace-pre-line text-center text-sm italic text-muted-foreground">{noteText}</p>}
    </div>
  );
}

function SubmitRow({ sending, submitText, message, failed }: { sending: boolean; submitText: string; message: string; failed: boolean }) {
  return (
    <>
      <Button type="submit" size="lg" disabled={sending} className="w-full">{sending ? 'Sending…' : submitText}</Button>
      {message && <p role="status" className={failed ? 'text-center text-sm text-destructive' : 'text-center text-sm font-medium text-foreground'}>{message}</p>}
    </>
  );
}

// Shared by all three forms: sends once, then shows the success or failure line.
function useSend(isEditing: boolean, successMessage: string) {
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState('');
  const [failed, setFailed] = useState(false);
  const fail = (text: string) => { setFailed(true); setMessage(text); };
  const send = async (work: () => Promise<void>, done: () => void) => {
    // Inside the editor the form is only a preview: nothing is sent.
    if (isEditing) return;
    setSending(true);
    setMessage('');
    try {
      await work();
      done();
      setFailed(false);
      setMessage(successMessage);
    } catch {
      fail(SEND_FAILED);
    } finally {
      setSending(false);
    }
  };
  return { sending, message, failed, fail, send };
}

function SignupForm({ fields, ConsentChoice, onSend, isEditing, heading, introText, noteText, submitText, successMessage }:
  SignupFormProps & { fields: FieldSpec[]; ConsentChoice: ComponentType<ConsentChoiceProps>; onSend: (values: Record<string, string>, consent: boolean) => Promise<void>; isEditing: boolean }) {
  const id = useId();
  const empty = () => Object.fromEntries(fields.map((f) => [f.key, '']));
  const [values, setValues] = useState<Record<string, string>>(empty);
  const [consent, setConsent] = useState<boolean | null>(null);
  const { sending, message, failed, fail, send } = useSend(isEditing, successMessage);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const unpicked = fields.find((f) => f.options && f.required && !values[f.key]);
    if (unpicked) return fail(`Please select a ${unpicked.label.replace(' *', '').toLowerCase()}.`);
    if (consent === null) return fail(CONSENT_MISSING);
    void send(() => onSend(values, consent), () => { setValues(empty()); setConsent(null); });
  };

  return (
    <Panel heading={heading} introText={introText} noteText={noteText}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {fields.map((f) => (
          <div key={f.key} className="flex flex-col gap-2">
            <Label htmlFor={`${id}-${f.key}`}>{f.label}</Label>
            {f.options ? (
              <Select value={values[f.key]} onValueChange={(value) => setValues((v) => ({ ...v, [f.key]: String(value ?? '') }))}>
                <SelectTrigger id={`${id}-${f.key}`} className="w-full">
                  <SelectValue>{values[f.key] || `Select a ${f.label.replace(' *', '').toLowerCase()}...`}</SelectValue>
                </SelectTrigger>
                <SelectContent className="site-colors">
                  {f.options.map((option) => <SelectItem key={option} value={option}>{option}</SelectItem>)}
                </SelectContent>
              </Select>
            ) : (
              <Input id={`${id}-${f.key}`} type={f.type ?? 'text'} required={f.required} maxLength={f.max} placeholder={f.placeholder}
                value={values[f.key]}
                onChange={(e) => setValues((v) => ({ ...v, [f.key]: f.type === 'tel' ? dashPhone(e.target.value) : e.target.value }))} />
            )}
          </div>
        ))}
        <ConsentChoice id={`${id}-consent`} question={CONSENT_TEXT} value={consent} onChange={setConsent} />
        <SubmitRow sending={sending} submitText={submitText} message={message} failed={failed} />
      </form>
    </Panel>
  );
}

const NO_BOOKING: BookingRequestData = { name: '', email: '', phone: '', artist: '', eventType: '', date: '', venue: '', details: '' };

function BookArtist({ source, isEditing, heading, introText, noteText, submitText, successMessage }:
  BookArtistProps & { source: ListingsSource; isEditing: boolean }) {
  const id = useId();
  const [form, setForm] = useState<BookingRequestData>(NO_BOOKING);
  const [artists, setArtists] = useState<string[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const { sending, message, failed, fail, send } = useSend(isEditing, successMessage);

  useEffect(() => {
    let live = true;
    source.loadBookableArtists()
      .then((names) => { if (live) setArtists(names); })
      .catch(() => { if (live) setLoadFailed(true); });
    return () => { live = false; };
  }, [source]);

  const set = (key: keyof BookingRequestData, value: string) => setForm((f) => ({ ...f, [key]: value }));
  const field = (key: keyof BookingRequestData, label: string, max: number, extra: { type?: string; required?: boolean; placeholder?: string } = {}) => (
    <div className="flex flex-col gap-2">
      <Label htmlFor={`${id}-${key}`}>{label}</Label>
      <Input id={`${id}-${key}`} type={extra.type ?? 'text'} required={extra.required} placeholder={extra.placeholder} maxLength={max}
        value={form[key]} onChange={(e) => set(key, e.target.value)} />
    </div>
  );

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!form.artist) return fail('Please select an artist.');
    void send(() => source.bookArtist(form), () => setForm(NO_BOOKING));
  };

  return (
    <Panel heading={heading} introText={introText} noteText={noteText}>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {field('name', 'Your Name *', 120, { required: true })}
        {field('email', 'Your Email *', 200, { type: 'email', required: true })}
        {field('phone', 'Your Phone *', 30, { type: 'tel', required: true })}
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${id}-artist`}>Artist You Want to Book *</Label>
          <Select value={form.artist} onValueChange={(value) => set('artist', String(value ?? ''))}>
            <SelectTrigger id={`${id}-artist`} className="w-full">
              <SelectValue>{form.artist || (artists ? 'Select an artist...' : loadFailed ? 'Artists could not be loaded' : 'Loading artists…')}</SelectValue>
            </SelectTrigger>
            <SelectContent className="site-colors">
              {(artists ?? []).map((name) => <SelectItem key={name} value={name}>{name}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        {field('eventType', 'Event Type', 100)}
        {field('date', 'Tentative Date', 40, { placeholder: 'MM/DD/YY' })}
        {field('venue', 'Location/Venue Name', 200)}
        <div className="flex flex-col gap-2">
          <Label htmlFor={`${id}-details`}>Any Additional Details</Label>
          <Textarea id={`${id}-details`} rows={4} maxLength={2000} value={form.details} onChange={(e) => set('details', e.target.value)} />
        </div>
        <SubmitRow sending={sending} submitText={submitText} message={message} failed={failed} />
      </form>
    </Panel>
  );
}

function Directory({ source, heading, show }: DirectoryProps & { source: ListingsSource }) {
  const [entries, setEntries] = useState<DirectoryEntry[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  useEffect(() => {
    let live = true;
    setStatus('loading');
    setSearch('');
    setPage(1);
    (show === 'venues' ? source.loadVenues() : source.loadArtists())
      .then((list) => { if (live) { setEntries(list); setStatus('ready'); } })
      .catch(() => { if (live) setStatus('error'); });
    return () => { live = false; };
  }, [source, show]);

  const words = search.trim().toLowerCase();
  const found = words ? entries.filter((e) => [e.name, e.genre, e.city, e.contactName].some((v) => v?.toLowerCase().includes(words))) : entries;
  const current = Math.min(page, Math.max(1, Math.ceil(found.length / pageSize)));
  const shown = found.slice((current - 1) * pageSize, current * pageSize);
  const note = status === 'loading' ? 'Loading…'
    : status === 'error' ? 'This list could not be loaded. Please try again.'
    : found.length === 0 ? (words ? 'No matches found.' : show === 'venues' ? 'No venues listed yet.' : 'No artists listed yet.')
    : '';

  return (
    <div className="site-colors flex w-full flex-col gap-4">
      {heading && <h2 className="site-heading text-center text-3xl font-bold tracking-tight text-foreground md:text-4xl">{heading}</h2>}
      <Input type="search" aria-label="Search" placeholder={show === 'venues' ? 'Search venues' : 'Search artists'} value={search}
        onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
      {note ? (
        <p className="py-12 text-center text-muted-foreground">{note}</p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((entry, i) => (
            <Card key={`${entry.name}-${entry.email}-${i}`}>
              <CardHeader>
                <CardTitle className="site-heading break-words text-lg">{entry.name}</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col gap-1 text-sm">
                {entry.genre && <span className="break-words text-muted-foreground">{entry.genre}</span>}
                {entry.city && <span className="text-muted-foreground">{entry.city}</span>}
                <span>{entry.contactName}</span>
                <a className="text-primary underline-offset-4 hover:underline" href={`tel:${entry.phone.replace(/[^\d+]/g, '')}`}>{entry.phone}</a>
                <a className="break-all text-primary underline-offset-4 hover:underline" href={`mailto:${entry.email}`}>{entry.email}</a>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
      {status === 'ready' && <TablePager page={current} pageSize={pageSize} total={found.length} onPageChange={setPage} onPageSizeChange={setPageSize} compactOnPhone />}
    </div>
  );
}

const textFields = {
  heading: { type: 'text' as const, label: 'Heading' },
  introText: { type: 'textarea' as const, label: 'Intro text (optional)' },
  noteText: { type: 'textarea' as const, label: 'Note under the form (optional)' },
  submitText: { type: 'text' as const, label: 'Send button text' },
  successMessage: { type: 'textarea' as const, label: 'Message after sending' },
};

function notConnectedNote(editing: boolean, label: string) {
  return <NotConnected editing={editing} text={`${label}: this site has no listings connected yet.`} />;
}

// What each sign-up form sends, with the Yes or No that was picked.
const artistData = (v: Record<string, string>, consent: boolean): ArtistSignupData =>
  ({
    artistName: v.artistName, email: v.email, phone: v.phone, contactName: v.contactName, consent,
    ...('genre' in v ? { genre: v.genre } : {}),
  });
const venueData = (v: Record<string, string>, consent: boolean): VenueSignupData =>
  ({
    venueName: v.venueName, city: v.city, contactName: v.contactName, email: v.email, phone: v.phone, consent,
    ...('state' in v ? { address: v.address, state: v.state } : {}),
  });

export function createArtistSignupBlock(source?: ListingsSource): ComponentConfig<SignupFormProps> {
  const label = 'Artist sign-up form V1';
  return {
    label,
    fields: textFields,
    defaultProps: {
      heading: 'Artists & Bands: Get Listed',
      introText: "Want venues and fans to book you for gigs? Submit your contact information below and we'll add you to our artist directory so people can reach out for booking opportunities",
      noteText: 'We don’t handle bookings directly – we simply connect you with venues and fans who want to book you for gigs.',
      submitText: 'Submit Artist Information',
      successMessage: "Thank you! Your information has been submitted. We'll review and add you to our artist directory soon.",
    },
    render: ({ puck, ...props }) => source
      ? <SignupForm {...props} fields={artistFields(source.artistGenre)} isEditing={puck.isEditing}
          ConsentChoice={source.ConsentChoice} onSend={(v, ok) => source.signupArtist(artistData({ ...v, contactName: `${v.firstName.trim()} ${v.lastName.trim()}` }, ok))} />
      : notConnectedNote(puck.isEditing, label),
  };
}

export function createVenueSignupBlock(source?: ListingsSource): ComponentConfig<SignupFormProps> {
  const label = 'Venue sign-up form V1';
  return {
    label,
    fields: textFields,
    defaultProps: {
      heading: 'Venues: Get Listed',
      introText: '',
      noteText: '',
      submitText: 'Submit Venue Information',
      successMessage: 'Thank you! Your information has been submitted successfully.',
    },
    render: ({ puck, ...props }) => source
      ? <SignupForm {...props} fields={venueFields(source.venueStates)} isEditing={puck.isEditing}
          ConsentChoice={source.ConsentChoice} onSend={(v, ok) => source.signupVenue(venueData({ ...v, contactName: `${v.firstName.trim()} ${v.lastName.trim()}` }, ok))} />
      : notConnectedNote(puck.isEditing, label),
  };
}

// The two sign-up forms above in one block: the same titles, fields, permission question and sending.
export function createBothSignupBlock(source?: ListingsSource): ComponentConfig<BothSignupProps> {
  const label = 'Artist and venue sign-up forms V1';
  const artist = createArtistSignupBlock(source);
  const venue = createVenueSignupBlock(source);
  return {
    label,
    fields: {
      artist: { type: 'object', label: 'Artist form', objectFields: textFields },
      venue: { type: 'object', label: 'Venue form', objectFields: textFields },
    },
    defaultProps: { artist: artist.defaultProps as SignupFormProps, venue: venue.defaultProps as SignupFormProps },
    render: ({ puck, artist: a, venue: v }) => source
      ? (
        <div className="site-colors grid w-full grid-cols-1 items-start gap-12 md:grid-cols-2 md:gap-6">
          <SignupForm {...a} fields={artistFields(source.artistGenre)} isEditing={puck.isEditing}
            ConsentChoice={source.ConsentChoice} onSend={(values, ok) => source.signupArtist(artistData({ ...values, contactName: `${values.firstName.trim()} ${values.lastName.trim()}` }, ok))} />
          <SignupForm {...v} fields={venueFields(source.venueStates)} isEditing={puck.isEditing}
            ConsentChoice={source.ConsentChoice} onSend={(values, ok) => source.signupVenue(venueData({ ...values, contactName: `${values.firstName.trim()} ${values.lastName.trim()}` }, ok))} />
        </div>
      )
      : notConnectedNote(puck.isEditing, label),
  };
}

export function createBookArtistBlock(source?: ListingsSource): ComponentConfig<BookArtistProps> {
  const label = 'Book an artist form V1';
  return {
    label,
    fields: textFields,
    defaultProps: {
      heading: 'Live Music Booking Inquiries',
      introText: 'Acadiana Music Hub connects venues and event organizers with local artists. Fill out the form below and we’ll forward your inquiry to the artist’s booking representative.',
      noteText: 'We don’t handle bookings directly – we simply connect you with the artist’s booking contact who will discuss availability and pricing.',
      submitText: 'Submit Booking Request',
      successMessage: 'Booking request submitted successfully!',
    },
    render: ({ puck, ...props }) => source
      ? <BookArtist {...props} source={source} isEditing={puck.isEditing} />
      : notConnectedNote(puck.isEditing, label),
  };
}

export function createDirectoryBlock(source?: ListingsSource): ComponentConfig<DirectoryProps> {
  const label = 'Directory list V1';
  return {
    label,
    fields: {
      heading: { type: 'text', label: 'Heading (optional)' },
      show: { type: 'radio', label: 'Show', options: [{ label: 'Artists', value: 'artists' }, { label: 'Venues', value: 'venues' }] },
    },
    defaultProps: { heading: '', show: 'artists' },
    render: ({ puck, heading, show }) => source
      ? <Directory source={source} heading={heading} show={show} />
      : notConnectedNote(puck.isEditing, label),
  };
}
