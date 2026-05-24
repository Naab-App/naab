import type { TreatmentFormInputSchema } from '@/schemas/pages/_app/treatments/treatment-dialog';

const TREATMENT_CREATE_COLOR_PALETTE = [
  '#2E6ACD',
  '#4F46E5',
  '#2563EB',
  '#0D9488',
  '#059669',
  '#CA8A04',
  '#EA580C',
  '#DC2626',
  '#DB2777',
  '#9333EA'
] as const;

function pickRandomTreatmentColorHex(): string {
  const index = Math.floor(Math.random() * TREATMENT_CREATE_COLOR_PALETTE.length);

  return TREATMENT_CREATE_COLOR_PALETTE[index]!;
}

export function getTreatmentCreateFormDefaults(): TreatmentFormInputSchema {
  return {
    name: '',
    price: '',
    color: pickRandomTreatmentColorHex(),
    isActive: true,
    sortOrder: 0
  };
}
