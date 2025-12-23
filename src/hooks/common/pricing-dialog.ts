
import { useState } from 'react';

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
};

const DEFAULT_PLANS: PricingPlan[] = [
  {
    id: 'essential',
    nameKey: 'pricingDialog.plans.essential.name',
    descriptionKey: 'pricingDialog.plans.essential.description',
    price: 190,
    priceMonthly: 230,
    billingKey: 'pricingDialog.plans.essential.billing',
    buttonKey: 'pricingDialog.startTrial',
    buttonVariant: 'outline',
    features: [
      { textKey: 'pricingDialog.plans.essential.features.patientRecords' },
      { textKey: 'pricingDialog.plans.essential.features.appointments' },
      { textKey: 'pricingDialog.plans.essential.features.basicReporting' },
      { textKey: 'pricingDialog.plans.essential.features.emailReminders' }
    ]
  },
  {
    id: 'professional',
    nameKey: 'pricingDialog.plans.professional.name',
    descriptionKey: 'pricingDialog.plans.professional.description',
    price: 390,
    priceMonthly: 460,
    billingKey: 'pricingDialog.plans.professional.billing',
    buttonKey: 'pricingDialog.startTrial',
    buttonVariant: 'primary',
    isPopular: true,
    featuresHeaderKey: 'pricingDialog.plans.professional.featuresHeader',
    features: [
      { textKey: 'pricingDialog.plans.professional.features.everythingInEssential' },
      { textKey: 'pricingDialog.plans.professional.features.xrayIntegration' },
      { textKey: 'pricingDialog.plans.professional.features.insuranceClaims' },
      { textKey: 'pricingDialog.plans.professional.features.smsReminders' },
      { textKey: 'pricingDialog.plans.professional.features.inventoryManagement' },
      { textKey: 'pricingDialog.plans.professional.features.advancedAnalytics' }
    ]
  },
  {
    id: 'enterprise',
    nameKey: 'pricingDialog.plans.enterprise.name',
    descriptionKey: 'pricingDialog.plans.enterprise.description',
    price: 790,
    priceMonthly: 950,
    billingKey: 'pricingDialog.plans.enterprise.billing',
    buttonKey: 'pricingDialog.startTrial',
    buttonVariant: 'outline',
    featuresHeaderKey: 'pricingDialog.plans.enterprise.featuresHeader',
    features: [
      { textKey: 'pricingDialog.plans.enterprise.features.everythingInProfessional' },
      { textKey: 'pricingDialog.plans.enterprise.features.multiLocation' },
      { textKey: 'pricingDialog.plans.enterprise.features.dedicatedSupport' },
      { textKey: 'pricingDialog.plans.enterprise.features.customIntegrations' },
      { textKey: 'pricingDialog.plans.enterprise.features.staffTraining' },
      { textKey: 'pricingDialog.plans.enterprise.features.sla' }
    ]
  }
];

export function usePricingDialog(initialOpen = false): PricingDialogHook {
  const [open, setOpen] = useState(initialOpen);
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);

  const handlePlanAction = (planId: string) => {
    setSelectedPlanId(planId);
  };

  return {
    open,
    setOpen,
    plans: DEFAULT_PLANS,
    selectedPlanId,
    setSelectedPlanId,
    handlePlanAction
  };
}
