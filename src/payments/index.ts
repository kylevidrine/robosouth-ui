// The shared Payments page (Stripe Connect and Square) and Sales tax page (Stripe Tax). Imported as '@robosouth/ui/payments'. Kept in its own folder, apart from the
// frame entry, because it needs the Stripe packages (@stripe/connect-js and @stripe/react-connect-js), which an app that does
// not take payments does not install.
export { PaymentsPage, RecentPayments } from './PaymentsPage';
export { PaymentSettingsCard } from './PaymentSettingsCard';
export type { PaymentsApi, PaymentsStatus, PaymentsSummary, PaymentProvider, PaymentMode } from './PaymentsPage';
export { StripeConnectSection } from './StripeConnectSection';
export { StripeConnectToggle } from './StripeConnectToggle';
export { SalesTaxPage } from './SalesTaxPage';
export type { SalesTaxApi } from './SalesTaxPage';
