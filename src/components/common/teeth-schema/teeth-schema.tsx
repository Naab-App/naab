import type { ReactNode } from 'react';
import { ToothSchema } from '@/components/common/teeth-schema/tooth-schema';
import { resolveToothPaletteFromTreatments } from '@/components/common/teeth-schema/treatment-colors';
import type {
  TeethData,
  ToothStatus,
  ToothTreatmentCatalogMap
} from '@/components/common/teeth-schema/types';
import { cn } from '@/utils/common/cn';

export interface ToothConfig {
  tooth: number;
  size: number;
  className: string;
}

interface TeethSchemaProps {
  selectedTooth?: number | null;
  onToothSelect?: (toothNumber: number) => void;

  getToothStatus?: (toothNumber: number) => ToothStatus;
  teethData?: TeethData;
  treatmentCatalogMap?: ToothTreatmentCatalogMap;

  orientation?: 'vertical' | 'horizontal';

  getToothHasHoverEffect?: (toothNumber: number) => boolean;

  renderToothWrapper?: (
    toothNumber: number,
    toothElement: ReactNode,
    config: ToothConfig
  ) => ReactNode;
}

const TEETH_CONFIG = [
  { tooth: 21, size: 33, className: 'absolute left-34.5 top-2.5' },
  { tooth: 22, size: 30, className: 'absolute left-42 top-4' },
  { tooth: 23, size: 36, className: 'absolute left-46.5 top-7.5' },
  { tooth: 24, size: 38, className: 'absolute left-50 top-12.5' },
  { tooth: 25, size: 40, className: 'absolute left-52.5 top-18.5' },
  { tooth: 26, size: 47, className: 'absolute left-54.5 top-24.5' },
  { tooth: 27, size: 47, className: 'absolute left-55.5 top-34.5' },
  { tooth: 28, size: 43, className: 'absolute left-56.5 top-44.5' },
  { tooth: 11, size: 35, className: 'absolute left-26 top-2.5' },
  { tooth: 12, size: 31, className: 'absolute left-19 top-4' },
  { tooth: 13, size: 35, className: 'absolute left-14 top-8' },
  { tooth: 14, size: 40, className: 'absolute left-9.5 top-12.5' },
  { tooth: 15, size: 40, className: 'absolute left-6.5 top-18.5' },
  { tooth: 16, size: 47, className: 'absolute left-3 top-24.5' },
  { tooth: 17, size: 47, className: 'absolute left-2 top-34.5' },
  { tooth: 18, size: 45, className: 'absolute left-1 top-44' },
  { tooth: 48, size: 45, className: 'absolute left-2 top-62' },
  { tooth: 47, size: 45, className: 'absolute left-2 top-71' },
  { tooth: 46, size: 48, className: 'absolute left-3 top-80.5' },
  { tooth: 45, size: 43, className: 'absolute left-6 top-90' },
  { tooth: 44, size: 39, className: 'absolute left-9.5 top-95' },
  { tooth: 43, size: 35, className: 'absolute left-14 top-99.5' },
  { tooth: 42, size: 30, className: 'absolute left-19.5 top-102.5' },
  { tooth: 41, size: 34, className: 'absolute left-26.5 top-103' },
  { tooth: 31, size: 34, className: 'absolute left-34.5 top-103' },
  { tooth: 32, size: 30, className: 'absolute left-42 top-102.5' },
  { tooth: 33, size: 35, className: 'absolute left-46.5 top-100' },
  { tooth: 34, size: 40, className: 'absolute left-50 top-95' },
  { tooth: 35, size: 40, className: 'absolute left-52.5 top-90' },
  { tooth: 36, size: 48, className: 'absolute left-54.5 top-80.5' },
  { tooth: 37, size: 48, className: 'absolute left-55.5 top-70.5' },
  { tooth: 38, size: 42, className: 'absolute left-57 top-62' }
];

export function TeethSchema(props: TeethSchemaProps) {
  const {
    orientation: orientationProp,
    selectedTooth,
    onToothSelect,
    getToothStatus,
    teethData,
    treatmentCatalogMap,
    getToothHasHoverEffect,
    renderToothWrapper
  } = props;

  const orientation = orientationProp ?? 'vertical';
  const isHorizontal = orientation === 'horizontal';

  const getStatus = (toothNumber: number): ToothStatus => {
    if (teethData?.[toothNumber]) {
      return teethData[toothNumber].status;
    }

    return getToothStatus ? getToothStatus(toothNumber) : 'healthy';
  };

  return (
    <div
      className={cn(
        'relative flex items-center justify-center scale-[1.2] overflow-hidden select-none',
        isHorizontal ? 'h-44 sm:h-52 md:h-64 w-full' : 'h-vw w-68'
      )}
    >
      <div
        className={cn(
          'relative h-114 w-68',
          isHorizontal &&
            'rotate-90 origin-center scale-[0.55] sm:scale-[0.70] md:scale-[0.85] relative left-0 top-0.5'
        )}
      >
        {TEETH_CONFIG.map((config) => {
          const toothNumber = config.tooth;
          const toothData = teethData?.[toothNumber];
          const customColors = resolveToothPaletteFromTreatments(
            toothData,
            treatmentCatalogMap
          );
          if (renderToothWrapper) {
            const hasHoverEffect = getToothHasHoverEffect
              ? getToothHasHoverEffect(toothNumber)
              : true;

            return renderToothWrapper(
              toothNumber,
              <ToothSchema
                key={toothNumber}
                config={{ tooth: config.tooth, size: config.size }}
                status={getStatus(toothNumber)}
                customColors={customColors}
                isSelected={selectedTooth === toothNumber}
                hasHoverEffect={hasHoverEffect}
                onClick={onToothSelect}
              />,
              config
            );
          }

          return (
            <ToothSchema
              key={toothNumber}
              config={config}
              status={getStatus(toothNumber)}
              customColors={customColors}
              isSelected={selectedTooth === toothNumber}
              onClick={onToothSelect}
            />
          );
        })}
      </div>
    </div>
  );
}

export { TEETH_CONFIG };
