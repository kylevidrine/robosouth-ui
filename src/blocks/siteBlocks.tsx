// The blocks a website owner can drag onto a page in the visual editor (/edit), shared by every website built from
// the website template: hero picture, text section with buttons and side picture, text section, picture, and the
// live sections (events calendar, flyers and photos, albums in Albums.tsx) and contact form when the site has them, and a form
// hosted elsewhere shown in a frame (EmbeddedForm.tsx), a phones-only share button (Share.tsx), and a dated updates list (UpdatesLog.tsx). Phone and desktop: each
// block's own responsive layout (stacked on phone, two columns on large screens). No shadcn components in the blocks written here (ContactSection.tsx and SupportCard.tsx use Card);
// picture fields use ImagePicker (stock shadcn Button, Input, Dialog).
// Look: the website template's own look (font-header, brand-gold and the site theme colors), which every template
// site gets from its saved site colors (see siteTheme.tsx). This is the website template's design, not app chrome, so it is the one place in
// this package where those classes are used (like the brand buttons in SignInButtons.tsx).
// Saved pages store the block names below (Hero, AboutSection, TextSection, Image, Calendar, WeekGuide, Gallery, Albums, Videos, ContactForm, EmbeddedForm, Share, Shop, ShopV2, UpdatesLog, ContactSection, SupportCard, WidgetStack, LinkCards, ContactCard, IntroCard, HighlightCards, PageHeading, PointList, PriceCards, Callout, ThankYou, SplitSection, CustomForm, BirthdayTicker, AlertTicker, PoweredByAI, ShippingLabel, CustomerList, SolutionList, Calculator, SponsorRequest, AppDocument, ShareLink, RouteSelector, MyTools, ArtistSignup, VenueSignup, ArtistVenueSignup, Directory, ConnectionsList): never rename them.
// Takes everything site-specific as options: link component (the site's router), editor preview frame, media library,
// and the data for the live sections. Every block is offered on every site. Never fetches on its own (the one exception is
// CustomForm.tsx, which sends to the webhook address the owner types into the block).
import type { ComponentType, ReactNode } from 'react';
import type { Config } from '@puckeditor/core';
import { imageField, type MediaLibrary } from './ImagePicker';
import { createContactFormBlock, type ContactFormProps, type ContactFormSubmit } from './ContactForm';
import { embeddedFormBlock, type EmbeddedFormProps } from './EmbeddedForm';
import { contactSectionBlock, type ContactSectionProps } from './ContactSection';
import { splitSectionBlock, type SplitSectionProps } from './SplitSection';
import { customFormBlock, type CustomFormProps } from './CustomForm';
import { createSupportCardBlock, type SupportCardProps } from './SupportCard';
import { createWidgetStackBlock, type WidgetStackProps } from './WidgetStack';
import { createLinkCardsBlock, type LinkCardsProps } from './LinkCards';
import { createContactCardBlock, type ContactCardProps } from './ContactCard';
import { createIntroCardBlock, type IntroCardProps } from './IntroCard';
import { createHighlightCardsBlock, type HighlightCardsProps } from './HighlightCards';
import { pageHeadingBlock, type PageHeadingProps } from './PageHeading';
import { pointListBlock, type PointListProps } from './PointList';
import { createPriceCardsBlock, type PriceCardsProps } from './PriceCards';
import { createCalloutBlock, type CalloutProps } from './Callout';
import { createThankYouBlock, type ThankYouProps } from './ThankYou';
import { shareBlock, type ShareProps } from './Share';
import { updatesLogBlock, type UpdatesLogProps } from './UpdatesLog';
import { showChoices } from './showChoices';
import { notConnected } from './NotConnected';
import { createGalleryBlock, type GalleryProps, type GallerySource } from './Gallery';
import { createWeekGuideBlock, type LoadWeekGigs, type WeekGuideProps } from './WeekGuide';
import { createBirthdayTickerBlock, createAlertTickerBlock, type LoadMessage } from './Tickers';
import { poweredByAIBlock, type PoweredByAIProps } from './PoweredByAI';
import {
  createSolutionListBlock, createCalculatorBlock, createSponsorRequestBlock, createAppDocumentBlock, shareLinkBlock, routeSelectorBlock,
  type SolutionsSource, type Calculators, type SponsorSource, type AppDocsSource, type AppDocumentKind,
} from './AppBlocks';
import { createMyToolsBlock, type ToolsSource } from './MyTools';
import { createFoldGuidesBlock, type FoldGroup, type FoldGuidesProps } from './FoldGuides';
import { createLivePodcastBlock, createSettingsBlock } from './SitePanels';
import { createConnectionsListBlock, type ConnectionsSource } from './ConnectionsList';
import {
  createArtistSignupBlock, createVenueSignupBlock, createBothSignupBlock, createDirectoryBlock,
  type ListingsSource, type SignupFormProps, type BothSignupProps, type DirectoryProps,
} from './Listings';
import { createCalendarBlock, type CalendarProps, type EventsSource } from './EventsCalendar';
import { createAlbumsBlock, type AlbumsProps, type LoadAlbums } from './Albums';
import { createShopBlock, createShopV2Block, type ShopProps, type ShopAdapter } from './Shop';
import { createVideosBlock, type VideosProps, type LoadVideos } from './Videos';
import { createShippingLabelBlock, type ShippingLabelProps, type ShippingAdapter } from './ShippingLabel';
import { createCustomerListBlock, type CustomerListProps } from './CustomerList';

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
  Calendar: CalendarProps;
  ArtistSignup: SignupFormProps;
  VenueSignup: SignupFormProps;
  ArtistVenueSignup: BothSignupProps;
  Directory: DirectoryProps;
  WeekGuide: WeekGuideProps;
  Gallery: GalleryProps;
  Albums: AlbumsProps;
  Videos: VideosProps;
  ContactForm: ContactFormProps;
  EmbeddedForm: EmbeddedFormProps;
  ContactSection: ContactSectionProps;
  SplitSection: SplitSectionProps;
  CustomForm: CustomFormProps;
  SupportCard: SupportCardProps;
  WidgetStack: WidgetStackProps;
  LinkCards: LinkCardsProps;
  ContactCard: ContactCardProps;
  IntroCard: IntroCardProps;
  HighlightCards: HighlightCardsProps;
  PageHeading: PageHeadingProps;
  PointList: PointListProps;
  PriceCards: PriceCardsProps;
  Callout: CalloutProps;
  ThankYou: ThankYouProps;
  Share: ShareProps;
  Shop: ShopProps;
  ShopV2: ShopProps;
  UpdatesLog: UpdatesLogProps;
  BirthdayTicker: Record<string, never>;
  AlertTicker: Record<string, never>;
  PoweredByAI: PoweredByAIProps;
  SolutionList: Record<string, never>;
  Calculator: { kind: string };
  SponsorRequest: { label: string };
  AppDocument: { kind: AppDocumentKind };
  ShareLink: Record<string, never>;
  RouteSelector: { heading: string; question: string; max: number };
  MyTools: Record<string, never>;
  FoldGuides: FoldGuidesProps;
  LivePodcast: Record<string, never>;
  Settings: Record<string, never>;
  ConnectionsList: Record<string, never>;
  ShippingLabel: ShippingLabelProps;
  CustomerList: CustomerListProps;
};

