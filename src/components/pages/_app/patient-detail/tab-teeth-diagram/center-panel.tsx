import type { ReactNode } from 'react';
import { useMemo } from 'react';

import { useTranslation } from 'react-i18next';

import {
  TeethSchema,
  buildTreatmentCatalogMap,
} from '@/components/common/teeth-schema';
import type { TeethData, ToothTreatmentCatalogMap } from '@/components/common/teeth-schema/types';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import type { TeethDiagramHook } from '@/hooks/pages/_app/patient-detail/teeth-diagram';
import { cn } from '@/utils/common';

import { ToothPopoverContent } from './tooth-popover-content';

interface CenterPanelProps {
  diagram: TeethDiagramHook;
}

export function CenterPanel(props: CenterPanelProps) {
  const { diagram } = props;
  const { t } = useTranslation();

  const teethData: TeethData = useMemo(() => {
    const data: TeethData = {};
    const map = diagram.toothTreatmentMap;

    for (const [toothNum, info] of Object.entries(map)) {
      const num = Number(toothNum);
      data[num] = {
        toothNumber: num,
        status: 'healthy' as const,
        treatmentIds: info.treatmentIds,
      };
    }

    return data;
  }, [diagram.toothTreatmentMap]);

  const treatmentCatalogMap: ToothTreatmentCatalogMap = useMemo(() => {
    return buildTreatmentCatalogMap(
      diagram.treatmentsCatalog.map((item: { id: string; name: string; code?: string | null; color: string; isActive?: boolean }) => ({
        id: item.id,
        name: item.name,
        code: item.code ?? null,
        color: item.color,
        isActive: item.isActive !== false,
      }))
    );
  }, [diagram.treatmentsCatalog]);

  const dimmedTeeth = useMemo(() => {
    if (!diagram.selectedVisitId || !diagram.selectedVisit) return new Set<number>();

    const activeTeeth = new Set<number>();
    for (const tt of diagram.selectedVisit.toothTreatments) {
      activeTeeth.add(tt.toothNumber);
    }
    return activeTeeth;
  }, [diagram.selectedVisitId, diagram.selectedVisit]);

  const renderToothWrapper = (toothNumber: number, toothElement: ReactNode) => {
    const isDimmed = diagram.selectedVisitId && dimmedTeeth.size > 0 && !dimmedTeeth.has(toothNumber);

    return (
      <Popover key={toothNumber}>
        <PopoverTrigger asChild>
          <div className={cn(isDimmed && 'opacity-30 transition-opacity duration-200')}>
            {toothElement}
          </div>
        </PopoverTrigger>
        <PopoverContent className="z-50 w-80 max-h-[min(70vh,24rem)] overflow-hidden p-0" sideOffset={8}>
          <ToothPopoverContent toothNumber={toothNumber} diagram={diagram} t={t} />
        </PopoverContent>
      </Popover>
    );
  };

  return (
    <div className="flex flex-col items-center justify-center h-full p-4 overflow-auto">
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
