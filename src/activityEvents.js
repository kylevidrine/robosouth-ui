// The site activity log's events and the words the Logs screen shows for them. Plain JavaScript because the site's server
// (activityLog.js) and the browser both read it. BROWSER_EVENTS are the only ones the public address accepts; the rest are
// written by the server itself.
export const BROWSER_EVENTS = {
  visit: 'Visited the site',
  page_view: 'Viewed a page',
  option_picked: 'Picked a size or color',
  add_to_cart: 'Added to cart',
  cart_change: 'Changed the cart',
  cart_open: 'Opened the cart',
  delivery_chosen: 'Chose ship or pickup',
  checkout_tapped: 'Tapped checkout',
  error_shown: 'Saw an error',
  thank_you: 'Reached the thank-you page',
};

export const EVENT_NAMES = {
  ...BROWSER_EVENTS,
  sent_to_payment: 'Sent to the payment page',
  paid: 'Paid',
};
