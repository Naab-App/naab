import type { ToothColorPalette } from '@/@types/common/components/teeth-schema/treatment-colors';
import type { Rgb } from '@/@types/common/utils/accessible-accent-text';
import type {
  ToothData,
  ToothTreatmentCatalogItem,
  ToothTreatmentCatalogMap
} from '@/components/common/teeth-schema/types';
import {
  mixSrgb,
  parseHexColor,
  rgbToHex
} from '@/utils/common/accessible-accent-text';

export type { ToothColorPalette } from '@/@types/common/components/teeth-schema/treatment-colors';

const WHITE: Rgb = { r: 255, g: 255, b: 255 };
const FILL_TINT = 0.78;

function createTreatmentToothPalette(color: string): ToothColorPalette {
  const rgb = parseHexColor(color);
  const accent = (rgb ? rgbToHex(rgb) : `#${color.trim().replace(/^#/, '')}`).toUpperCase();

  return {
    accent,
    fill: rgb ? rgbToHex(mixSrgb(rgb, WHITE, FILL_TINT)).toUpperCase() : accent
  };
}

export function buildTreatmentCatalogMap(
  treatments: ToothTreatmentCatalogItem[]
): ToothTreatmentCatalogMap {
  return Object.fromEntries(
    treatments.map((treatment) => [treatment.id, treatment])
  );
}

export function resolveToothPaletteFromTreatments(
  tooth: Pick<ToothData, 'treatmentIds'> | undefined,
  catalogMap?: ToothTreatmentCatalogMap
): ToothColorPalette | undefined {
  const treatmentIds = tooth?.treatmentIds;
  if (!treatmentIds?.length || !catalogMap) {
    return undefined;
  }

  for (let index = treatmentIds.length - 1; index >= 0; index -= 1) {
    const treatmentId = treatmentIds[index];
    const treatment = treatmentId ? catalogMap[treatmentId] : undefined;
    if (treatment) {
      return createTreatmentToothPalette(treatment.color);
    }
  }

  return undefined;
}
