import type { DentitionMode, TreatmentScope } from '@naab/shared/clinical';
import type { TFunction } from 'i18next';
import {
  getJawForTooth,
  normalizeToothNumbers,
  normalizeTreatmentScope
} from '@/utils/common/treatment-scope';

export interface TreatmentPlacementLabelInput {
  scope?: TreatmentScope | null;
  toothNumber: number;
  toothNumbers?: readonly number[] | null;
  dentition?: DentitionMode;
  placements?: ReadonlyArray<{
    scope?: TreatmentScope | null;
    toothNumber: number;
    toothNumbers?: readonly number[] | null;
  }>;
}

function formatSinglePlacementLabel(
  t: TFunction,
  input: {
    scope?: TreatmentScope | null;
    toothNumber: number;
    toothNumbers?: readonly number[] | null;
    dentition: DentitionMode;
  }
): string {
  const scope = normalizeTreatmentScope(input.scope);
  const toothNumbers = normalizeToothNumbers(
    input.toothNumber,
    input.toothNumbers
  );

  if (scope === 'full_mouth') {
    return t('common.treatmentPlacement.fullMouth');
  }

  if (scope === 'jaw') {
    const anchorTooth = toothNumbers[0] ?? input.toothNumber;
    const jaw = getJawForTooth(anchorTooth, input.dentition);

    return jaw === 'upper'
      ? t('common.treatmentPlacement.upperJaw')
      : t('common.treatmentPlacement.lowerJaw');
  }

  if (toothNumbers.length > 1) {
    return t('common.treatmentPlacement.multipleTeeth', {
      count: toothNumbers.length
    });
  }

  return t('common.treatmentPlacement.tooth', {
    number: toothNumbers[0] ?? input.toothNumber
  });
}

export function formatTreatmentPlacementLabel(
  t: TFunction,
  input: TreatmentPlacementLabelInput
): string | null {
  const dentition = input.dentition ?? 'adult';
  const placements = input.placements;

  if (placements && placements.length > 1) {
    const uniqueLabels = new Set(
      placements.map((placement) =>
        formatSinglePlacementLabel(t, {
          scope: placement.scope,
          toothNumber: placement.toothNumber,
          toothNumbers: placement.toothNumbers,
          dentition
        })
      )
    );

    if (uniqueLabels.size === 1) {
      return uniqueLabels.values().next().value ?? null;
    }

    return t('common.treatmentPlacement.multiplePlacements', {
      count: placements.length
    });
  }

  return formatSinglePlacementLabel(t, {
    scope: input.scope,
    toothNumber: input.toothNumber,
    toothNumbers: input.toothNumbers,
    dentition
  });
}

export function formatTreatmentPlacementRemovalLabel(
  t: TFunction,
  input: TreatmentPlacementLabelInput
): string {
  const placementLabel = formatTreatmentPlacementLabel(t, input);

  if (!placementLabel) {
    return t('common.treatmentPlacement.removeTreatment');
  }

  return t('common.treatmentPlacement.removeFromPlacement', {
    placement: placementLabel
  });
}

export function isSharedTreatmentPlacement(
  input: Pick<TreatmentPlacementLabelInput, 'scope' | 'toothNumbers'> & {
    toothNumber?: number;
  }
): boolean {
  const scope = normalizeTreatmentScope(input.scope);
  const toothNumbers = normalizeToothNumbers(
    input.toothNumber ?? input.toothNumbers?.[0] ?? 0,
    input.toothNumbers
  );

  return scope !== 'tooth' || toothNumbers.length > 1;
}
