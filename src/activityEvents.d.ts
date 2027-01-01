// Types for activityEvents.js.
export const BROWSER_EVENTS: {
  visit: string; page_view: string; option_picked: string; add_to_cart: string; cart_change: string; cart_open: string;
  delivery_chosen: string; checkout_tapped: string; error_shown: string; thank_you: string;
};
export const EVENT_NAMES: Record<string, string>;
export type BrowserEvent = keyof typeof BROWSER_EVENTS;
