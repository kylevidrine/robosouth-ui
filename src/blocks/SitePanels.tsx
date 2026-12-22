// "Live podcast" and "Settings" blocks. Each shows a panel the site passes in (its own player and chat, its own account
// details), so the panel is written once and behaves the same on its page and in the block. Offered on every site.
import type { ComponentType } from 'react';
import type { ComponentConfig } from '@puckeditor/core';
import { NotConnected } from './NotConnected';

function createPanelBlock(label: string, Panel: ComponentType | undefined, missing: string, editorNote?: string): ComponentConfig<Record<string, never>> {
  return {
    label,
    fields: {},
    render: ({ puck }) => {
      if (!Panel) return <NotConnected editing={puck.isEditing} text={`${label}: ${missing}`} />;
      // Some panels open live connections, so the editor shows a note in their place.
      if (puck.isEditing && editorNote) return <NotConnected editing text={`${label}: ${editorNote}`} />;
      return <div className="site-colors w-full"><Panel /></div>;
    },
  };
}

export const createLivePodcastBlock = (Panel?: ComponentType) =>
  createPanelBlock('Live podcast V1', Panel, 'this site has no live stream connected yet.', 'the stream and chat show on the published page.');

export const createSettingsBlock = (Panel?: ComponentType) =>
  createPanelBlock('Settings V1', Panel, 'this site has no account settings connected yet.');
