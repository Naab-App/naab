import type { CSSProperties, ReactNode } from 'react';
import { memo } from 'react';
import { ToothSchema } from '@/components/common/teeth-schema/tooth-schema';
import { resolveToothPaletteFromTreatments } from '@/components/common/teeth-schema/treatment-colors';
import type {
  TeethData,
  ToothStatus,
  ToothTreatmentCatalogMap
} from '@/components/common/teeth-schema/types';
import { cn } from '@/utils/common/cn';

interface LabelOffset {
  x: number;
  y: number;
}

export interface ToothConfig {
  tooth: number;
  size: number;
  className: string;
  labelOffset: LabelOffset;
}

interface TeethSchemaProps {
  selectedTooth?: number | null;
  onToothSelect?: (toothNumber: number) => void;

  getToothStatus?: (toothNumber: number) => ToothStatus;
  teethData?: TeethData;
  treatmentCatalogMap?: ToothTreatmentCatalogMap;

  orientation?: 'vertical' | 'horizontal';
  showNumbers?: boolean;

  getToothHasHoverEffect?: (toothNumber: number) => boolean;

  renderToothWrapper?: (
    toothNumber: number,
    toothElement: ReactNode,
    config: ToothConfig
  ) => ReactNode;
}

const TEETH_CONFIG: ToothConfig[] = [
  {
    tooth: 11,
    size: 35,
    className: 'absolute left-26 top-2.5',
    labelOffset: { x: -5, y: -52 }
  },
  {
    tooth: 12,
    size: 31,
    className: 'absolute left-19 top-4',
    labelOffset: { x: -17, y: -47 }
  },
  {
    tooth: 13,
    size: 35,
    className: 'absolute left-14 top-8',
    labelOffset: { x: -29, y: -41 }
  },
  {
    tooth: 14,
    size: 40,
    className: 'absolute left-9.5 top-12.5',
    labelOffset: { x: -38, y: -32 }
  },
  {
    tooth: 15,
    size: 40,
    className: 'absolute left-6.5 top-18.5',
    labelOffset: { x: -46, y: -21 }
  },
  {
    tooth: 16,
    size: 47,
    className: 'absolute left-3 top-24.5',
    labelOffset: { x: -49, y: -9 }
  },
  {
    tooth: 17,
    size: 47,
    className: 'absolute left-2 top-34.5',
    labelOffset: { x: -58, y: -5 }
  },
  {
    tooth: 18,
    size: 45,
    className: 'absolute left-1 top-44',
    labelOffset: { x: -55, y: 5 }
  },

  {
    tooth: 21,
    size: 33,
    className: 'absolute left-34.5 top-2.5',
    labelOffset: { x: 3, y: -51 }
  },
  {
    tooth: 22,
    size: 30,
    className: 'absolute left-42 top-4',
    labelOffset: { x: 17, y: -47 }
  },
  {
    tooth: 23,
    size: 36,
    className: 'absolute left-46.5 top-7.5',
    labelOffset: { x: 29, y: -41 }
  },
  {
    tooth: 24,
    size: 38,
    className: 'absolute left-50 top-12.5',
    labelOffset: { x: 38, y: -32 }
  },
  {
    tooth: 25,
    size: 40,
    className: 'absolute left-52.5 top-18.5',
    labelOffset: { x: 45, y: -21 }
  },
  {
    tooth: 26,
    size: 47,
    className: 'absolute left-54.5 top-24.5',
    labelOffset: { x: 49, y: -9 }
  },
  {
    tooth: 27,
    size: 47,
    className: 'absolute left-55.5 top-34.5',
    labelOffset: { x: 55, y: -3 }
  },
  {
    tooth: 28,
    size: 43,
    className: 'absolute left-56.5 top-44.5',
    labelOffset: { x: 55, y: 5 }
  },

  {
    tooth: 41,
    size: 34,
    className: 'absolute left-26.5 top-103',
    labelOffset: { x: -5, y: 55 }
  },
  {
    tooth: 42,
    size: 30,
    className: 'absolute left-19.5 top-102.5',
    labelOffset: { x: -17, y: 47 }
  },
  {
    tooth: 43,
    size: 35,
    className: 'absolute left-14 top-99.5',
    labelOffset: { x: -29, y: 41 }
  },
  {
    tooth: 44,
    size: 39,
    className: 'absolute left-9.5 top-95',
    labelOffset: { x: -38, y: 32 }
  },
  {
    tooth: 45,
    size: 43,
    className: 'absolute left-6 top-90',
    labelOffset: { x: -50, y: 16 }
  },
  {
    tooth: 46,
    size: 48,
    className: 'absolute left-3 top-80.5',
    labelOffset: { x: -52, y: 9 }
  },
  {
    tooth: 47,
    size: 45,
    className: 'absolute left-2 top-71',
    labelOffset: { x: -55, y: 4 }
  },
  {
    tooth: 48,
    size: 45,
    className: 'absolute left-2 top-62',
    labelOffset: { x: -55, y: -5 }
  },

  {
    tooth: 31,
    size: 34,
    className: 'absolute left-34.5 top-103',
    labelOffset: { x: 3, y: 55 }
  },
  {
    tooth: 32,
    size: 30,
    className: 'absolute left-42 top-102.5',
    labelOffset: { x: 17, y: 47 }
  },
  {
    tooth: 33,
    size: 35,
    className: 'absolute left-46.5 top-100',
    labelOffset: { x: 29, y: 41 }
  },
  {
    tooth: 34,
    size: 40,
    className: 'absolute left-50 top-95',
    labelOffset: { x: 38, y: 32 }
  },
  {
    tooth: 35,
    size: 40,
    className: 'absolute left-52.5 top-90',
    labelOffset: { x: 45, y: 21 }
  },
  {
    tooth: 36,
    size: 48,
    className: 'absolute left-54.5 top-80.5',
    labelOffset: { x: 49, y: 9 }
  },
  {
    tooth: 37,
    size: 48,
    className: 'absolute left-55.5 top-70.5',
    labelOffset: { x: 55, y: 3 }
  },
  {
    tooth: 38,
    size: 42,
    className: 'absolute left-57 top-62',
    labelOffset: { x: 55, y: -5 }
  }
];

