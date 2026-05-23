import { useCallback, useMemo, useState } from 'react';
import {
  PRICING_PLAN_TIER_ORDER,
  PRICING_PLAN_UI_META,
  type PricingPlanFeature,
  type PricingPlanId
} from '@/constants/pages/_app/side-bar/pricing-dialog-plans';
import { useSubscription } from '@/hooks/common/subscription';
import {
  getPlanActionLabelKey,
  isPreviousPricingPlan,
  toPricingPlanId
} from '@/utils/pages/_app/side-bar/pricing-dialog';
import { getSubscriptionPlanDisplayAmounts } from '@/utils/common/subscription-display-pricing';
import { openWhatsApp } from '@/utils/common/whatsapp';

export type { PricingPlanFeature, PricingPlanId };

export interface PricingPlan {
  id: PricingPlanId;
  nameKey: string;
  descriptionKey: string;
  price: number;
  priceMonthly?: number;
  billingKey: string;
  buttonKey: string;
  buttonVariant: 'default' | 'primary' | 'secondary' | 'outline';
  isPopular?: boolean;
  actionDisabled?: boolean;
  featuresHeaderKey?: string;
  features: PricingPlanFeature[];
}

export interface PricingDialogHook {
  open: boolean;
  setOpen: (open: boolean) => void;
  plans: PricingPlan[];
  handlePlanAction: (planId: PricingPlanId) => void;
  currentPlanId: PricingPlanId | null;
  isTrialing: boolean;
  trialDaysRemaining: number | null;
  isLoading: boolean;
}

export function usePricingDialog(initialOpen = false): PricingDialogHook {
  const [open, setOpen] = useState(initialOpen);
  const subscription = useSubscription();
  const currentPlanId = toPricingPlanId(subscription.plan);
  const isTrialing = subscription.isTrialing;
  const trialDaysRemaining = subscription.trialDaysRemaining;
  const isLoading = subscription.isLoading;

  const handlePlanAction = useCallback(
    (planId: PricingPlanId) => {
      if (
        planId === currentPlanId ||
        isPreviousPricingPlan(planId, currentPlanId)
      ) {
        return;
      }

      openWhatsApp();
    },
    [currentPlanId]
  );

  const plans: PricingPlan[] = useMemo(() => {
    return PRICING_PLAN_TIER_ORDER.map((id) => {
      const meta = PRICING_PLAN_UI_META[id];
      const amounts = getSubscriptionPlanDisplayAmounts(id);

      return {
        id,
        nameKey: meta.nameKey,
        descriptionKey: meta.descriptionKey,
        price: amounts.annualPerMonth,
        priceMonthly: amounts.monthlyPerMonth,
        billingKey: meta.billingKey,
        buttonKey: getPlanActionLabelKey(id, currentPlanId),
        buttonVariant: meta.buttonVariant,
        isPopular: meta.isPopular,
        actionDisabled: isPreviousPricingPlan(id, currentPlanId),
        featuresHeaderKey: meta.featuresHeaderKey,
        features: meta.features
      };
    });
  }, [currentPlanId]);

  return {
    open,
    setOpen,
    plans,
    handlePlanAction,
    currentPlanId,
    isTrialing,
    trialDaysRemaining,
    isLoading
  };
}