export interface SiteBlocksOptions {
  // What the Fold-open guides block starts with (FoldGuides.tsx).
  guidesStart?: FoldGroup[];
  // The site's link to one of its own pages (for example react-router's Link).
  Link: ComponentType<{ to: string; className: string; children: ReactNode }>;
  // Wraps the page inside the editor's preview only (the site's real title bar and footer), so editing looks like the live site.
  EditorFrame: ComponentType<{ children: ReactNode }>;
  // Upload and choose pictures through the site's own server.
  media: MediaLibrary;
  // What the site has to show. EVERY block is offered on every site whether or not its data is passed; a block with
  // nothing connected shows a note in the editor and nothing on the public page. Never add an option that hides a block.
  // The events calendar's events, usual view and list card style (EventsCalendar.tsx).
  events?: EventsSource;
  // Flyer and photo loaders and card style (Gallery.tsx).
  gallery?: GallerySource;
  // This week's events (WeekGuide.tsx).
  weekGigs?: LoadWeekGigs;
  // The site's albums and videos (always live, never saved in the page).
  loadAlbums?: LoadAlbums;
  loadVideos?: LoadVideos;
  // How the site sends a contact form message.
  submitContact?: ContactFormSubmit;
  // The site's shop (products, layout choice, checkout).
  shop?: ShopAdapter;
  // Today's words for the two scrolling bars (Tickers.tsx).
  birthdayMessage?: LoadMessage;
  alertMessage?: LoadMessage;
  alertSample?: string;
  // Lists, calculators and request forms (AppBlocks.tsx).
  solutions?: SolutionsSource;
  calculators?: Calculators;
  sponsor?: SponsorSource;
  appDocs?: AppDocsSource;
  // The signed-in person's tools (MyTools.tsx).
  tools?: ToolsSource;
  // Artist and venue sign-up, booking requests and the public directory (Listings.tsx).
  listings?: ListingsSource;
  // The live stream with its chat, and the signed-in person's account details (SitePanels.tsx).
  LivePodcast?: ComponentType;
  SettingsPanel?: ComponentType;
  // The signed-in person's connected accounts (ConnectionsList.tsx).
  connections?: ConnectionsSource;
  // The site's shipping labels: sign-in, mailers and the server call that buys and prints (ShippingLabel.tsx).
  shipping?: ShippingAdapter;
}

