import { useCallback } from 'react';
import type { BillingPlan, BillingPlanId } from '@/@types/pages/_app/settings';
import { useTranslation } from 'react-i18next';
import { formatSubscriptionPlanPrice } from '@/utils/common/subscription-display-pricing';

interface UsePlanCardCompactOptions {
  plan: BillingPlan;
  onPlanAction: (planId: BillingPlanId) => void;
}

export function usePlanCardCompact(options: UsePlanCardCompactOptions) {
  const { t } = useTranslation();
  const isActionDisabled =
    options.plan.isCurrent || Boolean(options.plan.actionDisabled);

  const handleClick = useCallback(() => {
    if (isActionDisabled) {
      return;
    }

    options.onPlanAction(options.plan.id);
  }, [isActionDisabled, options.onPlanAction, options.plan.id]);

  return {
    t,
    plan: options.plan,
    isActionDisabled,
    handleClick,
    buttonLabel: t(options.plan.actionLabelKey),
    priceLabel: formatSubscriptionPlanPrice(options.plan.price)
  };
}
