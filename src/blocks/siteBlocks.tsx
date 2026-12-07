// The blocks a website owner can drag onto a page in the visual editor (/edit), shared by every website built from
// the website template: hero picture, text section with buttons and side picture, text section, picture, and the
// site's own live sections (events calendar, flyers and photos, albums in Albums.tsx) and contact form when the site has them, and a form
// hosted elsewhere shown in a frame (EmbeddedForm.tsx), a phones-only share button (Share.tsx), and a dated updates list (UpdatesLog.tsx). Phone and desktop: each
// block's own responsive layout (stacked on phone, two columns on large screens). No shadcn components in the blocks written here (ContactSection.tsx and SupportCard.tsx use Card);
// picture fields use ImagePicker (stock shadcn Button, Input, Dialog).
// Look: the website template's own look (font-header, brand-gold and the site theme colors), which every template
// site gets from its saved site colors (see siteTheme.tsx). This is the website template's design, not app chrome, so it is the one place in
// this package where those classes are used (like the brand buttons in SignInButtons.tsx).
// Saved pages store the block names below (Hero, AboutSection, TextSection, Image, Calendar, WeekGuide, Gallery, Albums, Videos, ContactForm, EmbeddedForm, Share, Shop, UpdatesLog, ContactSection, SupportCard, WidgetStack, LinkCards, ContactCard, IntroCard, HighlightCards): never rename them.
// Takes everything site-specific as options: link component (the site's router), editor preview frame, media library,
// and the live sections. Never fetches on its own.
import type { ComponentType, ReactNode } from 'react';
import type { Config } from '@puckeditor/core';
import { imageField, type MediaLibrary } from './ImagePicker';
import { createContactFormBlock, type ContactFormProps, type ContactFormSubmit } from './ContactForm';
import { embeddedFormBlock, type EmbeddedFormProps } from './EmbeddedForm';
import { createContactSectionBlock, type ContactSectionProps } from './ContactSection';
import { createSupportCardBlock, type SupportCardProps } from './SupportCard';
import { createWidgetStackBlock, type WidgetStackProps } from './WidgetStack';
import { createLinkCardsBlock, type LinkCardsProps } from './LinkCards';
import { createContactCardBlock, type ContactCardProps } from './ContactCard';
import { createIntroCardBlock, type IntroCardProps } from './IntroCard';
import { createHighlightCardsBlock, type HighlightCardsProps } from './HighlightCards';
import { shareBlock, type ShareProps } from './Share';
import { updatesLogBlock, type UpdatesLogProps } from './UpdatesLog';
import { createAlbumsBlock, type AlbumsProps, type LoadAlbums } from './Albums';
import { createShopBlock, type ShopProps, type ShopAdapter } from './Shop';
import { createVideosBlock, type VideosProps, type LoadVideos } from './Videos';

export type SiteBlockProps = {
  // dimPicture and headingColor were added later: pages saved before them have no value, which means the original look.
  Hero: { imageUrl: string; alt: string; title: string; subtitle: string; dimPicture?: boolean };
  AboutSection: {
    heading: string; paragraph1: string; paragraph2: string;
    button1Label: string; button1Link: string; button2Label: string; button2Link: string;
    imageUrl: string; imageAlt: string;
    headingColor?: 'accent' | 'plain';
  };
  TextSection: { heading: string; paragraph1: string; paragraph2: string };
  Image: { imageUrl: string; alt: string };
  Calendar: { title: string };
  WeekGuide: WeekGuideProps;
  Gallery: Record<string, never>;
  Albums: AlbumsProps;
  Videos: VideosProps;
  ContactForm: ContactFormProps;
  EmbeddedForm: EmbeddedFormProps;
  ContactSection: ContactSectionProps;
  SupportCard: SupportCardProps;
  WidgetStack: WidgetStackProps;
  LinkCards: LinkCardsProps;
  ContactCard: ContactCardProps;
  IntroCard: IntroCardProps;
  HighlightCards: HighlightCardsProps;
  Share: ShareProps;
  Shop: ShopProps;
  UpdatesLog: UpdatesLogProps;
};

