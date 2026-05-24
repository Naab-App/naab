import { useCallback, useEffect, useState } from 'react';
import { useDebouncer } from '@tanstack/react-pacer';
import { SEARCH_INPUT_DEBOUNCE_MS } from '@/constants/common/search';
import { usePatientSummaryList } from '@/hooks/common/patient-summary-list';

interface UseCreateVisitDialogPatientListOptions {
  isOpen: boolean;
  isPatientContext: boolean;
}

export function useCreateVisitDialogPatientList(
  options: UseCreateVisitDialogPatientListOptions
) {
  const [patientSearchInput, setPatientSearchInput] = useState('');
  const [debouncedPatientSearch, setDebouncedPatientSearch] = useState('');

  const patientSearchDebouncer = useDebouncer(
    (value: string) => {
      setDebouncedPatientSearch(value);
    },
    { wait: SEARCH_INPUT_DEBOUNCE_MS },
    () => null
  );

  const patientsQuery = usePatientSummaryList(
    debouncedPatientSearch || undefined,
    !!(options.isOpen && !options.isPatientContext)
  );
  const patientCountQuery = usePatientSummaryList(
    undefined,
    !!(options.isOpen && !options.isPatientContext)
  );

  const patientItems = patientsQuery.patients;

  const setPatientSearchQuery = useCallback(
    (value: string) => {
      setPatientSearchInput(value);
      patientSearchDebouncer.maybeExecute(value);
    },
    [patientSearchDebouncer]
  );

  useEffect(() => {
    if (!options.isOpen) {
      setPatientSearchInput('');
      setDebouncedPatientSearch('');
      patientSearchDebouncer.cancel();
    }
  }, [options.isOpen, patientSearchDebouncer]);

  const isPatientSearching = patientSearchInput !== debouncedPatientSearch;
  const isPatientListUnfiltered =
    patientSearchInput.trim().length === 0 && !debouncedPatientSearch;

  return {
    patientItems,
    patientsQuery,
    patientCountQuery,
    patientSearchInput,
    setPatientSearchQuery,
    isPatientSearching,
    isPatientListUnfiltered
  };
}
