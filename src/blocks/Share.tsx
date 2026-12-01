// "Share" block for the website editor: a round share button that shows on phones only and opens the device's own share
// sheet with the site's address and the block's title. Same behavior as the original Dawn's Wellness Home button:
// it renders nothing on browsers without share support (mainly desktop), so no fallback is needed. Inside the editor
// it is always shown (on any screen width) so the owner can see and place it.
// Look: the website template's look like the other shared blocks (brand-gold, theme ink and text colors).
import { useEffect, useState } from 'react';
import type { ComponentConfig } from '@puckeditor/core';

export interface ShareProps {
  title: string;
}

function ShareButton({ title, isEditing }: ShareProps & { isEditing: boolean }) {
  const [supported, setSupported] = useState(false);
  useEffect(() => {
    setSupported(typeof navigator !== 'undefined' && 'share' in navigator);
  }, []);
  if (!supported && !isEditing) return null;
  return (
    <div className={isEditing ? 'flex justify-end mb-4' : 'md:hidden flex justify-end mb-4'}>
      <button
        type="button"
        onClick={() => {
          if (isEditing) return;
          navigator.share({ title, url: window.location.origin }).catch(() => {});
        }}
        aria-label="Share this site"
        className="flex items-center justify-center bg-brand-gold text-theme-ink rounded-full w-11 h-11 shadow-lg hover:bg-theme-text transition-all"
      >
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5">
          <path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7" />
          <polyline points="16 6 12 2 8 6" />
          <line x1="12" y1="2" x2="12" y2="15" />
        </svg>
      </button>
    </div>
  );
}

export const shareBlock: ComponentConfig<ShareProps> = {
  label: 'Share button (phones only)',
  fields: {
    title: { type: 'text', label: 'Title shown in the share sheet' },
  },
  defaultProps: { title: '' },
  render: ({ title, puck }) => <ShareButton title={title} isEditing={puck.isEditing} />,
};