// The site's live week-at-a-glance listing (this week's events, one box per day) with a notes box after the days.
// The block holds only the wording; the site's own component fetches the events and lays them out.
// notes is the notes box's formatted text (bold, lists, links), already turned into page content by the editor.
export type WeekGuideProps = { title: string; notesHeading: string; notesHighlight: string; notes: ReactNode };

export interface SiteBlocksOptions {
  // The site's link to one of its own pages (for example react-router's Link).
  Link: ComponentType<{ to: string; className: string; children: ReactNode }>;
  // Wraps the page inside the editor's preview only (the site's real title bar and footer), so editing looks like the live site.
  EditorFrame: ComponentType<{ children: ReactNode }>;
  // Upload and choose pictures through the site's own server.
  media: MediaLibrary;
  // The site's live sections; a block is offered only when the site passes it. The events calendar gets the block's
  // page title (empty = no title) and shows it above the calendar in the site's own heading style.
  Calendar?: ComponentType<{ title: string }>;
  WeekGuide?: ComponentType<WeekGuideProps>;
  Gallery?: ComponentType;
  // Loads the site's albums (always live, never saved in the page); the Albums block is offered only when the site passes it.
  loadAlbums?: LoadAlbums;
  // Loads the site's videos (always live, never saved in the page); the Videos block is offered only when the site passes it.
  loadVideos?: LoadVideos;
  // How the site sends a contact form message; the Contact form block is offered only when the site passes it.
  submitContact?: ContactFormSubmit;
  // The site's shop (products, layout choice, checkout); the Shop block is offered only when the site passes it.
  shop?: ShopAdapter;
  // Offers the "Contact section with form" block; the values are what a newly added one starts with ({} = empty).
  contactSection?: Partial<ContactSectionProps>;
  // Offers the "Support card" block; the values are what a newly added one starts with ({} = empty).
  supportCard?: Partial<SupportCardProps>;
  // Offers the "Widget stack" block; the values are what a newly added one starts with ({} = empty).
  widgetStack?: Partial<WidgetStackProps>;
  // Offers the "Link cards" block; the values are what a newly added one starts with ({} = empty).
  linkCards?: Partial<LinkCardsProps>;
  // Offers the "Contact card" block; the values are what a newly added one starts with ({} = empty).
  contactCard?: Partial<ContactCardProps>;
  // Offer the "Intro card" and "Highlight cards" blocks; the values are what newly added ones start with.
  introCard?: Partial<IntroCardProps>;
  highlightCards?: Partial<HighlightCardsProps>;
}

// Shown only inside the editor when a block has nothing filled in yet, so the owner can see and click it.
function EmptyHint({ isEditing, text }: { isEditing: boolean; text: string }) {
  if (!isEditing) return null;
  return <div className="rounded-2xl border border-dashed border-theme-muted/50 p-8 text-center text-theme-muted">{text}</div>;
}

