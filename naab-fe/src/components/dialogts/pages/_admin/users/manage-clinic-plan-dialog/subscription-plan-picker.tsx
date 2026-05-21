import { SUBSCRIPTION_PLAN_IDS } from '@naab/shared/subscriptions';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { cn } from '@/utils/common/cn';

const PLAN_OPTIONS = SUBSCRIPTION_PLAN_IDS;
type PlanOption = (typeof PLAN_OPTIONS)[number];

interface SubscriptionPlanPickerProps {
  value: PlanOption | null;
  disabled?: boolean;
  onChange: (plan: PlanOption) => void;
}

export function SubscriptionPlanPicker(props: SubscriptionPlanPickerProps) {
  const { t } = useTranslation();

  return (
    <div className="flex w-full min-w-0">
      {PLAN_OPTIONS.map((planOption, index) => {
        const isSelected = props.value === planOption;
        const isFirst = index === 0;
        const isLast = index === PLAN_OPTIONS.length - 1;

        return (
          <Button
            key={planOption}
            type="button"
            variant="outline"
            size="sm"
            disabled={props.disabled}
            className={cn(
              'h-9 min-h-9 flex-1 px-2 text-xs font-medium',
              isFirst && 'rounded-e-none rounded-s-lg',
              !isFirst && !isLast && '-ms-px rounded-none',
              isLast && '-ms-px rounded-s-none rounded-e-lg',
              isSelected &&
                'z-10 border-primary/30 bg-primary/10 text-primary hover:bg-primary/13'
            )}
            onClick={() => props.onChange(planOption)}
          >
            <span className="truncate">
              {t(`adminUsers.plans.${planOption}`)}
            </span>
          </Button>
        );
      })}
    </div>
  );
}
