import { useCallback, useEffect, useMemo, useState } from 'react';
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

export function useCenterPanel(options: UseCenterPanelOptions) {
  const { t } = useTranslation();
  const { isMobile } = useBreakpoint();
  const translate = useCallback((key: string) => t(key), [t]);
  const [openPopoverTooth, setOpenPopoverTooth] = useState<number | null>(null);

  const teethData: TeethData = useMemo(() => {
    const data: TeethData = {};
    const map = options.diagram.toothTreatmentMap;

    for (const [toothNum, info] of Object.entries(map)) {
      const num = Number(toothNum);
      data[num] = {
        toothNumber: num,
        status: 'healthy' as const,
        treatmentIds: info.treatmentIds
      };
    }

    return data;
  }, [options.diagram.toothTreatmentMap]);

  const treatmentCatalogMap: ToothTreatmentCatalogMap = useMemo(() => {
    const fromCatalog = options.diagram.treatmentsCatalog.map(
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

    for (const visit of options.diagram.visits) {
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

    return buildTreatmentCatalogMap([...fromCatalog, ...fromVisits]);
  }, [options.diagram.treatmentsCatalog, options.diagram.visits]);

  const toothHasTreatments = useCallback(
    (toothNumber: number) => {
      const info = options.diagram.toothTreatmentMap[toothNumber];

      return !!(info && info.treatmentIds.length > 0);
    },
    [options.diagram.toothTreatmentMap]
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
        if (options.diagram.selectedToothNumber === toothNumber) {
          options.diagram.selectTooth(toothNumber);
        }
      }
    },
    [isMobile, toothHasTreatments, options.diagram]
  );

  const closePopover = useCallback(() => setOpenPopoverTooth(null), []);

  return {
    translate,
    isMobile,
    openPopoverTooth,
    teethData,
    treatmentCatalogMap,
    toothHasTreatments,
    handlePopoverOpenChange,
    closePopover
  };
}

export type CenterPanelHook = ReturnType<typeof useCenterPanel>;
