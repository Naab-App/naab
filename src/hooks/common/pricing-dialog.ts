import { useCallback, useState } from 'react';

import { clinics } from '@/api/clinics';
import { subscriptions } from '@/api/subscriptions';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { useSubscription } from '@/hooks/common/use-subscription';

export type PricingPlanFeature = {
  textKey: string;
  hasTooltip?: boolean;
};

export type PricingPlan = {
  id: string;
  nameKey: string;
  descriptionKey: string;
  price: number;
  priceMonthly?: number;
  billingKey: string;
  buttonKey: string;
  buttonVariant: 'default' | 'primary' | 'secondary' | 'outline';
  isPopular?: boolean;
  featuresHeaderKey?: string;
  features: PricingPlanFeature[];
};

export type PricingDialogHook = {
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
};

const DEFAULT_PLANS: PricingPlan[] = [
  {
    id: 'starter',
    nameKey: 'pricingDialog.plans.starter.name',
    descriptionKey: 'pricingDialog.plans.starter.description',
    price: 99,
    priceMonthly: 119,
    billingKey: 'pricingDialog.plans.starter.billing',
    buttonKey: 'pricingDialog.startTrial',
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
  {
    id: 'professional',
    nameKey: 'pricingDialog.plans.professional.name',
    descriptionKey: 'pricingDialog.plans.professional.description',
    price: 199,
    priceMonthly: 239,
    billingKey: 'pricingDialog.plans.professional.billing',
    buttonKey: 'pricingDialog.startTrial',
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
  {
    id: 'enterprise',
    nameKey: 'pricingDialog.plans.enterprise.name',
    descriptionKey: 'pricingDialog.plans.enterprise.description',
    price: 399,
    priceMonthly: 479,
    billingKey: 'pricingDialog.plans.enterprise.billing',
    buttonKey: 'pricingDialog.startTrial',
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
];

export function usePricingDialog(initialOpen = false): PricingDialogHook {
  const { t } = useTranslation();
  const [open, setOpen] = useState(initialOpen);
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [isUpgrading, setIsUpgrading] = useState(false);

  const { data: activeClinic } = clinics.useGetActiveClinic();
  const organizationId = activeClinic?.id;
  const subscriptionData = useSubscription(organizationId);
  const upgradeMutation = subscriptions.useUpgradeSubscription();
  const currentPlanId = subscriptionData.plan;
  const isTrialing = subscriptionData.isTrialing;
  const isActive = subscriptionData.isActive;
  const trialDaysRemaining = subscriptionData.trialDaysRemaining;
  const isLoading = subscriptionData.isLoading;
  const stripeSubscriptionId =
    subscriptionData.subscription?.stripeSubscriptionId;

  const handlePlanAction = useCallback(
    async (planId: string) => {
      if (!organizationId) {
        toast.error(t('errors.noOrganizationSelected'));
        return;
      }

      if (planId === currentPlanId) {
        return;
      }

      setSelectedPlanId(planId);
      setIsUpgrading(true);

      // If user has an existing subscription (trialing or active), we must pass subscriptionId
      // to avoid creating a duplicate subscription
      const hasExistingSubscription = isTrialing || isActive;

      try {
        const result = await upgradeMutation.mutateAsync({
          plan: planId,
          referenceId: organizationId,
          successUrl: `${window.location.origin}/dashboard?subscription=success`,
          cancelUrl: `${window.location.origin}/dashboard?subscription=cancelled`,
          disableRedirect: 'false',
          ...(hasExistingSubscription && stripeSubscriptionId
            ? { subscriptionId: stripeSubscriptionId }
            : {})
        });

        const checkoutUrl = (result as { url?: string })?.url;
        if (checkoutUrl) {
          window.location.href = checkoutUrl;
        } else {
          setIsUpgrading(false);
          setSelectedPlanId(null);
        }
      } catch (error) {
        const errorMessage =
          error instanceof Error
            ? error.message
            : t('errors.checkoutSessionFailed');
        toast.error(errorMessage);
        setSelectedPlanId(null);
        setIsUpgrading(false);
      }
    },
    [
      organizationId,
      currentPlanId,
      upgradeMutation,
      t,
      isTrialing,
      isActive,
      stripeSubscriptionId
    ]
  );

  const plans = DEFAULT_PLANS.map((plan) => ({
    ...plan,
    buttonKey:
      plan.id === currentPlanId
        ? 'pricingDialog.currentPlan'
        : isTrialing
          ? 'pricingDialog.upgradePlan'
          : 'pricingDialog.startTrial'
  }));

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
