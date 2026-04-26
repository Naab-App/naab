import { useMemo } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { useQuery } from '@/lib/convex/convex-react-bindings';
import { useConvexActiveClinic } from '@/hooks/common/convex-medicines';

export interface MedicationSuggestion {
  drugName: string;
  dosage: string | null;
  route: string | null;
  frequency: string | null;
  duration: string | null;
  specialInstructions: string | null;
}

export function useMedicationSuggestions() {
  const convexActiveClinic = useConvexActiveClinic();
  const suggestionsQuery = useQuery(
    convexApi.medicines.listSuggestions,
    convexActiveClinic.activeClinicId === null
      ? 'skip'
      : { clinicId: convexActiveClinic.activeClinicId }
  );

  const suggestions = useMemo(() => {
    return (suggestionsQuery?.data ?? []) as MedicationSuggestion[];
  }, [suggestionsQuery]);

  return {
    suggestions,
    isLoading:
      convexActiveClinic.activeClinicId !== null &&
      suggestionsQuery === undefined
  };
}
