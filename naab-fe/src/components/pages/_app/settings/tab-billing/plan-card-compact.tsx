import type { BillingPlan, BillingPlanId } from '@/@types/pages/_app/settings';
import { TruncateText } from '@/components/common/truncate-text';
import { Button } from '@/components/ui/button';
import { usePlanCardCompact } from '@/hooks/pages/_app/settings/plan-card-compact';
import { cn } from '@/utils/common/cn';

interface PlanCardCompactProps {
  plan: BillingPlan;
  onPlanAction: (planId: BillingPlanId) => void;
}

export function PlanCardCompact(props: PlanCardCompactProps) {
  const planCard = usePlanCardCompact({
    plan: props.plan,
    onPlanAction: props.onPlanAction
  });

  return (
    <div
      className={cn(
        'flex flex-col rounded-xl border p-5 transition-all duration-200 h-full',
        planCard.plan.isCurrent
          ? 'border-primary/50 bg-primary/5 ring-1 ring-primary/20'
          : 'border-border-default bg-background-surface hover:border-primary/30'
      )}
    >
      <div className="flex flex-col gap-y-1 mb-4">
        <div className="flex items-center gap-2">
          <TruncateText
            as="h3"
            className="min-w-0 text-base font-semibold text-text-primary"
          >
            {planCard.t(planCard.plan.nameKey)}
          </TruncateText>
        </div>
        <TruncateText as="p" className="text-sm text-text-secondary">
          {planCard.t(planCard.plan.descriptionKey)}
        </TruncateText>
      </div>
      <div className="flex items-baseline gap-1 mb-4">
        <span className="text-3xl font-semibold text-text-primary">
          {planCard.priceLabel}
        </span>
        <span className="text-sm text-text-secondary">
          {planCard.t('settings.billing.perMonth')}
        </span>
      </div>
      <Button
        variant={planCard.isActionDisabled ? 'outline' : 'primary'}
        size="lg"
        className="w-full mt-auto"
        onClick={planCard.handleClick}
        disabled={planCard.isActionDisabled}
      >
        {planCard.buttonLabel}
      </Button>
    </div>
  );
}
