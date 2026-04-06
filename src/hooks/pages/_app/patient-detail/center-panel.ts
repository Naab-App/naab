import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { buildTreatmentCatalogMap } from '@/components/common/teeth-schema/treatment-colors';
import type {
  TeethData,
  ToothTreatmentCatalogMap
} from '@/components/common/teeth-schema/types';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';

interface UseCenterPanelOptions {
  diagram: TeethDiagramHook;
}

function areStringArraysEqual(left?: string[], right?: string[]): boolean {
  if (left === right) {
    return true;
  }

  if (!left || !right || left.length !== right.length) {
    return false;
  }

  return left.every((value, index) => right[index] === value);
}

function areTeethDataEqual(left: TeethData, right: TeethData): boolean {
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
      areStringArraysEqual(leftTooth.treatmentIds, rightTooth.treatmentIds)
    );
  });
}

function areTreatmentCatalogMapsEqual(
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

export function useCenterPanel(options: UseCenterPanelOptions) {
  const { t } = useTranslation();
  const { isMobile } = useBreakpoint();
  const translate = useCallback((key: string) => t(key), [t]);
  const [openPopoverTooth, setOpenPopoverTooth] = useState<number | null>(null);
  const previousTeethDataRef = useRef<TeethData | null>(null);
  const previousTreatmentCatalogMapRef = useRef<ToothTreatmentCatalogMap | null>(
    null
  );
  const selectedToothNumber = options.diagram.selectedToothNumber;
  const selectTooth = options.diagram.selectTooth;
  const toothTreatmentMap = options.diagram.toothTreatmentMap;
  const treatmentsCatalog = options.diagram.treatmentsCatalog;
  const visits = options.diagram.visits;

  const teethData: TeethData = useMemo(() => {
    const data: TeethData = {};

    for (const [toothNum, info] of Object.entries(toothTreatmentMap)) {
      const num = Number(toothNum);
      data[num] = {
        toothNumber: num,
        status: 'healthy' as const,
        treatmentIds: info.treatmentIds
      };
    }

    const previousTeethData = previousTeethDataRef.current;

    if (previousTeethData && areTeethDataEqual(previousTeethData, data)) {
      return previousTeethData;
    }

    return data;
  }, [toothTreatmentMap]);

  const treatmentCatalogMap: ToothTreatmentCatalogMap = useMemo(() => {
    const fromCatalog = treatmentsCatalog.map(
      (item: {
        id: string;
        name: string;
        code?: string | null;
        color: string;
        isActive?: boolean;
      }) => ({
        id: item.id,
        name: item.name,
        code: item.code ?? null,
        color: item.color,
        isActive: item.isActive !== false
      })
    );

    const fromVisits: Array<{
      id: string;
      name: string;
      code?: string | null;
      color: string;
      isActive: boolean;
    }> = [];
    const seenIds = new Set<string>(fromCatalog.map((t) => t.id));

    for (const visit of visits) {
      for (const tt of visit.toothTreatments) {
        if (!seenIds.has(tt.treatmentId)) {
          seenIds.add(tt.treatmentId);
          fromVisits.push({
            id: tt.treatmentId,
            name: tt.treatmentName,
            code: tt.treatmentCode ?? null,
            color: tt.treatmentColor,
            isActive: true
          });
        }
      }
    }

    const nextTreatmentCatalogMap = buildTreatmentCatalogMap([
      ...fromCatalog,
      ...fromVisits
    ]);
    const previousTreatmentCatalogMap = previousTreatmentCatalogMapRef.current;

    if (
      previousTreatmentCatalogMap &&
      areTreatmentCatalogMapsEqual(
        previousTreatmentCatalogMap,
        nextTreatmentCatalogMap
      )
    ) {
      return previousTreatmentCatalogMap;
    }

    return nextTreatmentCatalogMap;
  }, [treatmentsCatalog, visits]);

  const toothHasTreatments = useCallback(
    (toothNumber: number) => {
      const info = teethData[toothNumber];

      return !!(info && info.treatmentIds?.length);
    },
    [teethData]
  );

  useEffect(() => {
    if (
      !isMobile &&
      openPopoverTooth !== null &&
      !toothHasTreatments(openPopoverTooth)
    ) {
      setOpenPopoverTooth(null);
    }
  }, [isMobile, openPopoverTooth, toothHasTreatments]);

  const handlePopoverOpenChange = useCallback(
    (toothNumber: number, isOpen: boolean) => {
      if (isOpen) {
        if (isMobile || toothHasTreatments(toothNumber)) {
          setOpenPopoverTooth(toothNumber);
        }
      } else {
        setOpenPopoverTooth((prev) => (prev === toothNumber ? null : prev));
        if (selectedToothNumber === toothNumber) {
          selectTooth(toothNumber);
        }
      }
    },
    [isMobile, toothHasTreatments, selectedToothNumber, selectTooth]
  );

  const closePopover = useCallback(() => setOpenPopoverTooth(null), []);

  useEffect(() => {
    previousTeethDataRef.current = teethData;
    previousTreatmentCatalogMapRef.current = treatmentCatalogMap;
  }, [teethData, treatmentCatalogMap]);

  return useMemo(
    () => ({
      translate,
      isMobile,
      openPopoverTooth,
      teethData,
      treatmentCatalogMap,
      toothHasTreatments,
      handlePopoverOpenChange,
      closePopover
    }),
    [
      translate,
      isMobile,
      openPopoverTooth,
      teethData,
      treatmentCatalogMap,
      toothHasTreatments,
      handlePopoverOpenChange,
      closePopover
    ]
  );
}

export type CenterPanelHook = ReturnType<typeof useCenterPanel>;
