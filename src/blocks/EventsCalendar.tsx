// The "Events calendar" block: one calendar written once, with two views the owner picks in the editor.
// "list": one card per upcoming event. "month": a month grid with Month / Week / Day buttons.
// The site supplies only its events (fetched live, never saved in the page), which view a block shows when the
// page has not picked one, and the list card style. Colors and the heading font come from the site's theme.
import { useEffect, useState } from 'react';
import type { ComponentConfig } from '@puckeditor/core';

export type CalendarEvent = {
  id: number | string;
  startDate: string;
  endDate?: string;
  venue: string;
  city?: string;
  state?: string;
  // Shown on month, week and day cards; leave out for a single-act site.
  artist?: string;
  // Shows a "Full Band" tag on the list card.
  fullBand?: boolean;
};

export type LoadEvents = () => Promise<CalendarEvent[]>;
export type CalendarView = 'list' | 'month';
export type EventListStyle = 'rounded' | 'sharp';
export type EventsSource = { load: LoadEvents; defaultView: CalendarView; listStyle?: EventListStyle };
export type CalendarProps = { title: string; view?: CalendarView };

const LIST_STYLES = {
  rounded: {
    card: 'group relative bg-white/5 border border-white/5 hover:border-brand-gold/50 p-10 flex flex-col items-center justify-center text-center transition-all duration-500 rounded-[32px]',
    date: 'block text-brand-gold font-header text-3xl tracking-tighter mb-2',
    venue: 'text-4xl font-header text-stone-100 uppercase tracking-tight group-hover:text-white transition-colors',
    city: 'text-brand-gold text-lg mt-1 uppercase tracking-widest',
    bar: 'top-1/2 -translate-y-1/2 w-1 h-16 bg-brand-gold/20 group-hover:bg-brand-gold transition-colors rounded-full',
    empty: 'text-center py-20 border border-dashed border-white/10 rounded-[40px]',
  },
  sharp: {
    card: 'group relative bg-white/5 border border-white/5 hover:border-brand-gold/50 p-8 flex flex-col items-center justify-center text-center transition-all duration-300 rounded-lg',
    date: 'block text-brand-red font-header text-3xl tracking-tighter mb-2',
    venue: 'text-4xl font-header text-ice-white uppercase tracking-tight group-hover:text-brand-gold transition-colors',
    city: 'text-sm text-brand-red uppercase tracking-widest mt-1',
    bar: 'top-1/2 -translate-y-1/2 w-1 h-12 bg-brand-red/20 group-hover:bg-brand-gold transition-colors',
    empty: 'text-center py-20 border border-dashed border-white/10 rounded-lg',
  },
};

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const ZONE = 'America/Chicago';

const time = (iso: string) => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: ZONE });

function listDateTime(event: CalendarEvent) {
  if (!event.startDate) return 'TBA';
  const start = new Date(event.startDate).toLocaleString('en-US', {
    month: 'long', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true, timeZone: ZONE,
  });
  if (!event.endDate || event.endDate === event.startDate) return start;
  return `${start} - ${time(event.endDate)}`;
}

function cardDateTime(iso: string, endIso?: string) {
  const date = new Date(iso).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: ZONE });
  if (!endIso || endIso === iso) return `${date} at ${time(iso)}`;
  return `${date} from ${time(iso)} to ${time(endIso)}`;
}

function isSameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

function startOfWeek(d: Date) {
  const c = new Date(d);
  c.setDate(c.getDate() - c.getDay());
  c.setHours(0, 0, 0, 0);
  return c;
}

function addDays(d: Date, n: number) {
  const c = new Date(d);
  c.setDate(c.getDate() + n);
  return c;
}

function useEvents(load: LoadEvents) {
  const [state, setState] = useState<{ events: CalendarEvent[]; isLoading: boolean; error: string | null }>({ events: [], isLoading: true, error: null });
  useEffect(() => {
    load()
      .then((events) => setState({ events, isLoading: false, error: null }))
      .catch((err) => {
        console.error('[Events calendar]', err);
        setState({ events: [], isLoading: false, error: err.message || 'Failed to load events.' });
      });
  }, [load]);
  return state;
}

function Title({ title, space }: { title: string; space: string }) {
  if (!title) return null;
  return <h1 className={`text-5xl md:text-7xl font-header text-stone-50 uppercase ${space} text-center tracking-tighter italic`}>{title}</h1>;
}

function Loading() {
  return (
    <div className="text-center py-20">
      <div className="inline-block animate-spin rounded-full h-8 w-8 border-t-2 border-brand-gold mb-4" />
      <p className="text-stone-500 font-header uppercase tracking-widest">Accessing Schedule...</p>
    </div>
  );
}

