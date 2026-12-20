// The "Flyers and photos" block: a page title, Flyers / Band Photos tabs and a picture grid (1, 2 or 3 columns).
// The pictures are never saved in the page: the site passes its two loaders and its card style.
import { useEffect, useState } from 'react';
import type { ComponentConfig } from '@puckeditor/core';
import { NotConnected } from './NotConnected';

export type GalleryImage = { url: string; title: string };
export type GalleryStyle = 'rounded' | 'sharp';
export type GallerySource = {
  loadFlyers: () => Promise<GalleryImage[]>;
  loadPhotos: () => Promise<GalleryImage[]>;
  style?: GalleryStyle;
};
export type GalleryProps = { title?: string; subtitle?: string };

const STYLES = {
  rounded: {
    bar: 'bg-brand-gold',
    tabOn: 'bg-brand-gold text-neutral-950 border-brand-gold',
    tabOff: 'border-stone-700 text-stone-400 hover:border-brand-gold hover:text-brand-gold',
    card: 'rounded-2xl',
    empty: 'rounded-[40px]',
  },
  sharp: {
    bar: 'bg-neon-amber',
    tabOn: 'bg-neon-amber text-night-black border-neon-amber',
    tabOff: 'border-white/20 text-ice-white/60 hover:border-neon-amber hover:text-neon-amber',
    card: 'rounded-xl',
    empty: 'rounded-xl',
  },
};

const TABS = [['flyers', 'Flyers'], ['photos', 'Band Photos']] as const;

function GallerySection({ title, subtitle, source }: GalleryProps & { source: GallerySource }) {
  const [tab, setTab] = useState<'flyers' | 'photos'>('flyers');
  const [flyers, setFlyers] = useState<GalleryImage[]>([]);
  const [photos, setPhotos] = useState<GalleryImage[]>([]);
  const style = STYLES[source.style ?? 'rounded'];

  useEffect(() => {
    let live = true;
    source.loadFlyers().then((list) => { if (live) setFlyers(list); }).catch(() => {});
    source.loadPhotos().then((list) => { if (live) setPhotos(list); }).catch(() => {});
    return () => { live = false; };
  }, [source]);

  const images = tab === 'flyers' ? flyers : photos;

  return (
    <div className="animate-fade-in">
      <div className="mb-12 text-center">
        {title !== '' && (
          <>
            <h1 className="text-5xl md:text-7xl font-header uppercase tracking-tighter text-stone-50 mb-4">{title ?? 'Gallery'}</h1>
            <div className={`h-1 w-24 ${style.bar} mx-auto`}></div>
          </>
        )}
        {subtitle && <p className="text-brand-gold font-header uppercase tracking-[0.4em] text-sm mt-4 font-light">{subtitle}</p>}
      </div>

      <div className="flex justify-center gap-2 mb-10">
        {TABS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`font-header text-lg uppercase tracking-widest px-8 py-3 rounded-full border transition-all duration-300 ${tab === key ? style.tabOn : style.tabOff}`}
          >
            {label}
          </button>
        ))}
      </div>

      {images.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {images.map((image, index) => (
            <div key={index} className={`group relative overflow-hidden ${style.card} border border-white/5 bg-neutral-900`}>
              <img src={image.url} alt={image.title} referrerPolicy="no-referrer" className="w-full h-auto object-cover transition-transform duration-500 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-neutral-950/80 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-end p-6">
                <p className="text-stone-50 font-header text-xl uppercase tracking-widest">{image.title}</p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className={`text-center py-20 border border-dashed border-white/10 ${style.empty}`}>
          <p className="text-stone-500 font-header uppercase tracking-widest text-xl">{tab === 'flyers' ? 'Flyers Coming Soon' : 'Photos Coming Soon'}</p>
          <p className="text-xs text-stone-600 uppercase mt-4 tracking-widest">
            {tab === 'flyers' ? 'Check back for upcoming event flyers.' : 'Check back for band photos from the road.'}
          </p>
        </div>
      )}
    </div>
  );
}

export function createGalleryBlock(source?: GallerySource): ComponentConfig<GalleryProps> {
  return {
    label: 'Flyers and photos V1',
    fields: {
      title: { type: 'text', label: 'Title' },
      subtitle: { type: 'text', label: 'Subtitle (optional)' },
    },
    defaultProps: { title: 'Gallery', subtitle: '' },
    // Pages saved before the title box existed show "Gallery"; put that in the box so it matches the page.
    resolveData: ({ props }) => ({ props: { ...props, title: props.title ?? 'Gallery' } }),
    render: ({ title, subtitle, puck }) => source
      ? <GallerySection title={title} subtitle={subtitle} source={source} />
      : <NotConnected editing={puck.isEditing} text="Flyers and photos V1: this site has no flyers or photos connected yet." />,
  };
}
