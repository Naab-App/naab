import type { TreatmentFormInputSchema } from '@/schemas/pages/_app/treatments/treatment-dialog';
import { DEFAULT_TREATMENT_SCOPE } from '@naab/shared/clinical';

function getRandomTreatmentColorHex(): string {
  const hue = Math.floor(Math.random() * 360);
  const saturation = 60 + Math.floor(Math.random() * 25);
  const lightness = 45 + Math.floor(Math.random() * 15);

  return hslToHex(hue, saturation, lightness);
}

function hslToHex(h: number, s: number, l: number): string {
  const sNorm = s / 100;
  const lNorm = l / 100;
  const a = sNorm * Math.min(lNorm, 1 - lNorm);

  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const color = lNorm - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);

    return Math.round(255 * color)
      .toString(16)
      .padStart(2, '0');
  };

  return `#${f(0)}${f(8)}${f(4)}`.toUpperCase();
}

export function getTreatmentCreateFormDefaults(): TreatmentFormInputSchema {
  return {
    name: '',
    price: '',
    color: getRandomTreatmentColorHex(),
    scope: DEFAULT_TREATMENT_SCOPE,
    isActive: true,
    sortOrder: 0
  };
}
