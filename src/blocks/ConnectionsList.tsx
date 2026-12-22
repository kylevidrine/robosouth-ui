// "Connections list" block: the signed-in person's connected accounts. The cards and their connect / disconnect logic
// belong to the site, which passes them in; this block only places them. In the editor they cannot be clicked, so
// nothing can be connected or disconnected from the page canvas.
import type { ComponentType } from 'react';
import type { ComponentConfig } from '@puckeditor/core';
import { NotConnected } from './NotConnected';

export type ConnectionsSource = { List: ComponentType };

export function createConnectionsListBlock(source?: ConnectionsSource): ComponentConfig<Record<string, never>> {
  return {
    label: 'Connections list V1',
    fields: {},
    render: ({ puck }) => {
      if (!source) return <NotConnected editing={puck.isEditing} text="Connections list V1: this site has no connections connected yet." />;
      const { List } = source;
      return <div className="site-colors w-full" inert={puck.isEditing}><List /></div>;
    },
  };
}
