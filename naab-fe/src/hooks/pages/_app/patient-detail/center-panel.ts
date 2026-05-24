import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type {
  TeethData,
  ToothTreatmentCatalogMap
} from '@/components/common/teeth-schema/types';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import {
  areTeethDataEqual,
  areTreatmentCatalogMapsEqual,
  buildCenterPanelTreatmentCatalogMap,
  buildTeethDataFromToothTreatmentMap
} from '@/hooks/pages/_app/patient-detail/center-panel-model';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';

interface CenterPanelPropsHook {
  diagram: TeethDiagramHook;
}

export function useCenterPanel(props: CenterPanelPropsHook) {
  const { isMobile } = useBreakpoint();
  const [openPopoverTooth, setOpenPopoverTooth] = useState<number | null>(null);
  const previousTeethDataRef = useRef<TeethData | null>(null);
  const previousTreatmentCatalogMapRef =
    useRef<ToothTreatmentCatalogMap | null>(null);

  const teethData = useMemo(() => {
    const nextTeethData = buildTeethDataFromToothTreatmentMap(
      props.diagram.toothTreatmentMap
    );
    const previousTeethData = previousTeethDataRef.current;

    if (previousTeethData && areTeethDataEqual(previousTeethData, nextTeethData)) {
      return previousTeethData;
    }

    return nextTeethData;
  }, [props.diagram.toothTreatmentMap]);

  const treatmentCatalogMap = useMemo(() => {
    const nextTreatmentCatalogMap = buildCenterPanelTreatmentCatalogMap(
      props.diagram.treatmentsCatalog,
      props.diagram.visits
    );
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
  }, [props.diagram.treatmentsCatalog, props.diagram.visits]);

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
  }, [props.diagram.activeDentition]);

  const handlePopoverOpenChange = useCallback(
    (toothNumber: number, isOpen: boolean) => {
      if (isOpen) {
        if (isMobile || toothHasTreatments(toothNumber)) {
          setOpenPopoverTooth(toothNumber);
        }

        return;
      }

      setOpenPopoverTooth((prev) => (prev === toothNumber ? null : prev));
      if (props.diagram.selectedToothNumber === toothNumber) {
        props.diagram.selectTooth(toothNumber);
      }
    },
    [
      isMobile,
      toothHasTreatments,
      props.diagram.selectedToothNumber,
      props.diagram.selectTooth
    ]
  );

  const closePopover = useCallback(() => setOpenPopoverTooth(null), []);

  useEffect(() => {
    previousTeethDataRef.current = teethData;
    previousTreatmentCatalogMapRef.current = treatmentCatalogMap;
  }, [teethData, treatmentCatalogMap]);

  return {
    isMobile,
    openPopoverTooth,
    teethData,
    treatmentCatalogMap,
    toothHasTreatments,
    handlePopoverOpenChange,
    closePopover
  };
}
