export const PRICING_PLAN_TIER_ORDER = [
  'starter',
  'professional',
  'enterprise'
] as const;

export type PricingPlanId = (typeof PRICING_PLAN_TIER_ORDER)[number];

export interface PricingPlanFeature {
  textKey: string;
  hasTooltip?: boolean;
}

export interface PricingPlanUiMeta {
  nameKey: string;
  descriptionKey: string;
  billingKey: string;
  buttonVariant: 'default' | 'primary' | 'secondary' | 'outline';
  isPopular?: boolean;
  featuresHeaderKey?: string;
  features: PricingPlanFeature[];
}

export const PRICING_PLAN_UI_META: Record<PricingPlanId, PricingPlanUiMeta> = {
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
