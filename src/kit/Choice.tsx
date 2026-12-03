// Shared simple drop-down: a label (read by screen readers), the current value and a list of value/label pairs. Full
// width of its box, so it fits a phone column and a desktop form alike. Stock shadcn Select.
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export interface ChoiceOption {
  value: string;
  label: string;
}

export function Choice({ label, value, onChange, options, placeholder }: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: readonly ChoiceOption[];
  placeholder?: string;
}) {
  return (
    <Select value={value} onValueChange={(v) => v !== null && onChange(String(v))}>
      <SelectTrigger aria-label={label} size="sm" className="w-full min-w-0">
        <SelectValue placeholder={placeholder}>{(v: string) => options.find((o) => o.value === v)?.label ?? placeholder ?? ''}</SelectValue>
      </SelectTrigger>
      <SelectContent>
        {options.map((o) => (
          <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
