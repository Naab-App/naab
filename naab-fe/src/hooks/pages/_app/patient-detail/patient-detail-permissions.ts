import type { PermissionRequirement } from '@/@types/common/permissions';
import { PERMISSIONS } from '@/constants/core/permissions';
import type { PatientDetailTab } from '@/hooks/pages/_app/patient-detail';

export const DEFAULT_PATIENT_DETAIL_TAB: PatientDetailTab =
  'patient-information';

export const PRESCRIPTIONS_VIEW_REQUIREMENT: PermissionRequirement = {
  anyOf: [
    PERMISSIONS.MY_PRESCRIPTIONS_READ,
    PERMISSIONS.OTHER_PRESCRIPTIONS_READ
  ]
};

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
