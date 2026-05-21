import { BillingHistory } from '@/components/pages/_app/settings/tab-billing/billing-history';
import { SubscriptionPlans } from '@/components/pages/_app/settings/tab-billing/subscription-plans';
import { Separator } from '@/components/ui/separator';
import type { BillingHook } from '@/hooks/pages/_app/settings/billing';

interface TabBillingProps {
  billing: BillingHook;
}

export function TabBilling(props: TabBillingProps) {
  return (
    <div className="flex flex-col pt-4 gap-4 md:gap-6 md:h-full md:min-h-0">
      <div className="shrink-0">
        <SubscriptionPlans billing={props.billing} />
      </div>
      <Separator />
      <div className="md:flex-1 md:min-h-0">
        <BillingHistory billing={props.billing} />
      </div>
    </div>
  );
}
