import { describe, expect, test } from 'bun:test';
import type { AdvancedFiltersResultHook } from '@/hooks/common/advanced-filters';
import {
  isPatientVisibleInCurrentFilters,
  shouldShowPatientCreatedHiddenByFiltersToast
} from '@/utils/pages/patients-filter-visibility';
import { DEFAULT_PATIENT_ACTIVITY_FILTER } from '@/utils/common/patient-activity-filter';

const referenceTimestamp = Date.UTC(2026, 0, 1);

const noVisitPatient = {
  fullName: 'Ali Khan',
  phone: '0501234567',
  email: null,
  gender: 'male' as const,
  totalPaid: 0,
  totalUnpaid: 0,
  totalInvoiced: 0,
  visitCount: 0,
  lastVisitAt: null
};

function createAdvancedFilters(
  matches: boolean,
  isActive = true
): Pick<AdvancedFiltersResultHook, 'filterData' | 'isActive'> {
  return {
    isActive,
    filterData: <TData>(data: TData[]) => (matches ? data : [])
  };
}

describe('patients filter visibility', () => {
  test('keeps a newly created no-visit patient visible on the all tab without advanced filters', () => {
    expect(
      isPatientVisibleInCurrentFilters({
        patient: noVisitPatient,
        tabFilter: DEFAULT_PATIENT_ACTIVITY_FILTER,
        referenceTimestamp
      })
    ).toBe(true);
  });

  test('treats a newly created no-visit patient as hidden on activity tabs that do not match it', () => {
    expect(
      shouldShowPatientCreatedHiddenByFiltersToast({
        patient: noVisitPatient,
        tabFilter: 'recently_visited',
        referenceTimestamp
      })
    ).toBe(true);
  });

  test('treats a newly created patient as hidden when active advanced filters exclude it', () => {
    expect(
      shouldShowPatientCreatedHiddenByFiltersToast({
        patient: noVisitPatient,
        tabFilter: DEFAULT_PATIENT_ACTIVITY_FILTER,
        referenceTimestamp,
        advancedFilters: createAdvancedFilters(false)
      })
    ).toBe(true);
  });

  test('ignores advanced filters when they are inactive', () => {
    expect(
      isPatientVisibleInCurrentFilters({
        patient: noVisitPatient,
        tabFilter: DEFAULT_PATIENT_ACTIVITY_FILTER,
        referenceTimestamp,
        advancedFilters: createAdvancedFilters(false, false)
      })
    ).toBe(true);
  });
});
