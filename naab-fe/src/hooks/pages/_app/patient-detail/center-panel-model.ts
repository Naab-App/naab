import { buildTreatmentCatalogMap } from '@/components/common/teeth-schema/treatment-colors';
import type {
  TeethData,
  ToothTreatmentCatalogItem,
  ToothTreatmentCatalogMap
} from '@/components/common/teeth-schema/types';
import type { VisitResponse } from '@/lib/convex/data/visits';
import type {
  ToothTreatmentMap,
  TreatmentCatalogItem
} from '@/hooks/pages/_app/patient-detail/teeth-diagram/visit-model';
import { areArraysEqual } from '@/utils/common/arrays';

export function areTeethDataEqual(left: TeethData, right: TeethData): boolean {
  const leftKeys = Object.keys(left);
  const rightKeys = Object.keys(right);

  if (leftKeys.length !== rightKeys.length) {
    return false;
  }

  return leftKeys.every((key) => {
    const leftTooth = left[Number(key)];
    const rightTooth = right[Number(key)];

    if (!leftTooth || !rightTooth) {
      return false;
    }

    return (
      leftTooth.toothNumber === rightTooth.toothNumber &&
      leftTooth.status === rightTooth.status &&
      (leftTooth.comment ?? null) === (rightTooth.comment ?? null) &&
      areArraysEqual(leftTooth.treatmentIds, rightTooth.treatmentIds)
    );
  });
}

export function areTreatmentCatalogMapsEqual(
  left: ToothTreatmentCatalogMap,
  right: ToothTreatmentCatalogMap
): boolean {
  const leftKeys = Object.keys(left);
  const rightKeys = Object.keys(right);

  if (leftKeys.length !== rightKeys.length) {
    return false;
  }

  return leftKeys.every((key) => {
    const leftItem = left[key];
    const rightItem = right[key];

    if (!leftItem || !rightItem) {
      return false;
    }

    return (
      leftItem.id === rightItem.id &&
      leftItem.name === rightItem.name &&
      (leftItem.code ?? null) === (rightItem.code ?? null) &&
      leftItem.color === rightItem.color &&
      leftItem.isActive === rightItem.isActive
    );
  });
}

function toToothTreatmentCatalogItem(
  item: TreatmentCatalogItem
): ToothTreatmentCatalogItem {
  return {
    id: item.id,
    name: item.name,
    code: item.code ?? null,
    color: item.color,
    isActive: item.isActive ?? true
  };
}

function collectVisitTreatmentCatalogItems(
  visits: VisitResponse[],
  seenIds: Set<string>
): ToothTreatmentCatalogItem[] {
  const fromVisits: ToothTreatmentCatalogItem[] = [];

  for (const visit of visits) {
    for (const toothTreatment of visit.toothTreatments) {
      if (seenIds.has(toothTreatment.treatmentId)) {
        continue;
      }

      seenIds.add(toothTreatment.treatmentId);
      fromVisits.push({
        id: toothTreatment.treatmentId,
        name: toothTreatment.treatmentName,
        code: toothTreatment.treatmentCode ?? null,
        color: toothTreatment.treatmentColor,
        isActive: true
      });
    }
  }

  return fromVisits;
}

export function buildTeethDataFromToothTreatmentMap(
  toothTreatmentMap: ToothTreatmentMap
): TeethData {
  const data: TeethData = {};

  for (const [toothNum, info] of Object.entries(toothTreatmentMap)) {
    const num = Number(toothNum);
    data[num] = {
      toothNumber: num,
      status: 'healthy',
      treatmentIds: info.treatmentIds
    };
  }

  return data;
}

export function buildCenterPanelTreatmentCatalogMap(
  treatmentsCatalog: TreatmentCatalogItem[],
  visits: VisitResponse[]
): ToothTreatmentCatalogMap {
  const fromCatalog = treatmentsCatalog.map(toToothTreatmentCatalogItem);
  const seenIds = new Set(fromCatalog.map((item) => item.id));
  const fromVisits = collectVisitTreatmentCatalogItems(visits, seenIds);

  return buildTreatmentCatalogMap([...fromCatalog, ...fromVisits]);
}