export function createSiteBlocks({ Link, EditorFrame, media, Calendar, WeekGuide, Gallery, loadAlbums, loadVideos, submitContact, shop, contactSection, supportCard, widgetStack, linkCards, contactCard, introCard, highlightCards }: SiteBlocksOptions): Config<SiteBlockProps> {
  const components: Partial<Config<SiteBlockProps>['components']> = {
    Hero: {
      label: 'Hero picture',
      fields: {
        imageUrl: imageField('Picture', media),
        alt: { type: 'text', label: 'Picture description' },
        title: { type: 'text', label: 'Title (optional)' },
        subtitle: { type: 'textarea', label: 'Subtitle (optional)' },
        dimPicture: {
          type: 'radio',
          label: 'Dim picture',
          options: [
            { label: 'On (darker, fades at the bottom)', value: true },
            { label: 'Off (full brightness)', value: false },
          ],
        },
      },
      defaultProps: { imageUrl: '', alt: '', title: '', subtitle: '', dimPicture: true },
      render: ({ imageUrl, alt, title, subtitle, dimPicture, puck }) => {
        const dim = dimPicture !== false;
        if (!imageUrl && !title && !subtitle) return <EmptyHint isEditing={puck.isEditing} text="Hero picture: add a picture and title in the panel on the right." />;
        return (
          <div className="relative rounded-[40px] overflow-hidden h-[500px] md:h-[700px] border border-theme-text/5 shadow-2xl bg-theme-ink">
            {imageUrl && <img src={imageUrl} alt={alt} className={dim ? 'w-full h-full object-contain brightness-[70%] contrast-110' : 'w-full h-full object-contain'} />}
            {dim && <div className="absolute inset-0 bg-gradient-to-t from-theme-ink via-theme-ink/20 to-transparent"></div>}
            {(title || subtitle) && (
              <div className="absolute bottom-0 left-0 right-0 p-8 md:p-12 space-y-3">
                {title && <h1 className="text-4xl md:text-6xl font-header text-brand-gold uppercase tracking-tighter italic">{title}</h1>}
                {subtitle && <p className="text-lg md:text-xl text-theme-text/80 font-light">{subtitle}</p>}
              </div>
            )}
          </div>
        );
      },
    },
    AboutSection: {
      label: 'Text with buttons and picture',
      fields: {
        heading: { type: 'text', label: 'Heading' },
        headingColor: {
          type: 'radio',
          label: 'Heading color',
          options: [
            { label: 'Site accent color', value: 'accent' },
            { label: 'Plain text color', value: 'plain' },
          ],
        },
        paragraph1: { type: 'textarea', label: 'First paragraph' },
        paragraph2: { type: 'textarea', label: 'Second paragraph' },
        button1Label: { type: 'text', label: 'First button text' },
        button1Link: { type: 'text', label: 'First button link (page address, like /contact)' },
        button2Label: { type: 'text', label: 'Second button text' },
        button2Link: { type: 'text', label: 'Second button link (page address, like /contact)' },
        imageUrl: imageField('Side picture (optional)', media),
        imageAlt: { type: 'text', label: 'Side picture description' },
      },
      defaultProps: { heading: '', paragraph1: '', paragraph2: '', button1Label: '', button1Link: '', button2Label: '', button2Link: '', imageUrl: '', imageAlt: '', headingColor: 'accent' },
      render: ({ heading, headingColor, paragraph1, paragraph2, button1Label, button1Link, button2Label, button2Link, imageUrl, imageAlt, puck }) => {
        if (!heading && !paragraph1 && !paragraph2) return <EmptyHint isEditing={puck.isEditing} text="Text with buttons: add a heading and text in the panel on the right." />;
        const showButtons = (button1Label && button1Link) || (button2Label && button2Link);
        return (
          <div className="grid lg:grid-cols-2 gap-20 items-center px-4">
            <div className="space-y-8">
              {heading && <h2 className={headingColor === 'plain' ? 'text-5xl font-header text-foreground uppercase tracking-tighter italic' : 'text-5xl font-header text-brand-gold uppercase tracking-tighter italic'}>{heading}</h2>}
              {paragraph1 && <p className="text-xl text-theme-muted leading-relaxed font-light">{paragraph1}</p>}
              {paragraph2 && <p className="text-lg text-theme-muted/65 leading-relaxed font-light">{paragraph2}</p>}
              {showButtons && (
                <div className="pt-8 flex flex-col sm:flex-row gap-8">
                  {button1Label && button1Link && (
                    <Link to={button1Link} className="bg-brand-gold text-theme-ink font-header text-2xl py-5 px-12 uppercase tracking-widest hover:bg-theme-text transition-all shadow-xl text-center rounded-full">
                      {button1Label}
                    </Link>
                  )}
                  {button2Label && button2Link && (
                    <Link to={button2Link} className="border border-theme-muted/40 text-theme-text/80 font-header text-2xl py-5 px-12 uppercase tracking-widest hover:border-brand-gold hover:text-brand-gold transition-all text-center rounded-full">
                      {button2Label}
                    </Link>
                  )}
                </div>
              )}
            </div>
            {imageUrl && (
              <div className="relative">
                <img src={imageUrl} alt={imageAlt} className="rounded-[32px] shadow-2xl w-full h-auto border border-theme-text/5" />
              </div>
            )}
          </div>
        );
      },
    },
    TextSection: {
      label: 'Text section',
      fields: {
        heading: { type: 'text', label: 'Heading' },
        paragraph1: { type: 'textarea', label: 'First paragraph' },
        paragraph2: { type: 'textarea', label: 'Second paragraph' },
      },
      defaultProps: { heading: '', paragraph1: '', paragraph2: '' },
      render: ({ heading, paragraph1, paragraph2, puck }) => {
        if (!heading && !paragraph1 && !paragraph2) return <EmptyHint isEditing={puck.isEditing} text="Text section: add a heading and text in the panel on the right." />;
        return (
          <div className="space-y-8 px-4">
            {heading && <h2 className="text-5xl font-header text-brand-gold uppercase tracking-tighter italic">{heading}</h2>}
            {paragraph1 && <p className="text-xl text-theme-muted leading-relaxed font-light whitespace-pre-line">{paragraph1}</p>}
            {paragraph2 && <p className="text-lg text-theme-muted/65 leading-relaxed font-light whitespace-pre-line">{paragraph2}</p>}
          </div>
        );
      },
    },
    Image: {
      label: 'Picture',
      fields: {
        imageUrl: imageField('Picture', media),
        alt: { type: 'text', label: 'Picture description' },
      },
      defaultProps: { imageUrl: '', alt: '' },
      render: ({ imageUrl, alt, puck }) => {
        if (!imageUrl) return <EmptyHint isEditing={puck.isEditing} text="Picture: add a picture in the panel on the right." />;
        return <img src={imageUrl} alt={alt} className="rounded-[32px] shadow-2xl w-full h-auto border border-theme-text/5" />;
      },
    },
    EmbeddedForm: embeddedFormBlock,
    Share: shareBlock,
    UpdatesLog: updatesLogBlock,
  };
  if (Calendar) components.Calendar = {
    label: 'Events calendar',
    fields: { title: { type: 'text', label: 'Title above the calendar (optional)' } },
    defaultProps: { title: '' },
    render: ({ title }) => <Calendar title={title} />,
  };
  if (WeekGuide) components.WeekGuide = {
    label: 'Weekly events guide',
    fields: {
      title: { type: 'text', label: 'Title above the week (optional)' },
      notesHeading: { type: 'text', label: 'Notes box heading' },
      notesHighlight: { type: 'textarea', label: 'Notes box first line (highlighted)' },
      // Links open in the same tab, like the site's own links.
      notes: { type: 'richtext', label: 'Notes box text', options: { link: { HTMLAttributes: { target: null, rel: null } } } },
    },
    defaultProps: { title: '', notesHeading: '', notesHighlight: '', notes: '' },
    render: ({ title, notesHeading, notesHighlight, notes }) => (
      <WeekGuide title={title} notesHeading={notesHeading} notesHighlight={notesHighlight} notes={notes} />
    ),
  };
  if (Gallery) components.Gallery = { label: 'Flyers and photos', fields: {}, render: () => <Gallery /> };
  if (loadAlbums) components.Albums = createAlbumsBlock(loadAlbums);
  if (loadVideos) components.Videos = createVideosBlock(loadVideos);
  if (submitContact) components.ContactForm = createContactFormBlock(submitContact);
  if (shop) components.Shop = createShopBlock(shop);
  if (contactSection) components.ContactSection = createContactSectionBlock(contactSection);
  if (supportCard) components.SupportCard = createSupportCardBlock(supportCard);
  if (widgetStack) components.WidgetStack = createWidgetStackBlock(widgetStack);
  if (linkCards) components.LinkCards = createLinkCardsBlock(Link, linkCards);
  if (contactCard) components.ContactCard = createContactCardBlock(contactCard);
  if (introCard) components.IntroCard = createIntroCardBlock(Link, media, introCard);
  if (highlightCards) components.HighlightCards = createHighlightCardsBlock(Link, highlightCards);

  return {
    root: {
      render: ({ children, puck }) => {
        // Puck puts the blocks inside its own wrapper, so the gap goes on that wrapper's children.
        const blocks = <div className="*:space-y-24">{children}</div>;
        return puck.isEditing ? <EditorFrame>{blocks}</EditorFrame> : blocks;
      },
    },
    components: components as Config<SiteBlockProps>['components'],
  };
}
