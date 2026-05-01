import { hooks as medicinesHooks } from '@/lib/convex/data/medicines';

export function useMedicationSuggestions() {
  return medicinesHooks.useGetMedicationSuggestions();
}
