import { PlanCardCompact } from './plan-card-compact';
import { Skeleton } from '@/components/ui/skeleton';
import type { BillingHook } from '@/hooks/pages/_app/settings/billing';

interface SubscriptionPlansProps {
  billing: BillingHook;
}

interface SubscriptionPlansComponentProps {
  props: SubscriptionPlansProps;
}

export function SubscriptionPlans(props: SubscriptionPlansComponentProps) {
  const plansProps = props.props;

  if (plansProps.billing.isLoading) {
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
      {plansProps.billing.plans.map((plan) => {
        const cardProps = {
          plan,
          onUpgrade: plansProps.billing.handleUpgrade,
          isUpgrading: plansProps.billing.upgradingPlanId === plan.id
        };
        return <PlanCardCompact key={plan.id} props={cardProps} />;
      })}
    </div>
  );
}
