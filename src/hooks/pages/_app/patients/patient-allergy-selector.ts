import { useCallback, useMemo, useRef, useState } from 'react';

import type { UsePatientDialogHook } from '@/hooks/pages/_app/patients/patient-dialog';

interface UsePatientAllergySelectorOptions {
  allergies: UsePatientDialogHook['allergies'];
}

export function usePatientAllergySelector(
  options: UsePatientAllergySelectorOptions
) {
  const [search, setSearch] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedAllergies = useMemo(
    () =>
      options.allergies.all.filter((allergy) =>
        options.allergies.selectedIds.includes(allergy.id)
      ),
    [options.allergies.all, options.allergies.selectedIds]
  );

  const filteredAllergies = useMemo(() => {
    const query = search.toLowerCase().trim();
    if (!query) return options.allergies.all;

    return options.allergies.all.filter((allergy) =>
      allergy.name.toLowerCase().includes(query)
    );
  }, [options.allergies.all, search]);

  const toggleAllergy = useCallback(
    (allergyId: string) => {
      options.allergies.setSelectedIds((previous: string[]) =>
        previous.includes(allergyId)
          ? previous.filter((id: string) => id !== allergyId)
          : [...previous, allergyId]
      );
      setSearch('');
      requestAnimationFrame(() => inputRef.current?.focus());
    },
    [options.allergies]
  );

  const removeAllergy = useCallback(
    (allergyId: string) => {
      options.allergies.setSelectedIds((previous: string[]) =>
        previous.filter((id: string) => id !== allergyId)
      );
      requestAnimationFrame(() => inputRef.current?.focus());
    },
    [options.allergies]
  );

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        setSearch('');
        inputRef.current?.blur();
      }
      if (
        event.key === 'Backspace' &&
        search === '' &&
        selectedAllergies.length > 0
      ) {
        const lastSelected = selectedAllergies[selectedAllergies.length - 1];
        if (lastSelected) removeAllergy(lastSelected.id);
      }
    },
    [search, selectedAllergies, removeAllergy]
  );

  const handleOpenChange = useCallback((open: boolean) => {
    setIsOpen(open);
    if (!open) setSearch('');
  }, []);

  const handleContainerClick = useCallback(
    (event: React.MouseEvent) => {
      event.preventDefault();
      if (!isOpen) setIsOpen(true);
      inputRef.current?.focus();
    },
    [isOpen]
  );

  const focusInput = useCallback(() => {
    setIsOpen(true);
  }, []);

  return {
    search,
    setSearch,
    isOpen,
    inputRef,
    containerRef,
    selectedAllergies,
    filteredAllergies,
    selectedIds: options.allergies.selectedIds,
    toggleAllergy,
    removeAllergy,
    handleKeyDown,
    handleOpenChange,
    handleContainerClick,
    focusInput
  };
}

export type PatientAllergySelectorHook = ReturnType<
  typeof usePatientAllergySelector
>;
