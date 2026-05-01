import { useCallback, useMemo, useState } from 'react';
import { useSubscription } from '@/hooks/common/subscription';
import { getSubscriptionPlanDisplayAmounts } from '@/utils/common/subscription-display-pricing';
import { openWhatsApp } from '@/utils/common/whatsapp';

const PRICING_PLAN_TIER_ORDER = [
  'starter',
  'professional',
  'enterprise'
] as const;

type PricingPlanId = (typeof PRICING_PLAN_TIER_ORDER)[number];

export interface PricingPlanFeature {
  textKey: string;
  hasTooltip?: boolean;
}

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

interface PlanUiMeta {
  nameKey: string;
  descriptionKey: string;
  billingKey: string;
  buttonVariant: 'default' | 'primary' | 'secondary' | 'outline';
  isPopular?: boolean;
  featuresHeaderKey?: string;
  features: PricingPlanFeature[];
}

const PLAN_UI_META: Record<PricingPlanId, PlanUiMeta> = {
  starter: {
    nameKey: 'pricingDialog.plans.starter.name',
    descriptionKey: 'pricingDialog.plans.starter.description',
    billingKey: 'pricingDialog.plans.starter.billing',
    buttonVariant: 'outline',
    features: [
      { textKey: 'pricingDialog.plans.starter.features.branches' },
      { textKey: 'pricingDialog.plans.starter.features.dentists' },
      { textKey: 'pricingDialog.plans.starter.features.patients' },
      { textKey: 'pricingDialog.plans.starter.features.appointments' },
      { textKey: 'pricingDialog.plans.starter.features.basicReporting' },
      { textKey: 'pricingDialog.plans.starter.features.invoicing' },
      { textKey: 'pricingDialog.plans.starter.features.fileManagement' }
    ]
  },
  professional: {
    nameKey: 'pricingDialog.plans.professional.name',
    descriptionKey: 'pricingDialog.plans.professional.description',
    billingKey: 'pricingDialog.plans.professional.billing',
    buttonVariant: 'primary',
    isPopular: true,
    featuresHeaderKey: 'pricingDialog.plans.professional.featuresHeader',
    features: [
      {
        textKey: 'pricingDialog.plans.professional.features.everythingInStarter'
      },
      { textKey: 'pricingDialog.plans.professional.features.branches' },
      { textKey: 'pricingDialog.plans.professional.features.dentists' },
      { textKey: 'pricingDialog.plans.professional.features.patients' },
      {
        textKey: 'pricingDialog.plans.professional.features.advancedAnalytics'
      },
      { textKey: 'pricingDialog.plans.professional.features.smsReminders' }
    ]
  },
  enterprise: {
    nameKey: 'pricingDialog.plans.enterprise.name',
    descriptionKey: 'pricingDialog.plans.enterprise.description',
    billingKey: 'pricingDialog.plans.enterprise.billing',
    buttonVariant: 'outline',
    featuresHeaderKey: 'pricingDialog.plans.enterprise.featuresHeader',
    features: [
      {
        textKey:
          'pricingDialog.plans.enterprise.features.everythingInProfessional'
      },
      { textKey: 'pricingDialog.plans.enterprise.features.unlimitedBranches' },
      { textKey: 'pricingDialog.plans.enterprise.features.unlimitedDentists' },
      { textKey: 'pricingDialog.plans.enterprise.features.unlimitedPatients' },
      { textKey: 'pricingDialog.plans.enterprise.features.dedicatedSupport' },
      { textKey: 'pricingDialog.plans.enterprise.features.customIntegrations' }
    ]
  }
};

function pricingPlanTierIndex(planId: PricingPlanId): number {
  return PRICING_PLAN_TIER_ORDER.indexOf(planId);
}

function isPreviousPricingPlan(
  planId: PricingPlanId,
  currentPlanId: PricingPlanId | null
): boolean {
  if (!currentPlanId) {
    return false;
  }

  return pricingPlanTierIndex(planId) < pricingPlanTierIndex(currentPlanId);
}

function toPricingPlanId(
  value: string | null | undefined
): PricingPlanId | null {
  if (!value) {
    return null;
  }

  const normalized = value.toLowerCase();
  if (
    normalized === 'starter' ||
    normalized === 'professional' ||
    normalized === 'enterprise'
  ) {
    return normalized;
  }

  return null;
}

function getPlanActionLabelKey(
  planId: PricingPlanId,
  currentPlanId: PricingPlanId | null
) {
  if (planId === currentPlanId) {
    return 'pricingDialog.currentPlan';
  }

  if (!currentPlanId) {
    return 'pricingDialog.choosePlan';
  }

  return pricingPlanTierIndex(planId) > pricingPlanTierIndex(currentPlanId)
    ? 'pricingDialog.upgradePlan'
    : 'pricingDialog.switchPlan';
}

export function usePricingDialog(initialOpen = false): PricingDialogHook {
  const [open, setOpen] = useState(initialOpen);
  const subscriptionData = useSubscription();
  const currentPlanId = toPricingPlanId(subscriptionData.plan);
  const isTrialing = subscriptionData.isTrialing;
  const trialDaysRemaining = subscriptionData.trialDaysRemaining;
  const isLoading = subscriptionData.isLoading;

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
      const meta = PLAN_UI_META[id];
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
