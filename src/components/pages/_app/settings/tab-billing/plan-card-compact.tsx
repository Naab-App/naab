import type { BillingPlan, BillingPlanId } from '@/@types/pages/_app/settings';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { cn } from '@/utils/common';

interface PlanCardCompactProps {
  plan: BillingPlan;
  onUpgrade: (planId: BillingPlanId) => void;
  isUpgrading?: boolean;
}

interface PlanCardCompactComponentProps {
  props: PlanCardCompactProps;
}

function formatLimit(limit: number, t: (key: string) => string): string {
  if (limit === -1) return t('settings.billing.unlimited');
  return limit.toString();
}

export function PlanCardCompact(props: PlanCardCompactComponentProps) {
  const cardProps = props.props;
  const { t } = useTranslation();

  const handleClick = () => {
    if (!cardProps.plan.isCurrent && !cardProps.isUpgrading) {
      cardProps.onUpgrade(cardProps.plan.id);
    }
  };

  return (
    <div
      className={cn(
        'flex flex-col rounded-xl border p-5 transition-all duration-200',
        cardProps.plan.isCurrent
          ? 'border-primary/50 bg-primary/5 ring-1 ring-primary/20'
          : 'border-border-default bg-background-surface hover:border-primary/30'
      )}
    >
      <div className="flex flex-col gap-y-1 mb-4">
        <div className="flex items-center gap-2">
          <h3 className="text-base font-semibold text-text-primary">
            {t(cardProps.plan.nameKey)}
          </h3>
        </div>
        <p className="text-sm text-text-secondary">
          {t(cardProps.plan.descriptionKey)}
        </p>
      </div>
      <div className="flex items-baseline gap-1 mb-4">
        <span className="text-3xl font-semibold text-text-primary">
          ₪{cardProps.plan.price}
        </span>
        <span className="text-sm text-text-secondary">
          {t('settings.billing.perMonth')}
        </span>
      </div>
      <Button
        variant={cardProps.plan.isCurrent ? 'outline' : 'primary'}
        size="lg"
        className="w-full"
        onClick={handleClick}
        disabled={cardProps.plan.isCurrent || cardProps.isUpgrading}
        isLoading={cardProps.isUpgrading}
      >
        {cardProps.plan.isCurrent
          ? t('settings.billing.currentPlan')
          : t('settings.billing.upgradePlan')}
      </Button>
    </div>
  );
}
