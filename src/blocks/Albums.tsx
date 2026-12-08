// The "Albums" block: a centered heading and subheading, then one card per album (year and type, title, Spotify
// player). Phone: one card per row; tablet: two; desktop: three. The albums are never stored in the page: the site
// passes in its own loader (loadAlbums), so the list always shows what is in the site's album list right now.
// Look: the website template's own look (font-header, brand-gold, theme text and card colors), like the other blocks in siteBlocks.tsx.
import { useEffect, useState } from 'react';
import type { ComponentConfig } from '@puckeditor/core';

// One album as the site's loader returns it. type is the Spotify kind of release (Album, Single, ...), which also
// picks the Spotify player address; spotifyId is the release's Spotify id.
export type Album = { key: string; title: string; year: string; type: string; spotifyId: string };
export type LoadAlbums = () => Promise<Album[]>;
export type AlbumsProps = { heading: string; subheading: string };

function AlbumsSection({ heading, subheading, loadAlbums }: AlbumsProps & { loadAlbums: LoadAlbums }) {
  const [albums, setAlbums] = useState<Album[]>([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    loadAlbums()
      .then((list) => { if (live) { setAlbums(list); setFailed(false); } })
      .catch(() => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [loadAlbums]);

  return (
    <div>
      {(heading || subheading) && (
        <div className="mb-16 text-center">
          {heading && <h1 className="text-5xl md:text-7xl font-header text-theme-text uppercase italic tracking-tighter">{heading}</h1>}
          {subheading && <p className="text-brand-gold font-header uppercase tracking-[0.4em] text-sm mt-4 font-light">{subheading}</p>}
        </div>
      )}
      {failed && <p className="text-theme-muted text-center">The albums could not be loaded. Please try again later.</p>}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10 items-stretch">
        {albums.map((album) => (
          <div
            key={album.key}
            className="flex flex-col bg-theme-card/50 border border-theme-text/5 rounded-[32px] overflow-hidden hover:border-brand-gold/30 transition-all duration-500 group"
          >
            <div className="p-6 pb-0">
              <p className="text-brand-gold font-header text-sm tracking-widest mb-2 uppercase">{album.year} {album.type}</p>
              <h2 className="text-2xl md:text-3xl font-header text-theme-text uppercase leading-tight group-hover:text-brand-gold transition-colors">{album.title}</h2>
            </div>
            <div className="bg-theme-ink overflow-hidden h-[380px] mt-4">
              <iframe
                src={`https://open.spotify.com/embed/${album.type?.toLowerCase() || 'album'}/${album.spotifyId}?utm_source=generator&theme=0`}
                title={album.title}
                width="100%"
                height="380"
                frameBorder="0"
                allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                loading="lazy"
                className="w-full h-full"
              ></iframe>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function createAlbumsBlock(loadAlbums: LoadAlbums): ComponentConfig<AlbumsProps> {
  return {
    label: 'Albums V1',
    fields: {
      heading: { type: 'text', label: 'Heading (optional)' },
      subheading: { type: 'text', label: 'Subheading (optional)' },
    },
    defaultProps: { heading: '', subheading: '' },
    render: ({ heading, subheading }) => <AlbumsSection heading={heading} subheading={subheading} loadAlbums={loadAlbums} />,
  };
}
