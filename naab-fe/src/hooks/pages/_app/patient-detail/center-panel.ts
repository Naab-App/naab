import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { buildTreatmentCatalogMap } from '@/components/common/teeth-schema/treatment-colors';
import type {
  TeethData,
  ToothTreatmentCatalogMap
} from '@/components/common/teeth-schema/types';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { getVisitDentition } from '@/hooks/pages/_app/patient-detail/teeth-diagram/visit-model';
import { areArraysEqual } from '@/utils/common/arrays';
import { normalizeTreatmentScope } from '@/utils/common/treatment-scope';

interface CenterPanelPropsHook {
  diagram: TeethDiagramHook;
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
      areArraysEqual(leftTooth.treatmentIds, rightTooth.treatmentIds)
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
      normalizeTreatmentScope(leftItem.scope) ===
        normalizeTreatmentScope(rightItem.scope) &&
      leftItem.isActive === rightItem.isActive
    );
  });
}

export function useCenterPanel(props: CenterPanelPropsHook) {
  const { t } = useTranslation();
  const { isMobile } = useBreakpoint();
  const translate = useCallback((key: string) => t(key), [t]);
  const [openPopoverTooth, setOpenPopoverTooth] = useState<number | null>(null);
  const previousTeethDataRef = useRef<TeethData | null>(null);
  const previousTreatmentCatalogMapRef =
    useRef<ToothTreatmentCatalogMap | null>(null);
  const selectedToothNumber = props.diagram.selectedToothNumber;
  const selectTooth = props.diagram.selectTooth;
  const toothTreatmentMap = props.diagram.toothTreatmentMap;
  const selectedVisit = props.diagram.selectedVisit;
  const visits = props.diagram.visits;
  const activeDentition = props.diagram.activeDentition;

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
    const visitsToRender = selectedVisit
      ? [selectedVisit]
      : visits.filter(
          (visit) => getVisitDentition(visit) === activeDentition
        );

    const fromPlacements = visitsToRender.flatMap((visit) =>
      visit.toothTreatments.map((tt) => ({
        id: tt.id,
        name: tt.treatmentName,
        code: tt.treatmentCode ?? null,
        color: tt.treatmentColor,
        scope: tt.scope,
        isActive: true
      }))
    );

    const nextTreatmentCatalogMap = buildTreatmentCatalogMap(fromPlacements);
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
  }, [activeDentition, selectedVisit, visits]);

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

  useEffect(() => {
    setOpenPopoverTooth(null);
  }, [activeDentition]);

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
