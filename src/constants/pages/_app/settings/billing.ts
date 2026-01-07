import type { BillingPlan } from '@/@types/pages/_app/settings';

export const AVAILABLE_PLANS: BillingPlan[] = [
  {
    id: 'starter',
    nameKey: 'settings.billing.plans.starter.name',
    descriptionKey: 'settings.billing.plans.starter.description',
    price: 99,
    priceAnnual: 79,
    branchesLimit: 1,
    dentistsLimit: 3,
    patientsLimit: 100,
    isCurrent: false
  },
  {
    id: 'professional',
    nameKey: 'settings.billing.plans.professional.name',
    descriptionKey: 'settings.billing.plans.professional.description',
    price: 199,
    priceAnnual: 159,
    branchesLimit: 3,
    dentistsLimit: 10,
    patientsLimit: 1000,
    isCurrent: false
  },
  {
    id: 'enterprise',
    nameKey: 'settings.billing.plans.enterprise.name',
    descriptionKey: 'settings.billing.plans.enterprise.description',
    price: 399,
    priceAnnual: 319,
    branchesLimit: -1,
    dentistsLimit: -1,
    patientsLimit: -1,
    isCurrent: false
  }
];
