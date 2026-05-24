import type { TreatmentFormSchema } from '@/schemas/pages/_app/treatments/treatment-dialog';
import { parseNumeric } from '@naab/shared/numbers';

export function getTreatmentFormValuesFromRow(treatment: {
  name: string;
  price: string;
  color: string;
  isActive: boolean;
}): TreatmentFormSchema {
  return {
    name: treatment.name,
    price: parseNumeric(treatment.price),
    color: treatment.color,
    isActive: treatment.isActive,
    sortOrder: 0
  };
}
