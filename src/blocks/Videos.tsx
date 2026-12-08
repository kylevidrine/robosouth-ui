// The "Videos" block: a centered title and subtitle, then one card per video (date, title, Facebook video player),
// two per row on tablet and desktop, one on phone. The videos are never stored in the page: the site passes in its own
// loader (loadVideos), so the list always shows what is in the site's video list right now, newest first.
// Look: the website template's own look (font-header, brand-gold, theme text and card colors), like the other blocks in siteBlocks.tsx.
import { useEffect, useState } from 'react';
import type { ComponentConfig } from '@puckeditor/core';

// One video as the site's loader returns it. url is the video's Facebook address; createdAt is when it was added
// (an ISO date, may be empty).
export type Video = { key: string; title: string; url: string; createdAt: string };
export type LoadVideos = () => Promise<Video[]>;
export type VideosProps = { title: string; subtitle: string };

function VideosSection({ title, subtitle, loadVideos }: VideosProps & { loadVideos: LoadVideos }) {
  const [videos, setVideos] = useState<Video[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    setIsLoading(true);
    loadVideos()
      .then((list) => { if (live) { setVideos(list); setFailed(false); setIsLoading(false); } })
      .catch(() => { if (live) { setFailed(true); setIsLoading(false); } });
    return () => { live = false; };
  }, [loadVideos]);

  return (
    <div>
      {(title || subtitle) && (
        <div className="mb-16 text-center">
          {title && <h1 className="text-5xl md:text-7xl font-header text-theme-text uppercase italic tracking-tighter">{title}</h1>}
          {subtitle && <p className="text-brand-gold font-header uppercase tracking-[0.4em] text-sm mt-4 font-light">{subtitle}</p>}
        </div>
      )}

      <div className="max-w-7xl mx-auto">
        {isLoading ? (
          <div className="text-center py-20">
            <div className="inline-block animate-spin rounded-full h-8 w-8 border-t-2 border-brand-gold mb-4"></div>
            <p className="text-theme-muted/65 font-header uppercase tracking-widest">Loading Media...</p>
          </div>
        ) : failed ? (
          <div className="text-center py-12 border border-dashed border-destructive/30 rounded-3xl bg-destructive/5 px-6 max-w-2xl mx-auto">
            <p className="text-destructive font-header text-2xl uppercase tracking-widest mb-2">The videos could not be loaded</p>
            <p className="text-sm text-theme-muted uppercase tracking-widest">Please try again later.</p>
          </div>
        ) : videos.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            {videos.map((video) => {
              const added = video.createdAt ? new Date(video.createdAt) : null;
              return (
                <div key={video.key} className="group bg-theme-card/50 border border-theme-text/5 rounded-[32px] overflow-hidden hover:border-brand-gold/30 transition-all duration-500 flex flex-col">
                  <div className="p-6">
                    {added && !isNaN(added.getTime()) && (
                      <p className="text-brand-gold font-header text-sm tracking-widest mb-2 uppercase">
                        {added.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                      </p>
                    )}
                    <h2 className="text-2xl font-header text-theme-text uppercase tracking-tight group-hover:text-brand-gold transition-colors truncate">{video.title}</h2>
                  </div>
                  <div className="bg-theme-ink aspect-video w-full">
                    <iframe
                      src={`https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(video.url)}&show_text=false&width=500`}
                      title={video.title}
                      width="100%"
                      height="100%"
                      style={{ border: 'none', overflow: 'hidden' }}
                      scrolling="no"
                      allowFullScreen={true}
                      className="w-full h-full"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-20 border border-dashed border-theme-text/10 rounded-[40px] max-w-2xl mx-auto">
            <p className="text-theme-muted/65 font-header uppercase tracking-widest text-xl">No videos found.</p>
            <p className="text-xs text-theme-muted/45 uppercase mt-4 tracking-widest">Check back soon for new performance footage.</p>
          </div>
        )}
      </div>
    </div>
  );
}

export function createVideosBlock(loadVideos: LoadVideos): ComponentConfig<VideosProps> {
  return {
    label: 'Videos V1',
    fields: {
      title: { type: 'text', label: 'Title (optional)' },
      subtitle: { type: 'text', label: 'Subtitle (optional)' },
    },
    defaultProps: { title: '', subtitle: '' },
    render: ({ title, subtitle }) => <VideosSection title={title} subtitle={subtitle} loadVideos={loadVideos} />,
  };
}
