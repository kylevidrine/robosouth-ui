// Shared date picker: a full-width outline button showing the chosen day (or the placeholder wording) that opens a
// calendar in a popover. Same on phone and desktop. The value is a YYYY-MM-DD string. Stock shadcn Button, Calendar
// and Popover (the app needs all three installed).
import { CalendarIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

const dayString = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parseDay = (s: string) => (s ? new Date(`${s}T12:00:00`) : undefined);

export function DateField({ value, onChange, label, placeholder = 'Choose a date' }: {
  value: string;
  onChange: (v: string) => void;
  label: string;
  placeholder?: string;
}) {
  return (
    <Popover>
      <PopoverTrigger render={<Button type="button" variant="outline" className="w-full justify-start font-normal" aria-label={label} />}>
        <CalendarIcon />
        {value ? parseDay(value)?.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : placeholder}
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0">
        <Calendar mode="single" selected={parseDay(value)} onSelect={(d) => d && onChange(dayString(d))} />
      </PopoverContent>
    </Popover>
  );
}
