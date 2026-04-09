import type { BillingPlan, BillingPlanId } from '@/@types/pages/_app/settings';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import type { ClinicCurrency } from '@/stores/currency';
import { cn } from '@/utils/common/cn';
import { formatSubscriptionPlanPrice } from '@/utils/common/subscription-display-pricing';
import { openWhatsApp } from '@/utils/common/whatsapp';

interface PlanCardCompactProps {
  plan: BillingPlan;
  displayCurrency: ClinicCurrency;
  onUpgrade: (planId: BillingPlanId) => void;
  isUpgrading?: boolean;
  isCompactMobile?: boolean;
}

export function PlanCardCompact(props: PlanCardCompactProps) {
  const { t } = useTranslation();
  const isActionDisabled =
    props.plan.isCurrent || Boolean(props.plan.contactActionDisabled);

  const handleClick = () => {
    if (isActionDisabled) {
      return;
    }
    openWhatsApp();
  };

  const buttonLabel = props.plan.isCurrent
    ? t('settings.billing.currentPlan')
    : props.plan.contactActionDisabled
      ? t('settings.billing.lowerPlanUnavailable')
      : t('settings.billing.contactUs');
  const priceLabel = formatSubscriptionPlanPrice(
    props.plan.price,
    props.displayCurrency
  );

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
            {t(props.plan.nameKey)}
          </h3>
        </div>
        <p className="text-sm text-text-secondary">
          {t(props.plan.descriptionKey)}
        </p>
      </div>
      <div className="flex items-baseline gap-1 mb-4">
        <span className="text-3xl font-semibold text-text-primary">
          {priceLabel}
        </span>
        <span className="text-sm text-text-secondary">
          {t('settings.billing.perMonth')}
        </span>
      </div>
      <Button
        variant={isActionDisabled ? 'outline' : 'primary'}
        size="lg"
        className="w-full mt-auto"
        onClick={handleClick}
        disabled={isActionDisabled}
      >
        {buttonLabel}
      </Button>
    </div>
  );
}
