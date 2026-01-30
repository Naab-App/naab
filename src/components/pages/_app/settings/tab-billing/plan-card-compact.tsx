import type { BillingPlan, BillingPlanId } from '@/@types/pages/_app/settings';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import { cn } from '@/utils/common';

const CALENDLY_URL = import.meta.env.VITE_CALENDLY_SCHEDULE_URL;

interface PlanCardCompactProps {
  plan: BillingPlan;
  onUpgrade: (planId: BillingPlanId) => void;
  isUpgrading?: boolean;
  isCompactMobile?: boolean;
}

export function PlanCardCompact(props: PlanCardCompactProps) {
  const { t } = useTranslation();
  const handleClick = () => {
    if (!props.plan.isCurrent && CALENDLY_URL) {
      window.open(CALENDLY_URL, '_blank');
    }
  };

  const buttonLabel = props.plan.isCurrent
    ? t('settings.billing.currentPlan')
    : t('settings.billing.contactUs');

  const buttonLabelShort = props.plan.isCurrent
    ? t('settings.billing.currentPlanShort')
    : t('settings.billing.contactUsShort');

  return (
    <div
      className={cn(
        'flex flex-col rounded-xl border p-5 transition-all duration-200 h-full',
        props.plan.isCurrent
          ? 'border-primary/50 bg-primary/5 ring-1 ring-primary/20'
          : 'border-border-default bg-background-surface hover:border-primary/30'
      )}
    >
      <div className="flex flex-col gap-y-1 mb-4">
        <div className="flex items-center gap-2">
          <h3 className="text-base font-semibold text-text-primary">
            {t(props.plan.nameKey as never)}
          </h3>
        </div>
        <p className="text-sm text-text-secondary">
          {t(props.plan.descriptionKey as never)}
        </p>
      </div>
      <div className="flex items-baseline gap-1 mb-4">
        <span className="text-3xl font-semibold text-text-primary">
          ₪{props.plan.price}
        </span>
        <span className="text-sm text-text-secondary">
          {t('settings.billing.perMonth')}
        </span>
      </div>
      <Button
        variant={props.plan.isCurrent ? 'outline' : 'primary'}
        size="lg"
        className="w-full mt-auto"
        onClick={handleClick}
        disabled={props.plan.isCurrent}
      >
        {props.isCompactMobile ? (
          <>
            <span className="md:hidden">{buttonLabelShort}</span>
            <span className="hidden md:inline">{buttonLabel}</span>
          </>
        ) : (
          buttonLabel
        )}
      </Button>
    </div>
  );
}
