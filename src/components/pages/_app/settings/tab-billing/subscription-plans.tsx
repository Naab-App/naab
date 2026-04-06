import { LoadingSpinner } from '@/components/common/loading-spinner';
import { ScrollableCardStrip } from '@/components/common/scrollable-card-strip';
import { PlanCardCompact } from '@/components/pages/_app/settings/tab-billing/plan-card-compact';
import type { BillingHook } from '@/hooks/pages/_app/settings/billing';

interface SubscriptionPlansProps {
  billing: BillingHook;
}

export function SubscriptionPlans(props: SubscriptionPlansProps) {
  if (props.billing.isLoading) {
    return (
      <div className="flex items-center justify-center h-48 md:h-64">
        <LoadingSpinner size="md" />
      </div>
    );
  }

  return (
    <ScrollableCardStrip className="gap-3 md:gap-4 pb-2 md:pb-0 md:grid md:grid-cols-3 md:overflow-visible md:snap-none">
      {props.billing.plans.map((plan, index) => (
        <div
          key={plan.id}
          className="min-w-[300px] md:min-w-0 flex-shrink-0 md:flex-shrink pe-1"
        >
          <PlanCardCompact
            plan={plan}
            displayCurrency={props.billing.displayCurrency}
            onUpgrade={props.billing.handleUpgrade}
            isUpgrading={props.billing.upgradingPlanId === plan.id}
            isCompactMobile={index < 2}
          />
        </div>
      ))}
    </ScrollableCardStrip>
  );
}
