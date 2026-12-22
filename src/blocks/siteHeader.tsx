// The visual editor's "Site header & footer" entry, shared by every website built from the website template: one
// title bar block (site name + menu) shown inside the site's real frame, and the footer's credit line as the entry's
// own settings (shown when nothing is selected). Phone and desktop: drawn by the site's own title bar and footer.
// No shadcn components. The site passes its own title bar and frame components; this file holds the editor config.
// The entry is saved as a reserved page named SITE_HEADER_SLUG (an underscore, which page names can never have).
import type { ComponentType, ReactNode } from 'react';
import type { Config } from '@puckeditor/core';

export const SITE_HEADER_SLUG = '_site-header';

export interface MenuItem { label: string; link: string }
export interface FooterCredit { text: string; link: string }
export interface FooterSocial { platform: string; link: string }

export type SiteHeaderProps = { SiteHeader: { siteName: string; menu: MenuItem[] } };
export interface FooterName { name: string; tagline: string }
export type SiteHeaderRootProps = { creditText: string; creditLink: string; socials?: FooterSocial[]; footerName?: string; footerTagline?: string };

export interface SiteHeaderOptions {
  // The site's real title bar.
  TitleBar: ComponentType<{ siteName: string; menu: MenuItem[] }>;
  // The site's real page frame with the edited title bar in place and the edited footer credit line.
  Frame: ComponentType<{ credit: FooterCredit; titleBar: ReactNode; socials?: FooterSocial[]; footerName?: FooterName }>;
  // Adds an editable list of the footer's social links (name and address; add, remove, drag to reorder), saved as
  // "socials" in the footer's settings. Off by default.
  socialLinks?: boolean;
  // Adds editable footer name and tagline boxes, saved as "footerName" and "footerTagline" in the footer's settings. Off by default.
  footerNameFields?: boolean;
  // Sample addresses shown beside each menu link, written the way this site names its pages.
  linkExample?: string;
}

export function createSiteHeaderConfig({ TitleBar, Frame, linkExample = '/contact or /p/my-page', socialLinks = false, footerNameFields = false }: SiteHeaderOptions): Config<SiteHeaderProps, SiteHeaderRootProps> {
  return {
    root: {
      label: 'Footer',
      fields: {
        creditText: { type: 'text', label: 'Credit text (bottom line of the footer)' },
        creditLink: { type: 'text', label: 'Credit link (full web address, like https://example.com)' },
        ...(footerNameFields ? {
          footerName: { type: 'text' as const, label: 'Name in the footer' },
          footerTagline: { type: 'text' as const, label: 'Tagline in the footer' },
        } : {}),
        ...(socialLinks ? {
          socials: {
            type: 'array' as const,
            label: 'Social links in the footer',
            getItemSummary: (item: FooterSocial) => item.platform || 'New social link',
            defaultItemProps: { platform: '', link: '' },
            arrayFields: {
              platform: { type: 'text' as const, label: 'Name (like Facebook)' },
              link: { type: 'text' as const, label: 'Link (full web address starting with https://)' },
            },
          },
        } : {}),
      },
      render: ({ creditText, creditLink, socials, footerName, footerTagline, children }: SiteHeaderRootProps & { children: ReactNode }) => (
        <Frame credit={{ text: creditText, link: creditLink }} titleBar={children} socials={socials} footerName={footerNameFields ? { name: footerName ?? '', tagline: footerTagline ?? '' } : undefined} />
      ),
    },
    components: {
      SiteHeader: {
        label: 'Title bar',
        fields: {
          siteName: { type: 'text', label: 'Site name' },
          menu: {
            type: 'array',
            label: 'Menu',
            getItemSummary: (item) => item.label || 'New menu item',
            defaultItemProps: { label: '', link: '' },
            arrayFields: {
              label: { type: 'text', label: 'Label' },
              link: { type: 'text', label: `Link (page address, like ${linkExample})` },
            },
          },
        },
        render: ({ siteName, menu }) => <TitleBar siteName={siteName} menu={menu} />,
      },
    },
  };
}
