import { BillingHistory } from './billing-history';
import { SubscriptionPlans } from './subscription-plans';
import { Separator } from '@/components/ui/separator';
import { useBilling } from '@/hooks/pages/_app/settings/billing';

export function TabBilling() {
  const billing = useBilling();
  return (
    <div className="flex flex-col pt-4 gap-4 md:gap-6 md:h-full md:min-h-0">
      <div className="shrink-0">
        <SubscriptionPlans billing={billing} />
      </div>
      <Separator />
      <div className="md:flex-1 md:min-h-0">
        <BillingHistory billing={billing} />
      </div>
    </div>
  );
}
