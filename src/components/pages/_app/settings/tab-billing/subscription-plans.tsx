import { ScrollableCardStrip } from '@/components/common/scrollable-card-strip';
import { PlanCardCompact } from '@/components/pages/_app/settings/tab-billing/plan-card-compact';
import { Skeleton } from '@/components/ui/skeleton';
import { useInitialSkeleton } from '@/hooks/common/use-initial-skeleton';
import type { BillingHook } from '@/hooks/pages/_app/settings/billing';

interface SubscriptionPlansProps {
  billing: BillingHook;
  showInitialSkeleton?: boolean;
}

function PlanCardCompactSkeleton() {
  return (
    <div className="flex flex-col rounded-xl border p-5 h-full min-w-[300px] md:min-w-0 flex-shrink-0 md:flex-shrink pe-1 bg-background-surface">
      <div className="flex flex-col gap-y-1 mb-4">
        <Skeleton className="h-5 w-28 rounded-md" />
        <Skeleton className="h-4 w-40 rounded-md" />
      </div>
      <div className="flex items-baseline gap-1 mb-4">
        <Skeleton className="h-9 w-20 rounded-md" />
        <Skeleton className="h-4 w-16 rounded-md" />
      </div>
      <Skeleton className="h-11 w-full mt-auto rounded-lg" />
    </div>
  );
}

export function SubscriptionPlans(props: SubscriptionPlansProps) {
  const showInitialSkeleton = useInitialSkeleton({
    enabled: props.showInitialSkeleton
  });
  const shouldShowSkeleton = showInitialSkeleton || props.billing.isLoading;

  return (
    <ScrollableCardStrip className="gap-3 md:gap-4 pb-2 md:pb-0 md:grid md:grid-cols-3 md:overflow-visible md:snap-none">
      {shouldShowSkeleton
        ? Array.from({ length: 3 }).map((_, index) => (
            <PlanCardCompactSkeleton key={`plan-card-skeleton-${index}`} />
          ))
        : props.billing.plans.map((plan, index) => (
            <div
              key={plan.id}
              className="min-w-[300px] md:min-w-0 flex-shrink-0 md:flex-shrink pe-1"
            >
              <PlanCardCompact
                plan={plan}
                onUpgrade={props.billing.handleUpgrade}
                isUpgrading={props.billing.upgradingPlanId === plan.id}
                isCompactMobile={index < 2}
              />
            </div>
          ))}
    </ScrollableCardStrip>
  );
}
