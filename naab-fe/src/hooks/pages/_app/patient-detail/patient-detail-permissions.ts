import type {
  PatientDetailTab,
  PatientDetailTabAccessFlags
} from '@/@types/pages/_app/patient-detail/patient-detail-tab';

export type {
  PatientDetailTab,
  PatientDetailTabAccessFlags
} from '@/@types/pages/_app/patient-detail/patient-detail-tab';

export const DEFAULT_PATIENT_DETAIL_TAB =
  'patient-information' satisfies PatientDetailTab;

const PATIENT_DETAIL_TAB_ACCESS: Record<
  PatientDetailTab,
  (flags: PatientDetailTabAccessFlags) => boolean
> = {
  'patient-information': () => true,
  invoices: (flags) => flags.canViewInvoices,
  prescriptions: (flags) => flags.canViewPrescriptions,
  'teeth-diagram': (flags) => flags.canViewClinical,
  'visit-history': (flags) => flags.canViewClinical
};

export function canAccessPatientDetailTab(
  tab: PatientDetailTab,
  flags: PatientDetailTabAccessFlags
): boolean {
  return PATIENT_DETAIL_TAB_ACCESS[tab](flags);
}

export function resolvePatientDetailTabAfterPermissionChange(
  tab: PatientDetailTab,
  flags: PatientDetailTabAccessFlags
): PatientDetailTab {
  return canAccessPatientDetailTab(tab, flags) ? tab : DEFAULT_PATIENT_DETAIL_TAB;
}
