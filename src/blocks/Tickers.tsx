// The two scrolling bars. Their words are never saved in the page: the site passes a function returning today's
// message ('' shows nothing). The scrolling motion is in site-colors.css.
import { useEffect, useState } from 'react';
import type { ComponentConfig } from '@puckeditor/core';
import { NotConnected } from './NotConnected';

export type LoadMessage = () => Promise<string>;
type NoProps = Record<string, never>;

// The loaders for a site whose server uses the shared ticker routes (tickers.js): its own saved message, as saved.
async function savedMessage(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error('The message could not be loaded.');
  const data = await res.json();
  return typeof data.message === 'string' ? data.message.trim() : '';
}
export const siteBirthdayMessage: LoadMessage = () => savedMessage('/api/birthday-ticker');
export const siteAlertMessage: LoadMessage = () => savedMessage('/api/alert-ticker');

function BirthdayBar({ load, editing }: { load: LoadMessage; editing: boolean }) {
  // null until the first answer, so the editor note does not flash while loading.
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    load().then((text) => { if (live) setMessage(text); }).catch(() => { if (live) setMessage(''); });
    return () => { live = false; };
  }, [load]);

  if (message === null) return null;
  if (!message) return <NotConnected editing={editing} text="Birthday ticker V1: there is no message yet." />;
  return (
    <div className="bg-gradient-to-r from-purple-900 via-purple-800 to-purple-900 border-b-2 border-brand-gold px-4 py-3 overflow-hidden relative z-10 rounded-lg">
      <div className="inline-block whitespace-nowrap animate-scroll text-brand-gold font-semibold text-lg">
        {message} • {message} •
      </div>
    </div>
  );
}

// Red gradient, yellow top and bottom lines, white text with a warning sign; re-checked every 2 minutes.
function AlertBar({ load, editing, sample }: { load: LoadMessage; editing: boolean; sample?: string }) {
  const [message, setMessage] = useState<string | null>(null);
  const showSample = editing && !!sample;

  useEffect(() => {
    if (showSample) return;
    const check = () => load().then(setMessage).catch(() => setMessage((last) => last ?? ''));
    check();
    const timer = setInterval(check, 120000);
    return () => clearInterval(timer);
  }, [showSample, load]);

  const text = showSample ? sample : message;
  if (text === null) return null;
  if (!text) return <NotConnected editing={editing} text="Alert ticker V1: there is no message yet." />;
  return (
    <div
      className="relative overflow-hidden py-3 text-white border-y-2"
      style={{ background: 'linear-gradient(90deg, #d32f2f 0%, #f44336 100%)', borderColor: '#ffeb3b' }}
    >
      <div className="inline-block whitespace-nowrap animate-alert-scroll text-lg font-semibold pl-[100%]">{'⚠️ ' + text}</div>
    </div>
  );
}

export function createBirthdayTickerBlock(load?: LoadMessage): ComponentConfig<NoProps> {
  return {
    label: 'Birthday ticker V1',
    fields: {},
    render: ({ puck }) => load
      ? <BirthdayBar load={load} editing={puck.isEditing} />
      : <NotConnected editing={puck.isEditing} text="Birthday ticker V1: this site has no birthday message connected yet." />,
  };
}

// sample: words the editor shows in place of the live alert, for a site that wants to see the bar while editing.
export function createAlertTickerBlock(load?: LoadMessage, sample?: string): ComponentConfig<NoProps> {
  return {
    label: 'Alert ticker V1',
    fields: {},
    render: ({ puck }) => load
      ? <AlertBar load={load} editing={puck.isEditing} sample={sample} />
      : <NotConnected editing={puck.isEditing} text="Alert ticker V1: this site has no alert message connected yet." />,
  };
}
