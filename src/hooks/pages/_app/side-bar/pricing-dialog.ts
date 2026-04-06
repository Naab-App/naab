import { useCallback, useMemo, useState } from 'react';
import { api } from '@/api';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useSubscription } from '@/hooks/common/use-subscription';
import type { ClinicCurrency } from '@/stores/currency';
import { useCurrencyStore } from '@/stores/currency';
import { getApiErrorMessage } from '@/utils/common/handle-api-error';
import {
  getSubscriptionPlanDisplayAmounts,
  resolveClinicCurrencyForSubscriptionDisplay
} from '@/utils/common/subscription-display-pricing';

export interface PricingPlanFeature {
  textKey: string;
  hasTooltip?: boolean;
}

export interface PricingPlan {
  id: string;
  nameKey: string;
  descriptionKey: string;
  price: number;
  priceMonthly?: number;
  currency: ClinicCurrency;
  billingKey: string;
  buttonKey: string;
  buttonVariant: 'default' | 'primary' | 'secondary' | 'outline';
  isPopular?: boolean;
  featuresHeaderKey?: string;
  features: PricingPlanFeature[];
}

export interface PricingDialogHook {
  open: boolean;
  setOpen: (open: boolean) => void;
  plans: PricingPlan[];
  selectedPlanId: string | null;
  setSelectedPlanId: (id: string | null) => void;
  handlePlanAction: (planId: string) => void;
  isUpgrading: boolean;
  currentPlanId: string | null;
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

const PLAN_UI_META: Record<string, PlanUiMeta> = {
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

export function usePricingDialog(initialOpen = false): PricingDialogHook {
  const { t } = useTranslation();
  const [open, setOpen] = useState(initialOpen);
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [isUpgrading, setIsUpgrading] = useState(false);

  const { data: activeClinic } = api.clinics.hooks.useGetActiveClinic();
  const displayCurrency = useCurrencyStore((state) => state.stableCurrency);
  const organizationId = activeClinic?.id;
  const subscriptionData = useSubscription(organizationId);
  const upgradeMutation = api.subscriptions.hooks.useUpgradeSubscription();
  const currentPlanId = subscriptionData.plan;
  const billingReferenceId = subscriptionData.billingReferenceId;
  const isTrialing = subscriptionData.isTrialing;
  const isActive = subscriptionData.isActive;
  const trialDaysRemaining = subscriptionData.trialDaysRemaining;
  const isLoading = subscriptionData.isLoading;
  const stripeSubscriptionId =
    subscriptionData.subscription?.stripeSubscriptionId;

  const handlePlanAction = useCallback(
    (planId: string) => {
      if (!organizationId || !billingReferenceId) {
        toast.error(t('errors.noOrganizationSelected'));

        return;
      }

      if (planId === currentPlanId) {
        return;
      }

      setSelectedPlanId(planId);
      setIsUpgrading(true);

      const hasExistingSubscription = isTrialing || isActive;

      upgradeMutation.mutate(
        {
          plan: planId,
          referenceId: billingReferenceId,
          successUrl: `${window.location.origin}/?subscription=success`,
          cancelUrl: `${window.location.origin}/?subscription=cancelled`,
          disableRedirect: false,
          ...(hasExistingSubscription && stripeSubscriptionId
            ? { subscriptionId: stripeSubscriptionId }
            : {})
        },
        {
          onSuccess: (result) => {
            const checkoutUrl = (result as { url?: string })?.url;
            if (checkoutUrl) {
              window.location.href = checkoutUrl;
            } else {
              setIsUpgrading(false);
              setSelectedPlanId(null);
            }
          },
          onError: (error) => {
            toast.error(getApiErrorMessage(error));
            setSelectedPlanId(null);
            setIsUpgrading(false);
          }
        }
      );
    },
    [
      billingReferenceId,
      organizationId,
      currentPlanId,
      upgradeMutation,
      t,
      isTrialing,
      isActive,
      stripeSubscriptionId
    ]
  );

  const plans: PricingPlan[] = useMemo(() => {
    const resolvedCurrency =
      resolveClinicCurrencyForSubscriptionDisplay(displayCurrency);

    return Object.entries(PLAN_UI_META).map(([id, meta]) => {
      const amounts = getSubscriptionPlanDisplayAmounts(id, displayCurrency);

      return {
        id,
        nameKey: meta.nameKey,
        descriptionKey: meta.descriptionKey,
        price: amounts.annualPerMonth,
        priceMonthly: amounts.monthlyPerMonth,
        currency: resolvedCurrency,
        billingKey: meta.billingKey,
        buttonKey:
          id === currentPlanId
            ? 'pricingDialog.currentPlan'
            : isTrialing
              ? 'pricingDialog.upgradePlan'
              : 'pricingDialog.startTrial',
        buttonVariant: meta.buttonVariant,
        isPopular: meta.isPopular,
        featuresHeaderKey: meta.featuresHeaderKey,
        features: meta.features
      };
    });
  }, [currentPlanId, isTrialing, displayCurrency]);

  return {
    open,
    setOpen,
    plans,
    selectedPlanId,
    setSelectedPlanId,
    handlePlanAction,
    isUpgrading,
    currentPlanId,
    isTrialing,
    trialDaysRemaining,
    isLoading
  };
}
