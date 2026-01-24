import { PlanCardCompact } from './plan-card-compact';
import { Skeleton } from '@/components/ui/skeleton';
import type { BillingHook } from '@/hooks/pages/_app/settings/billing';

interface SubscriptionPlansProps {
  billing: BillingHook;
}

export function SubscriptionPlans(props: SubscriptionPlansProps) {
  if (props.billing.isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-64 rounded-xl" />
        ))}
      </div>
    );
  }
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {props.billing.plans.map((plan) => (
        <PlanCardCompact
          key={plan.id}
          plan={plan}
          onUpgrade={props.billing.handleUpgrade}
          isUpgrading={props.billing.upgradingPlanId === plan.id}
        />
      ))}
    </div>
  );
}
