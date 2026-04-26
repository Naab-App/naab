import { useCallback, useMemo, useState } from 'react';
import { clinics as clinicHooks } from '@/lib/convex/data/clinics';
import { subscriptions as subscriptionHooks } from '@/lib/convex/data/subscriptions';
import { getAppErrorMessage } from '@/lib/errors';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useSubscription } from '@/hooks/common/subscription';
import { getSubscriptionPlanDisplayAmounts } from '@/utils/common/subscription-display-pricing';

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
  const activeClinicData = clinicHooks.useGetActiveClinicSelection().data;
  const organizationId = activeClinicData?.id;
  const subscriptionData = useSubscription(organizationId);
  const changePlanMutation = subscriptionHooks.useChangeSubscriptionPlan();
  const currentPlanId = subscriptionData.plan;
  const isTrialing = subscriptionData.isTrialing;
  const trialDaysRemaining = subscriptionData.trialDaysRemaining;
  const isLoading = subscriptionData.isLoading;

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

      try {
        await changePlanMutation.mutateAsync({
          plan: planId.toUpperCase() as
            | 'STARTER'
            | 'PROFESSIONAL'
            | 'ENTERPRISE'
        });
        setOpen(false);
      } catch (error) {
        toast.error(getAppErrorMessage(error));
      } finally {
        setSelectedPlanId(null);
        setIsUpgrading(false);
      }
    },
    [changePlanMutation, organizationId, currentPlanId, t]
  );

  const plans: PricingPlan[] = useMemo(() => {
    return Object.entries(PLAN_UI_META).map(([id, meta]) => {
      const amounts = getSubscriptionPlanDisplayAmounts(id);

      return {
        id,
        nameKey: meta.nameKey,
        descriptionKey: meta.descriptionKey,
        price: amounts.annualPerMonth,
        priceMonthly: amounts.monthlyPerMonth,
        billingKey: meta.billingKey,
        buttonKey:
          id === currentPlanId
            ? 'pricingDialog.currentPlan'
            : currentPlanId
              ? 'pricingDialog.upgradePlan'
              : 'pricingDialog.choosePlan',
        buttonVariant: meta.buttonVariant,
        isPopular: meta.isPopular,
        featuresHeaderKey: meta.featuresHeaderKey,
        features: meta.features
      };
    });
  }, [currentPlanId]);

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
