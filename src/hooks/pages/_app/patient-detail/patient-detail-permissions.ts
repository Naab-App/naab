import type { PermissionRequirement } from '@/@types/common/permissions';
import { INVOICES_VIEW_REQUIREMENT } from '@/constants/core/invoice-requirements';
import { PERMISSIONS } from '@/constants/core/permissions';
import { VISITS_TREATMENT_PLANS_VIEW_REQUIREMENT } from '@/constants/core/visits-treatment-plans-requirements';
import type { PatientDetailTab } from '@/hooks/pages/_app/patient-detail';

export const DEFAULT_PATIENT_DETAIL_TAB: PatientDetailTab =
  'patient-information';

export const PRESCRIPTIONS_VIEW_REQUIREMENT: PermissionRequirement = {
  anyOf: [
    PERMISSIONS.MY_PRESCRIPTIONS_READ,
    PERMISSIONS.OTHER_PRESCRIPTIONS_READ
  ]
};

export function getPatientDetailTabPermission(
  tab: PatientDetailTab
): PermissionRequirement | undefined {
  if (tab === 'prescriptions') {
    return PRESCRIPTIONS_VIEW_REQUIREMENT;
  }
  if (tab === 'invoices') {
    return INVOICES_VIEW_REQUIREMENT;
  }
  if (tab === 'teeth-diagram' || tab === 'visit-history') {
    return VISITS_TREATMENT_PLANS_VIEW_REQUIREMENT;
  }

  return undefined;
}

export function canAccessPatientDetailTab(
  tab: PatientDetailTab,
  options: {
    canViewInvoices: boolean;
    canViewPrescriptions: boolean;
    canViewClinical: boolean;
  }
): boolean {
  if (tab === 'invoices' && !options.canViewInvoices) {
    return false;
  }

  if (
    (tab === 'teeth-diagram' || tab === 'visit-history') &&
    !options.canViewClinical
  ) {
    return false;
  }

  return tab !== 'prescriptions' || options.canViewPrescriptions;
}

export function resolvePatientDetailTabAfterPermissionChange(
  tab: PatientDetailTab,
  options: {
    canViewInvoices: boolean;
    canViewPrescriptions: boolean;
    canViewClinical: boolean;
  }
): PatientDetailTab {
  if (canAccessPatientDetailTab(tab, options)) {
    return tab;
  }

  return DEFAULT_PATIENT_DETAIL_TAB;
}
