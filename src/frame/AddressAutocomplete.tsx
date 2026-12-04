// Street address box that suggests real addresses as the person types, and fills street, city, state and ZIP when one is chosen.
// Stock shadcn Combobox (same pattern as RemoteCombobox). The app supplies two functions that talk to its own server, so no key
// or fetching lives here. Typing without picking a suggestion still works: the typed text stays in the box.
// Phone and desktop: the list opens under the box at the box's width. Suggestions are requested 250 ms after typing stops.
import { useEffect, useRef, useState } from 'react';
import { Combobox, ComboboxContent, ComboboxEmpty, ComboboxInput, ComboboxItem, ComboboxList } from '@/components/ui/combobox';
import { newId } from '../kit/newId';

export type AddressSuggestion = { id: string; label: string };
export type AddressParts = { address_line1: string; city: string; state: string; zip: string; lat: number; lng: number };

const newSession = () => newId();

export function AddressAutocomplete({ value, onTextChange, onSelect, suggest, resolve, id, placeholder, disabled }: {
  value: string;
  onTextChange: (text: string) => void;
  onSelect: (address: AddressParts) => void;
  suggest: (input: string, sessionToken: string) => Promise<AddressSuggestion[]>;
  resolve: (placeId: string, sessionToken: string) => Promise<AddressParts>;
  id?: string; placeholder?: string; disabled?: boolean;
}) {
  const [items, setItems] = useState<AddressSuggestion[]>([]);
  const session = useRef(newSession());
  const picking = useRef(false);

  useEffect(() => {
    if (picking.current || value.trim().length < 3) { setItems([]); return; }
    let live = true;
    const t = setTimeout(() => {
      suggest(value.trim(), session.current).then((r) => { if (live) setItems(r); }).catch(() => { if (live) setItems([]); });
    }, 250);
    return () => { live = false; clearTimeout(t); };
  }, [value, suggest]);

  return (
    <Combobox
      items={items}
      value={null}
      inputValue={value}
      // Only real typing changes the Street field. The list's own clearing/filling on close or pick is ignored, so it never blanks the box.
      onInputValueChange={(v, details) => { if (details.reason === 'input-change') { picking.current = false; onTextChange(v); } }}
      onValueChange={(v) => {
        const item = v as AddressSuggestion | null;
        if (!item) return;
        picking.current = true;
        const token = session.current;
        session.current = newSession();
        setItems([]);
        // A suggestion without a street number and street (a city, business or area) fills nothing and leaves what was typed.
        resolve(item.id, token).then((a) => { if (a.address_line1) onSelect(a); else picking.current = false; }).catch(() => { picking.current = false; });
      }}
      itemToStringLabel={(i: AddressSuggestion) => i.label}
      isItemEqualToValue={(a: AddressSuggestion, b: AddressSuggestion) => a.id === b.id}
      filter={null}
      disabled={disabled}
    >
      <ComboboxInput id={id} placeholder={placeholder} disabled={disabled} showTrigger={false} autoComplete="off" className="w-full" />
      <ComboboxContent>
        <ComboboxEmpty>No matching addresses.</ComboboxEmpty>
        <ComboboxList>
          {(item: AddressSuggestion) => <ComboboxItem key={item.id} value={item}>{item.label}</ComboboxItem>}
        </ComboboxList>
      </ComboboxContent>
    </Combobox>
  );
}
