import type { ReactNode } from 'react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  TeethSchema,
  type ToothConfig
} from '@/components/common/teeth-schema/teeth-schema';
import { buildTreatmentCatalogMap } from '@/components/common/teeth-schema/treatment-colors';
import type {
  TeethData,
  ToothTreatmentCatalogMap
} from '@/components/common/teeth-schema/types';
import { DroppableToothWrapper } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/droppable-tooth-wrapper';
import { ToothPopoverContent } from '@/components/pages/_app/patient-detail/tab-teeth-diagram/tooth-popover-content';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';

interface CenterPanelProps {
  diagram: TeethDiagramHook;
  isDragActive: boolean;
}

export function CenterPanel(props: CenterPanelProps) {
  const { diagram, isDragActive } = props;
  const { t } = useTranslation();
  const translate = useCallback((key: string) => t(key), [t]);
  const [openPopoverTooth, setOpenPopoverTooth] = useState<number | null>(null);

  const teethData: TeethData = useMemo(() => {
    const data: TeethData = {};
    const map = diagram.toothTreatmentMap;

    for (const [toothNum, info] of Object.entries(map)) {
      const num = Number(toothNum);
      data[num] = {
        toothNumber: num,
        status: 'healthy' as const,
        treatmentIds: info.treatmentIds
      };
    }

    return data;
  }, [diagram.toothTreatmentMap]);

  const treatmentCatalogMap: ToothTreatmentCatalogMap = useMemo(() => {
    return buildTreatmentCatalogMap(
      diagram.treatmentsCatalog.map(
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
      )
    );
  }, [diagram.treatmentsCatalog]);

  const toothHasTreatments = useCallback(
    (toothNumber: number) => {
      const info = diagram.toothTreatmentMap[toothNumber];

      return !!(info && info.treatmentIds.length > 0);
    },
    [diagram.toothTreatmentMap]
  );

  useEffect(() => {
    if (openPopoverTooth !== null && !toothHasTreatments(openPopoverTooth)) {
      setOpenPopoverTooth(null);
    }
  }, [openPopoverTooth, toothHasTreatments]);

  const handlePopoverOpenChange = useCallback(
    (toothNumber: number, isOpen: boolean) => {
      if (isOpen) {
        if (toothHasTreatments(toothNumber)) {
          setOpenPopoverTooth(toothNumber);
        }
      } else {
        setOpenPopoverTooth((prev) => (prev === toothNumber ? null : prev));
        if (diagram.selectedToothNumber === toothNumber) {
          diagram.selectTooth(toothNumber);
        }
      }
    },
    [toothHasTreatments, diagram]
  );

  const renderToothWrapper = useCallback(
    (toothNumber: number, toothElement: ReactNode, config: ToothConfig) => {
      const hasTreatments = toothHasTreatments(toothNumber);
      const isPopoverOpen = openPopoverTooth === toothNumber && hasTreatments;

      return (
        <DroppableToothWrapper
          key={toothNumber}
          toothNumber={toothNumber}
          config={config}
          isDragActive={isDragActive}
        >
          {isDragActive ? (
            toothElement
          ) : hasTreatments ? (
            <Popover
              open={isPopoverOpen}
              onOpenChange={(isOpen) =>
                handlePopoverOpenChange(toothNumber, isOpen)
              }
            >
              <PopoverTrigger asChild>{toothElement}</PopoverTrigger>
              <PopoverContent
                className="z-50 w-72 max-h-[min(80vh,32rem)] overflow-hidden p-0"
                sideOffset={8}
              >
                <ToothPopoverContent
                  toothNumber={toothNumber}
                  diagram={diagram}
                  t={translate}
                  onEmpty={() => setOpenPopoverTooth(null)}
                />
              </PopoverContent>
            </Popover>
          ) : (
            toothElement
          )}
        </DroppableToothWrapper>
      );
    },
    [
      diagram,
      translate,
      isDragActive,
      toothHasTreatments,
      openPopoverTooth,
      handlePopoverOpenChange
    ]
  );

  return (
    <div className="relative flex h-full flex-col items-center justify-center overflow-auto p-4">
      <TeethSchema
        selectedTooth={openPopoverTooth}
        onToothSelect={diagram.selectTooth}
        teethData={teethData}
        treatmentCatalogMap={treatmentCatalogMap}
        getToothHasHoverEffect={toothHasTreatments}
        renderToothWrapper={renderToothWrapper}
      />
    </div>
  );
}
