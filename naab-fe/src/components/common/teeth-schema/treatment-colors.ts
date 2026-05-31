import type { ToothColorPalette } from '@/@types/common/components/teeth-schema/treatment-colors';
import type {
  ToothData,
  ToothTreatmentCatalogItem,
  ToothTreatmentCatalogMap
} from '@/components/common/teeth-schema/types';
import { normalizeTreatmentScope } from '@/utils/common/treatment-scope';

export type { ToothColorPalette } from '@/@types/common/components/teeth-schema/treatment-colors';

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function normalizeHex(color: string): string {
  const trimmed = color.trim();
  if (!trimmed.startsWith('#')) {
    return `#${trimmed}`.toUpperCase();
  }

  return trimmed.toUpperCase();
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const normalized = normalizeHex(hex);
  const match = /^#([0-9A-F]{6})$/i.exec(normalized);
  if (!match) {
    return null;
  }
  const value = match[1];
  if (!value) {
    return null;
  }
  const r = Number.parseInt(value.slice(0, 2), 16);
  const g = Number.parseInt(value.slice(2, 4), 16);
  const b = Number.parseInt(value.slice(4, 6), 16);

  return { r, g, b };
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (value: number) =>
    clamp(value, 0, 255).toString(16).padStart(2, '0');

  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

function blend(hexA: string, hexB: string, ratio: number): string {
  const rgbA = hexToRgb(hexA);
  const rgbB = hexToRgb(hexB);
  if (!rgbA || !rgbB) {
    return normalizeHex(hexA);
  }

  const weight = clamp(ratio, 0, 1);
  const r = Math.round(rgbA.r * (1 - weight) + rgbB.r * weight);
  const g = Math.round(rgbA.g * (1 - weight) + rgbB.g * weight);
  const b = Math.round(rgbA.b * (1 - weight) + rgbB.b * weight);

  return rgbToHex(r, g, b);
}

export function createTreatmentToothPalette(color: string): ToothColorPalette {
  const accent = normalizeHex(color);

  return {
    fill: blend(accent, '#FFFFFF', 0.78),
    accent
  };
}

const TREATMENT_SCOPE_COLOR_PRIORITY = {
  full_mouth: 0,
  jaw: 1,
  tooth: 2
} as const;

function getTreatmentColorPriority(treatment: ToothTreatmentCatalogItem) {
  const scope = normalizeTreatmentScope(treatment.scope);

  return TREATMENT_SCOPE_COLOR_PRIORITY[scope];
}

export function buildTreatmentCatalogMap(
  treatments: ToothTreatmentCatalogItem[]
): ToothTreatmentCatalogMap {
  return treatments.reduce<ToothTreatmentCatalogMap>((map, treatment) => {
    map[treatment.id] = treatment;

    return map;
  }, {});
}

function getHighestPriorityAssignedTreatment(
  tooth: Pick<ToothData, 'treatmentIds'> | undefined,
  catalogMap?: ToothTreatmentCatalogMap
): ToothTreatmentCatalogItem | null {
  if (!tooth?.treatmentIds?.length || !catalogMap) {
    return null;
  }

  let selectedTreatment: ToothTreatmentCatalogItem | null = null;
  let selectedPriority = -1;

  for (let index = tooth.treatmentIds.length - 1; index >= 0; index -= 1) {
    const treatmentId = tooth.treatmentIds[index];
    if (!treatmentId) {
      continue;
    }

    const treatment = catalogMap[treatmentId];
    if (treatment) {
      const priority = getTreatmentColorPriority(treatment);

      if (priority > selectedPriority) {
        selectedTreatment = treatment;
        selectedPriority = priority;
      }

      if (priority === TREATMENT_SCOPE_COLOR_PRIORITY.tooth) {
        return selectedTreatment;
      }
    }
  }

  return selectedTreatment;
}

export function resolveToothPaletteFromTreatments(
  tooth: Pick<ToothData, 'treatmentIds'> | undefined,
  catalogMap?: ToothTreatmentCatalogMap
): ToothColorPalette | undefined {
  const treatment = getHighestPriorityAssignedTreatment(tooth, catalogMap);
  if (!treatment) {
    return undefined;
  }

  return createTreatmentToothPalette(treatment.color);
}
