// The owner's Print screen (/edit?part=print): make and print a shipping label, with the saved customers reached from
// inside it (the adapter's customers.labelPage and listPage are the two addresses of this screen). Same on phone and
// desktop: one column, the same frame as the Orders screen. The form and the customer list are the Shipping label and
// Customer list blocks' own views, so labels come out the same. Takes the site's adapter; its own entry
// ('@robosouth/ui/print') so sites without it do not need its components. Stock shadcn Button, plus what the two views use.
import { Button } from '@/components/ui/button';
import { ShippingLabelView, type ShippingAdapter } from '../blocks/ShippingLabel';
import { CustomerListView } from '../blocks/CustomerList';

export function PrintPage({ shipping, view, onBack }: { shipping: ShippingAdapter; view: 'labels' | 'customers'; onBack: () => void }) {
  return (
    <div className="min-h-dvh bg-background text-foreground flex justify-center px-4 py-10">
      <div className="w-full max-w-5xl flex flex-col gap-4">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-2xl font-bold">Print</h1>
          <Button variant="outline" size="sm" onClick={onBack}>Back to pages</Button>
        </div>
        {view === 'customers' && shipping.customers
          ? <CustomerListView title="Customers" adapter={shipping} isEditing={false} />
          : <ShippingLabelView title="Make a shipping label" buttonText="Get prices" adapter={shipping} isEditing={false} />}
      </div>
    </div>
  );
}
