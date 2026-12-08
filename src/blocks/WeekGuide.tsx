// The "Weekly events guide" block: this week (Monday to Sunday, Central time), one box per day, then a notes box.
// The block holds only the wording; the events are never saved in the page: the site passes its loader.
import { useEffect, useState, type ReactNode } from 'react';
import type { ComponentConfig } from '@puckeditor/core';
import { NotConnected } from './NotConnected';

export type WeekGig = { id: number | string; artist?: string; venue: string; startDate: string; endDate?: string; city?: string; state?: string };
export type LoadWeekGigs = (fromIso: string, toIso: string) => Promise<WeekGig[]>;
// notes is the notes box's formatted text (bold, lists, links), already turned into page content by the editor.
export type WeekGuideProps = { title: string; notesHeading: string; notesHighlight: string; notes: ReactNode };

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const ZONE = 'America/Chicago';

function getWeekRange() {
  // Anchor "now" to the Central-time wall clock so the week is computed in Central regardless of the browser's timezone.
  const now = new Date(new Date().toLocaleString('en-US', { timeZone: ZONE }));
  const day = now.getDay();
  const monday = new Date(now);
  monday.setDate(now.getDate() + (day === 0 ? -6 : 1 - day));
  monday.setHours(0, 0, 0, 0);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  sunday.setHours(23, 59, 59, 999);
  return { monday, sunday };
}

const centralDateKey = (iso: string) => new Date(iso).toLocaleDateString('en-CA', { timeZone: ZONE });
const cellDateKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const formatTime = (iso: string) => (iso ? new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: ZONE }) : '');
const formatDayHeader = (d: Date) => d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).toUpperCase();

function gigLine(g: WeekGig) {
  const isLA = g.state && (g.state.toUpperCase() === 'LA' || g.state.toLowerCase() === 'louisiana');
  const location = g.city ? (!isLA && g.state ? `${g.city}, ${g.state}` : g.city) : '';
  const time = g.endDate && g.endDate !== g.startDate ? `${formatTime(g.startDate)} to ${formatTime(g.endDate)}` : formatTime(g.startDate);
  return [g.artist, g.venue, ...(location ? [location] : []), time].join(' • ');
}

function Week({ title, notesHeading, notesHighlight, notes, load }: WeekGuideProps & { load: LoadWeekGigs }) {
  const [gigs, setGigs] = useState<WeekGig[]>([]);
  const [loading, setLoading] = useState(true);
  const { monday, sunday } = getWeekRange();

  useEffect(() => {
    let live = true;
    load(monday.toISOString(), sunday.toISOString())
      .then((list) => { if (live) { setGigs(list); setLoading(false); } })
      .catch(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [load]);

  const days = DAYS.map((day, i) => {
    const date = new Date(monday);
    date.setDate(monday.getDate() + i);
    const key = cellDateKey(date);
    return { day, date, gigs: gigs.filter((g) => centralDateKey(g.startDate) === key) };
  });

  return (
    <div id="flyer-container" className="animate-fade-in">
      {title && <h1 className="text-4xl md:text-5xl font-header text-brand-gold text-center mb-10 uppercase tracking-tight">{title}</h1>}

      {loading ? (
        <div className="text-center py-20">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-t-2 border-brand-gold mb-4"></div>
          <p className="text-stone-500 font-header uppercase tracking-widest">Loading...</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {days.map(({ day, date, gigs: dayGigs }) => (
            <div key={day} className="bg-white/5 border border-white/10 rounded-2xl p-5">
              <h2 className="text-brand-gold font-header font-bold text-base tracking-wider mb-2">{formatDayHeader(date)}</h2>
              <hr className="border-brand-gold/50 mb-3" />
              {dayGigs.length === 0 ? (
                <p className="text-stone-600 text-sm">&nbsp;</p>
              ) : (
                dayGigs.map((g) => <p key={g.id} className="text-stone-200 text-base mb-1">{gigLine(g)}</p>)
              )}
            </div>
          ))}

          {(notesHeading || notesHighlight || notes) && (
            <div className="bg-white/5 border border-white/10 rounded-2xl p-5">
              {notesHeading && (
                <>
                  <h2 className="text-brand-gold font-header font-bold text-sm tracking-wider mb-2">{notesHeading}</h2>
                  <hr className="border-brand-gold/50 mb-3" />
                </>
              )}
              {notesHighlight && <p className="text-brand-gold font-bold text-base mb-3">{notesHighlight}</p>}
              <div className="text-stone-200 text-sm [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:space-y-2 [&_ul]:list-disc [&_ul]:pl-4 [&_ul]:mt-1 [&_ul]:space-y-1 [&_.rich-text>p]:mt-3 [&_a]:text-brand-gold [&_a:hover]:underline">
                {notes}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function createWeekGuideBlock(load?: LoadWeekGigs): ComponentConfig<WeekGuideProps> {
  return {
    label: 'Weekly events guide V1',
    fields: {
      title: { type: 'text', label: 'Title above the week (optional)' },
      notesHeading: { type: 'text', label: 'Notes box heading' },
      notesHighlight: { type: 'textarea', label: 'Notes box first line (highlighted)' },
      // Links open in the same tab, like the site's own links.
      notes: { type: 'richtext', label: 'Notes box text', options: { link: { HTMLAttributes: { target: null, rel: null } } } },
    },
    defaultProps: { title: '', notesHeading: '', notesHighlight: '', notes: '' },
    render: ({ title, notesHeading, notesHighlight, notes, puck }) => load
      ? <Week title={title} notesHeading={notesHeading} notesHighlight={notesHighlight} notes={notes} load={load} />
      : <NotConnected editing={puck.isEditing} text="Weekly events guide V1: this site has no events list connected yet." />,
  };
}