function getLabelStyle(offset: LabelOffset, size: number): CSSProperties {
  const centerX = size / 2;
  const centerY = size / 2;

  return {
    left: centerX + offset.x,
    top: centerY + offset.y,
    transform: 'translate(-50%, -50%)'
  };
}

interface ToothNumberLabelProps {
  toothNumber: number;
  offset: LabelOffset;
  size: number;
  isSelected: boolean;
  hasHoverEffect: boolean;
}

function ToothNumberLabel(props: ToothNumberLabelProps) {
  return (
    <span
      data-tooth-number-label
      className={cn(
        'pointer-events-none absolute whitespace-nowrap text-xs font-medium leading-none transition-colors duration-200',
        props.isSelected
          ? 'text-primary'
          : 'text-text-tooth',
        props.hasHoverEffect &&
          !props.isSelected &&
          'group-hover:text-primary'
      )}
      style={getLabelStyle(props.offset, props.size)}
    >
      {props.toothNumber}
    </span>
  );
}

function TeethSchemaComponent(props: TeethSchemaProps) {
  const {
    orientation: orientationProp,
    selectedTooth,
    onToothSelect,
    getToothStatus,
    teethData,
    treatmentCatalogMap,
    getToothHasHoverEffect,
    renderToothWrapper,
    showNumbers: showNumbersProp
  } = props;

  const orientation = orientationProp ?? 'vertical';
  const isHorizontal = orientation === 'horizontal';
  const showNumbers = showNumbersProp ?? true;

  const getStatus = (toothNumber: number): ToothStatus => {
    if (teethData?.[toothNumber]) {
      return teethData[toothNumber].status;
    }

    return getToothStatus ? getToothStatus(toothNumber) : 'healthy';
  };

  return (
    <div
      className={cn(
        'relative flex items-center justify-center max-md:scale-[0.9] 2xl:scale-[1.2] select-none',
        isHorizontal
          ? 'h-44 sm:h-52 md:h-64 w-full overflow-hidden'
          : 'h-145 2xl:h-170 min-h-135 w-90 2xl:w-110'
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
          const isSelected = selectedTooth === toothNumber;
          const hasHoverEffect = getToothHasHoverEffect
            ? getToothHasHoverEffect(toothNumber)
            : true;

          const numberLabel = showNumbers ? (
            <ToothNumberLabel
              toothNumber={toothNumber}
              offset={config.labelOffset}
              size={config.size}
              isSelected={isSelected}
              hasHoverEffect={hasHoverEffect}
            />
          ) : null;

          if (renderToothWrapper) {
            return renderToothWrapper(
              toothNumber,
              <div
                className={cn('relative', hasHoverEffect && 'group')}
              >
                <ToothSchema
                  key={toothNumber}
                  config={{ tooth: config.tooth, size: config.size }}
                  status={getStatus(toothNumber)}
                  customColors={customColors}
                  isSelected={isSelected}
                  hasHoverEffect={hasHoverEffect}
                  onClick={onToothSelect}
                />
                {numberLabel}
              </div>,
              config
            );
          }

          return (
            <div
              key={toothNumber}
              className={cn(
                'relative',
                hasHoverEffect && 'group',
                config.className
              )}
            >
              <ToothSchema
                config={{ tooth: config.tooth, size: config.size }}
                status={getStatus(toothNumber)}
                customColors={customColors}
                isSelected={isSelected}
                hasHoverEffect={hasHoverEffect}
                onClick={onToothSelect}
              />
              {numberLabel}
            </div>
          );
        })}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute left-1/2 top-1/2 h-[82%] w-px -translate-x-1/2 -translate-y-1/2 bg-gradient-to-b from-transparent via-border/35 to-transparent" />
          <div className="absolute left-1/2 top-1/2 h-px w-[82%] -translate-x-1/2 -translate-y-1/2 bg-gradient-to-r from-transparent via-border/35 to-transparent" />
          <div className="absolute left-1/2 top-1/2 h-40 w-px -translate-x-1/2 -translate-y-1/2 bg-gradient-to-b from-transparent via-border/80 to-transparent" />
          <div className="absolute left-1/2 top-1/2 h-px w-40 -translate-x-1/2 -translate-y-1/2 bg-gradient-to-r from-transparent via-border/80 to-transparent" />
        </div>
      </div>
    </div>
  );
}

export const TeethSchema = memo(TeethSchemaComponent);

TeethSchema.displayName = 'TeethSchema';

export { TEETH_CONFIG };
