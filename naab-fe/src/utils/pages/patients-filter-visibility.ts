import type { AdvancedFiltersResultHook } from '@/hooks/common/advanced-filters';
import type { PatientActivityFilter } from '@/utils/common/patient-activity-filter';
import {
  DEFAULT_PATIENT_ACTIVITY_FILTER,
  getPatientActivityFilter
} from '@/utils/common/patient-activity-filter';

interface PatientFilterVisibilityPatient {
  visitCount: number;
  lastVisitAt: string | null;
}

interface PatientFilterVisibilityParams<
  TPatient extends PatientFilterVisibilityPatient
> {
  patient: TPatient;
  tabFilter: PatientActivityFilter;
  referenceTimestamp: number;
  advancedFilters?: Pick<AdvancedFiltersResultHook, 'filterData' | 'isActive'>;
}

function patientMatchesTabFilter<
  TPatient extends PatientFilterVisibilityPatient
>(params: PatientFilterVisibilityParams<TPatient>): boolean {
  if (params.tabFilter === DEFAULT_PATIENT_ACTIVITY_FILTER) {
    return true;
  }

  return (
    getPatientActivityFilter({
      visitCount: params.patient.visitCount,
      lastVisitAt: params.patient.lastVisitAt,
      referenceTimestamp: params.referenceTimestamp
    }) === params.tabFilter
  );
}

function patientMatchesAdvancedFilters<
  TPatient extends PatientFilterVisibilityPatient
>(params: PatientFilterVisibilityParams<TPatient>): boolean {
  if (!params.advancedFilters?.isActive) {
    return true;
  }

  return params.advancedFilters.filterData([params.patient]).length > 0;
}

export function isPatientVisibleInCurrentFilters<
  TPatient extends PatientFilterVisibilityPatient
>(params: PatientFilterVisibilityParams<TPatient>): boolean {
  return (
    patientMatchesTabFilter(params) && patientMatchesAdvancedFilters(params)
  );
}

export function shouldShowPatientCreatedHiddenByFiltersToast<
  TPatient extends PatientFilterVisibilityPatient
>(params: PatientFilterVisibilityParams<TPatient>): boolean {
  return !isPatientVisibleInCurrentFilters(params);
}
