import type { ReactNode } from 'react';
import { useCallback, useMemo } from 'react';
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

  const renderToothWrapper = useCallback(
    (toothNumber: number, toothElement: ReactNode, config: ToothConfig) => {
      return (
        <DroppableToothWrapper
          key={toothNumber}
          toothNumber={toothNumber}
          config={config}
          isDragActive={isDragActive}
        >
          {isDragActive ? (
            toothElement
          ) : (
            <Popover
              onOpenChange={(isOpen) => {
                if (
                  !isOpen &&
                  diagram.selectedToothNumber === toothNumber
                ) {
                  diagram.selectTooth(toothNumber);
                }
              }}
            >
              <PopoverTrigger asChild>{toothElement}</PopoverTrigger>
              <PopoverContent
                className="z-50 w-96 max-h-[min(80vh,32rem)] overflow-hidden p-0"
                sideOffset={8}
              >
                <ToothPopoverContent
                  toothNumber={toothNumber}
                  diagram={diagram}
                  t={translate}
                />
              </PopoverContent>
            </Popover>
          )}
        </DroppableToothWrapper>
      );
    },
    [diagram, translate, isDragActive]
  );

  return (
    <div className="relative flex h-full flex-col items-center justify-center overflow-auto p-4">
      {isDragActive && (
        <div className="pointer-events-none absolute top-3 z-20 rounded-full border border-border-default/70 bg-background-default/95 px-3 py-1 text-xs font-medium text-text-secondary shadow-sm">
          {t('teethDiagram.dragToApply')}
        </div>
      )}
      <TeethSchema
        selectedTooth={diagram.selectedToothNumber}
        onToothSelect={diagram.selectTooth}
        teethData={teethData}
        treatmentCatalogMap={treatmentCatalogMap}
        renderToothWrapper={renderToothWrapper}
      />
    </div>
  );
}
