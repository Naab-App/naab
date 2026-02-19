import { useMemo } from 'react';

import { api } from '@/api';

export interface MedicationSuggestion {
  drugName: string;
  dosage: string | null;
  route: string | null;
  frequency: string | null;
  duration: string | null;
  specialInstructions: string | null;
}

export function useMedicationSuggestions() {
  const templatesQuery = api.prescriptionTemplates.hooks.useGetTemplates(
    { limit: 100 },
    { staleTime: 1000 * 60 * 5 }
  );

  const suggestions = useMemo(() => {
    if (!templatesQuery.data?.data) return [];

    const seen = new Map<string, MedicationSuggestion>();

    for (const template of templatesQuery.data.data) {
      for (const med of template.medications) {
        const key = med.drugName.toLowerCase().trim();
        if (seen.has(key)) continue;

        seen.set(key, {
          drugName: med.drugName,
          dosage: med.dosage ?? null,
          route: med.route ?? null,
          frequency: med.frequency ?? null,
          duration: med.duration ?? null,
          specialInstructions: med.specialInstructions ?? null
        });
      }
    }

    return Array.from(seen.values()).sort((a, b) =>
      a.drugName.localeCompare(b.drugName)
    );
  }, [templatesQuery.data]);

  return {
    suggestions,
    isLoading: templatesQuery.isLoading
  };
}
