import type { PermissionRequirement } from '@/@types/common/permissions';
import type { PatientDetailTab } from '@/hooks/pages/_app/patient-detail';
import { PERMISSIONS } from '@/constants/core/permissions';

export const DEFAULT_PATIENT_DETAIL_TAB: PatientDetailTab =
  'patient-information';

export const PRESCRIPTIONS_VIEW_REQUIREMENT: PermissionRequirement = {
  anyOf: [
    PERMISSIONS.MY_PRESCRIPTIONS_READ,
    PERMISSIONS.OTHER_PRESCRIPTIONS_READ
  ]
};

interface PatientDetailTabAccessOptions {
  canViewInvoices: boolean;
  canViewPrescriptions: boolean;
  canViewClinical: boolean;
}

export function canAccessPatientDetailTab(
  tab: PatientDetailTab,
  options: PatientDetailTabAccessOptions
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
  options: PatientDetailTabAccessOptions
): PatientDetailTab {
  if (canAccessPatientDetailTab(tab, options)) {
    return tab;
  }

  return DEFAULT_PATIENT_DETAIL_TAB;
}
