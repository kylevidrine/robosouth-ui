// The plans an app sells, each with its price, billing interval and its own buy button, then the features every plan
// includes. Phone: the plans are stacked. Desktop: side by side. Prices and features come from the app (never from here);
// a plan with no price shows just its name and button.
// Stock shadcn components: Card, Button.
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export type Plan = {
  id: string;
  name: string;
  // Already formatted, for example from formatPlanPrice.
  price?: string;
  interval?: string;
  features?: string[];
  buyLabel: string;
};

export type PlanListProps = {
  plans: Plan[];
  // Leave out to show the plans without buy buttons (buying switched off).
  onBuy?: (id: string) => void;
  busy?: boolean;
  featuresTitle?: string;
  features?: string[];
};

// amount is in the currency's smallest unit, as Stripe sends it (cents for dollars).
export function formatPlanPrice(amount: number, currency: string): string {
  const format = new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.toUpperCase() });
  const digits = format.resolvedOptions().maximumFractionDigits ?? 2;
  return format.format(amount / 10 ** digits);
}

export function formatPlanInterval(interval: string, count = 1): string {
  if (!interval) return '';
  return count === 1 ? `per ${interval}` : `every ${count} ${interval}s`;
}

function Features({ items }: { items: string[] }) {
  return (
    <ul className="list-disc pl-5 text-left text-sm text-muted-foreground">
      {items.map((f) => <li key={f}>{f}</li>)}
    </ul>
  );
}

export function PlanList({ plans, onBuy, busy, featuresTitle = 'Every plan includes', features }: PlanListProps) {
  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex w-full flex-col gap-3 md:flex-row md:items-stretch">
        {plans.map((plan) => (
          <Card key={plan.id} className="w-full md:flex-1">
            <CardHeader>
              <CardTitle className="text-center">{plan.name}</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col items-center gap-3">
              {plan.price && (
                <p className="text-center">
                  <span className="text-2xl font-bold">{plan.price}</span>
                  {plan.interval && <span className="block text-sm text-muted-foreground">{plan.interval}</span>}
                </p>
              )}
              {plan.features && plan.features.length > 0 && <Features items={plan.features} />}
              {onBuy && (
                <Button type="button" size="lg" className="mt-auto h-12 w-full whitespace-normal font-bold" disabled={busy} onClick={() => onBuy(plan.id)}>
                  {plan.buyLabel}
                </Button>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
      {features && features.length > 0 && (
        <div className="flex flex-col items-center gap-1">
          <p className="text-sm font-medium">{featuresTitle}</p>
          <Features items={features} />
        </div>
      )}
    </div>
  );
}