function LoadError({ error }: { error: string }) {
  return (
    <div className="text-center py-12 border border-dashed border-red-500/30 rounded-3xl bg-red-500/5 px-6">
      <div className="inline-block p-3 rounded-full bg-red-500/10 mb-4">
        <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
      </div>
      <p className="text-red-500 font-header text-2xl uppercase tracking-widest mb-2">Sync Connectivity Error</p>
      <p className="text-sm text-stone-400 uppercase tracking-widest">Details: {error}</p>
    </div>
  );
}

function ListView({ title, load, listStyle }: { title: string; load: LoadEvents; listStyle: EventListStyle }) {
  const { events, isLoading, error } = useEvents(load);
  const look = LIST_STYLES[listStyle];
  return (
    <div className="animate-fade-in">
      <Title title={title} space="mb-12" />
      <div className="max-w-3xl mx-auto space-y-6">
        {isLoading ? (
          <Loading />
        ) : error ? (
          <LoadError error={error} />
        ) : events.length > 0 ? (
          events.map((event) => (
            <div key={event.id} className={look.card}>
              <div className="mb-0">
                <span className={look.date}>{listDateTime(event)}</span>
                <h2 className={look.venue}>{event.venue}</h2>
                {event.city && <p className={look.city}>{event.city}{event.state ? `, ${event.state}` : ''}</p>}
                {event.fullBand && (
                  <span className="absolute top-4 right-4 px-3 py-1 bg-brand-gold/10 border border-brand-gold/30 text-brand-gold text-xs font-header uppercase tracking-widest rounded-full">
                    Full Band
                  </span>
                )}
              </div>
              <div className={`absolute left-0 ${look.bar}`} />
              <div className={`absolute right-0 ${look.bar}`} />
            </div>
          ))
        ) : (
          <div className={look.empty}>
            <p className="text-stone-500 font-header uppercase tracking-widest text-xl">No upcoming dates at this moment.</p>
            <p className="text-xs text-stone-600 uppercase mt-4 tracking-widest">Check back soon for the next session.</p>
          </div>
        )}
      </div>
    </div>
  );
}

function EventCard({ event }: { event: CalendarEvent }) {
  const outOfState = event.state && event.state.toUpperCase() !== 'LA' && event.state.toLowerCase() !== 'louisiana';
  return (
    <div className="group relative bg-white/5 border border-white/5 hover:border-brand-gold/50 p-8 flex flex-col items-center justify-center text-center transition-all duration-500 rounded-[32px]">
      <span className="block text-brand-gold font-header text-2xl tracking-tighter mb-1">{cardDateTime(event.startDate, event.endDate)}</span>
      {event.artist && <h2 className="text-3xl font-header text-stone-100 uppercase tracking-tight group-hover:text-white transition-colors">{event.artist}</h2>}
      <h3 className="text-2xl font-header text-stone-100 uppercase tracking-tight group-hover:text-white transition-colors">{event.venue}</h3>
      {event.city && <p className="text-brand-gold text-base mt-1 uppercase tracking-widest">{event.city}{outOfState ? `, ${event.state}` : ''}</p>}
      <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-12 bg-brand-gold/20 group-hover:bg-brand-gold transition-colors rounded-full" />
      <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1 h-12 bg-brand-gold/20 group-hover:bg-brand-gold transition-colors rounded-full" />
    </div>
  );
}