// Shown only inside the editor when a block has nothing filled in yet, so the owner can see and click it.
function EmptyHint({ isEditing, text }: { isEditing: boolean; text: string }) {
  if (!isEditing) return null;
  return <div className="rounded-2xl border border-dashed border-theme-muted/50 p-8 text-center text-theme-muted">{text}</div>;
}

export function createSiteBlocks({
  guidesStart, Link, EditorFrame, media, events, gallery, weekGigs, loadAlbums, loadVideos, submitContact, shop,
  birthdayMessage, alertMessage, alertSample, solutions, calculators, sponsor, appDocs, tools, listings, LivePodcast, SettingsPanel, connections, shipping,
}: SiteBlocksOptions): Config<SiteBlockProps> {
  const components: Partial<Config<SiteBlockProps>['components']> = {
    Hero: {
      label: 'Hero picture V1',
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
        if (!imageUrl && !title && !subtitle) return <EmptyHint isEditing={puck.isEditing} text="Hero picture V1: add a picture and title in the panel on the right." />;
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
      label: 'Text with buttons and picture V1',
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
        if (!heading && !paragraph1 && !paragraph2) return <EmptyHint isEditing={puck.isEditing} text="Text with buttons and picture V1: add a heading and text in the panel on the right." />;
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
      label: 'Text section V1',
      fields: {
        heading: { type: 'text', label: 'Heading' },
        paragraph1: { type: 'textarea', label: 'First paragraph' },
        paragraph2: { type: 'textarea', label: 'Second paragraph' },
      },
      defaultProps: { heading: '', paragraph1: '', paragraph2: '' },
      render: ({ heading, paragraph1, paragraph2, puck }) => {
        if (!heading && !paragraph1 && !paragraph2) return <EmptyHint isEditing={puck.isEditing} text="Text section V1: add a heading and text in the panel on the right." />;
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
      label: 'Picture V1',
      fields: {
        imageUrl: imageField('Picture', media),
        alt: { type: 'text', label: 'Picture description' },
      },
      defaultProps: { imageUrl: '', alt: '' },
      render: ({ imageUrl, alt, puck }) => {
        if (!imageUrl) return <EmptyHint isEditing={puck.isEditing} text="Picture V1: add a picture in the panel on the right." />;
        return <img src={imageUrl} alt={alt} className="rounded-[32px] shadow-2xl w-full h-auto border border-theme-text/5" />;
      },
    },
    EmbeddedForm: embeddedFormBlock,
    SplitSection: splitSectionBlock,
    CustomForm: customFormBlock,
    ContactSection: contactSectionBlock,
    Share: shareBlock,
    UpdatesLog: updatesLogBlock,
  };
  components.Calendar = events
    ? createCalendarBlock(events)
    : notConnected(createCalendarBlock({ load: async () => [], defaultView: 'list' }), 'this site has no events list connected yet.');
  components.WeekGuide = createWeekGuideBlock(weekGigs);
  components.Gallery = createGalleryBlock(gallery);
  components.Albums = loadAlbums
    ? createAlbumsBlock(loadAlbums)
    : notConnected(createAlbumsBlock(async () => []), 'this site has no album list connected yet.');
  components.Videos = loadVideos
    ? createVideosBlock(loadVideos)
    : notConnected(createVideosBlock(async () => []), 'this site has no video list connected yet.');
  components.ContactForm = submitContact
    ? createContactFormBlock(submitContact)
    : notConnected(createContactFormBlock(async () => {}), 'this site has nowhere to send messages yet, so the form is not shown to visitors.');
  components.Shop = shop
    ? createShopBlock(shop)
    : notConnected(createShopBlock({ loadProducts: async () => [], loadViewMode: async () => null, startCheckout: async () => '' }), 'this site has no shop connected yet.');
  if (shop) components.ShopV2 = createShopV2Block(shop);
  components.SupportCard = createSupportCardBlock({});
  components.WidgetStack = createWidgetStackBlock({});
  components.LinkCards = createLinkCardsBlock(Link, {});
  components.ContactCard = createContactCardBlock({});
  components.IntroCard = createIntroCardBlock(Link, media, {});
  components.HighlightCards = createHighlightCardsBlock(Link, {});
  components.PageHeading = pageHeadingBlock;
  components.PointList = pointListBlock;
  components.PriceCards = createPriceCardsBlock(Link, sponsor);
  components.Callout = createCalloutBlock(Link);
  components.ThankYou = createThankYouBlock(Link, shop?.thankYouStock);
  components.BirthdayTicker = createBirthdayTickerBlock(birthdayMessage);
  components.AlertTicker = createAlertTickerBlock(alertMessage, alertSample);
  components.PoweredByAI = poweredByAIBlock;
  components.SolutionList = createSolutionListBlock(solutions);
  components.Calculator = createCalculatorBlock(calculators);
  components.SponsorRequest = createSponsorRequestBlock(sponsor);
  components.AppDocument = createAppDocumentBlock(appDocs);
  components.ShareLink = shareLinkBlock;
  components.RouteSelector = routeSelectorBlock;
  components.MyTools = createMyToolsBlock(tools);
  components.ArtistSignup = createArtistSignupBlock(listings);
  components.VenueSignup = createVenueSignupBlock(listings);
  components.ArtistVenueSignup = createBothSignupBlock(listings);
  components.Directory = createDirectoryBlock(listings);
  components.FoldGuides = createFoldGuidesBlock(guidesStart);
  components.LivePodcast = createLivePodcastBlock(LivePodcast);
  components.Settings = createSettingsBlock(SettingsPanel);
  components.ConnectionsList = createConnectionsListBlock(connections);
  const noShipping: ShippingAdapter = { access: async () => 'signed-out', SignIn: () => null, signOut: () => {}, make: async () => ({ ok: false, message: '' }), mailers: [''], printingText: '' };
  components.ShippingLabel = shipping
    ? createShippingLabelBlock(shipping)
    : notConnected(createShippingLabelBlock(noShipping), 'this site has no label printing connected yet.');
  components.CustomerList = shipping?.customers
    ? createCustomerListBlock(shipping)
    : notConnected(createCustomerListBlock(noShipping), 'this site has no customer list connected yet.');

  return {
    root: {
      render: ({ children, puck }) => {
        // Puck puts the blocks inside its own wrapper, so the gap goes on that wrapper's children.
        const blocks = <div className="*:space-y-24">{children}</div>;
        return puck.isEditing ? <EditorFrame>{blocks}</EditorFrame> : blocks;
      },
    },
    components: showChoices(components as Config['components']) as unknown as Config<SiteBlockProps>['components'],
  };
}
