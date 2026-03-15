import { BillingHistory } from '@/components/pages/_app/settings/tab-billing/billing-history';
import { SubscriptionPlans } from '@/components/pages/_app/settings/tab-billing/subscription-plans';
import { Separator } from '@/components/ui/separator';
import { useBilling } from '@/hooks/pages/_app/settings/billing';

interface TabBillingProps {
  showInitialSkeleton?: boolean;
}

export function TabBilling(props: TabBillingProps) {
  const billing = useBilling();

  return (
    <div className="flex flex-col pt-4 gap-4 md:gap-6 h-full min-h-0">
      <div className="shrink-0">
        <SubscriptionPlans
          billing={billing}
          showInitialSkeleton={props.showInitialSkeleton}
        />
      </div>
      <Separator />
      <div className="md:flex-1 md:min-h-0">
        <BillingHistory
          billing={billing}
          showInitialSkeleton={props.showInitialSkeleton}
        />
      </div>
    </div>
  );
}
