// The saved customers a site's shipping blocks work with: the Shipping label block picks from them
// (CustomerPicker.tsx) and the Customer list block edits them (CustomerList.tsx).
export interface Customer {
  id: string;
  name: string;
  street1: string;
  street2: string;
  city: string;
  state: string;
  zip: string;
  email: string;
}

export interface CustomerBook {
  list: () => Promise<Customer[]>;
  // Throws with the message to show when the change is refused.
  save: (customer: Customer) => Promise<void>;
  remove: (id: string) => Promise<void>;
  // The addresses of the customer list page and of the label page.
  listPage: string;
  labelPage: string;
}

export function searchCustomers(customers: Customer[], words: string) {
  const terms = words.toLowerCase().split(/\s+/).filter(Boolean);
  return customers.filter((c) => {
    const text = `${c.name} ${c.street1} ${c.street2} ${c.city} ${c.state} ${c.zip} ${c.email}`.toLowerCase();
    return terms.every((t) => text.includes(t));
  });
}

export const addressLine = (c: Customer) => `${[c.street1, c.street2].filter(Boolean).join(' ')}, ${c.city}, ${c.state} ${c.zip}`;