function MonthView({ title, load }: { title: string; load: LoadEvents }) {
  const { events, isLoading, error } = useEvents(load);
  const [view, setView] = useState<'month' | 'week' | 'day'>('month');
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [currentDate, setCurrentDate] = useState<Date>(new Date(today));

  function navigate(dir: 1 | -1) {
    setCurrentDate((prev) => {
      const d = new Date(prev);
      if (view === 'month') d.setMonth(d.getMonth() + dir);
      else if (view === 'week') d.setDate(d.getDate() + dir * 7);
      else d.setDate(d.getDate() + dir);
      return d;
    });
  }

  function navLabel() {
    if (view === 'month') return currentDate.toLocaleString('en-US', { month: 'long', year: 'numeric' });
    if (view === 'week') {
      const ws = startOfWeek(currentDate);
      const we = addDays(ws, 6);
      return `${ws.toLocaleString('en-US', { month: 'short', day: 'numeric' })} – ${we.toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`;
    }
    return currentDate.toLocaleString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  }

  const eventsOnDay = (d: Date) => events.filter((e) => isSameDay(new Date(e.startDate), d));

  function renderMonth() {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: (Date | null)[] = [];
    for (let i = 0; i < firstDay; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));
    while (cells.length % 7 !== 0) cells.push(null);

    return (
      <div className="overflow-x-auto">
        <div className="min-w-[560px]">
          <div className="grid grid-cols-7 mb-1">
            {DAYS.map((d) => (
              <div key={d} className="text-center text-xs font-header uppercase tracking-widest text-stone-500 py-2">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {cells.map((cell, i) => {
              if (!cell) return <div key={`empty-${i}`} className="min-h-[80px] rounded-xl" />;
              const isToday = isSameDay(cell, today);
              return (
                <div
                  key={cell.toISOString()}
                  onClick={() => { setCurrentDate(new Date(cell)); setView('day'); }}
                  className={`min-h-[80px] bg-white/5 border rounded-xl p-1 cursor-pointer transition-colors hover:bg-white/10 ${isToday ? 'border-brand-gold/50' : 'border-white/5'}`}
                >
                  <span className={`block text-xs font-header mb-1 ${isToday ? 'text-brand-gold font-bold' : 'text-stone-400'}`}>
                    {cell.getDate()}
                  </span>
                  <div className="flex flex-col gap-0.5">
                    {eventsOnDay(cell).map((e) => (
                      <div key={e.id} className="bg-brand-gold/20 text-brand-gold text-[10px] px-1.5 py-0.5 rounded truncate leading-tight">
                        {e.venue}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  function renderWeek() {
    const ws = startOfWeek(currentDate);
    const days = Array.from({ length: 7 }, (_, i) => addDays(ws, i));
    return (
      <div className="flex flex-col gap-4">
        {days.map((day) => {
          const dayEvents = eventsOnDay(day);
          const isToday = isSameDay(day, today);
          return (
            <div key={day.toISOString()}>
              <div
                className={`text-sm font-header uppercase tracking-widest mb-2 cursor-pointer hover:text-brand-gold transition-colors ${isToday ? 'text-brand-gold' : 'text-stone-400'}`}
                onClick={() => { setCurrentDate(new Date(day)); setView('day'); }}
              >
                {day.toLocaleString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
              </div>
              {dayEvents.length > 0 ? (
                <div className="flex flex-col gap-3">
                  {dayEvents.map((e) => <EventCard key={e.id} event={e} />)}
                </div>
              ) : (
                <p className="text-xs text-stone-600 uppercase tracking-widest pl-1">No shows</p>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  function renderDay() {
    const dayEvents = eventsOnDay(currentDate);
    return dayEvents.length > 0 ? (
      <div className="flex flex-col gap-4">{dayEvents.map((e) => <EventCard key={e.id} event={e} />)}</div>
    ) : (
      <div className="text-center py-16 border border-dashed border-white/10 rounded-[40px]">
        <p className="text-stone-500 font-header uppercase tracking-widest text-lg">No shows this day.</p>
      </div>
    );
  }

  const arrow = 'text-stone-400 hover:text-brand-gold transition-colors p-2 rounded-lg hover:bg-white/5';

  return (
    <div className="animate-fade-in">
      <Title title={title} space="mb-8" />

      <div className="flex justify-center gap-2 mb-6">
        {(['month', 'week', 'day'] as const).map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => setView(v)}
            className={`px-4 py-1.5 text-sm font-header uppercase tracking-widest border rounded-full transition-colors ${
              view === v ? 'border-brand-gold text-brand-gold' : 'border-white/10 text-stone-400 hover:border-white/30 hover:text-stone-200'
            }`}
          >
            {v}
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between mb-6 max-w-3xl mx-auto">
        <button type="button" onClick={() => navigate(-1)} className={arrow} aria-label="Previous">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>
        <span className="font-header text-stone-200 text-lg tracking-tight">{navLabel()}</span>
        <button type="button" onClick={() => navigate(1)} className={arrow} aria-label="Next">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      {isLoading ? (
        <Loading />
      ) : error ? (
        <LoadError error={error} />
      ) : (
        <div className="max-w-3xl mx-auto">
          {view === 'month' && renderMonth()}
          {view === 'week' && renderWeek()}
          {view === 'day' && renderDay()}
        </div>
      )}
    </div>
  );
}

export function createCalendarBlock({ load, defaultView, listStyle = 'rounded' }: EventsSource): ComponentConfig<CalendarProps> {
  return {
    label: 'Events calendar V1',
    fields: {
      title: { type: 'text', label: 'Title above the calendar (optional)' },
      view: { type: 'radio', label: 'View', options: [{ label: 'List', value: 'list' }, { label: 'Month', value: 'month' }] },
    },
    defaultProps: { title: '', view: defaultView },
    // A page saved before the View choice existed has no value and keeps the site's own view.
    render: ({ title, view }) => (
      (view ?? defaultView) === 'month'
        ? <MonthView title={title} load={load} />
        : <ListView title={title} load={load} listStyle={listStyle} />
    ),
  };
}
