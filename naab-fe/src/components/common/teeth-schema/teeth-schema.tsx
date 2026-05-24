import type { CSSProperties, ReactNode } from 'react';
import { memo } from 'react';
import type { ToothConfig } from '@/@types/common/components/teeth-schema/teeth-schema';
import type { DentitionMode } from '@naab/shared/clinical';
import { ToothSchema } from '@/components/common/teeth-schema/tooth-schema';
import { resolveToothPaletteFromTreatments } from '@/components/common/teeth-schema/treatment-colors';
import type {
  TeethData,
  ToothStatus,
  ToothTreatmentCatalogMap
} from '@/components/common/teeth-schema/types';
import { cn } from '@/utils/common/cn';

export type { ToothConfig } from '@/@types/common/components/teeth-schema/teeth-schema';
export type { DentitionMode } from '@naab/shared/clinical';

interface TeethSchemaProps {
  selectedTooth?: number | null;
  onToothSelect?: (toothNumber: number) => void;
  getToothStatus?: (toothNumber: number) => ToothStatus;
  teethData?: TeethData;
  treatmentCatalogMap?: ToothTreatmentCatalogMap;
  showNumbers?: boolean;
  dentition?: DentitionMode;
  getToothHasHoverEffect?: (toothNumber: number) => boolean;
  renderToothWrapper?: (
    toothNumber: number,
    toothElement: ReactNode,
    config: ToothConfig
  ) => ReactNode;
}

const TEETH_DIAGRAM_SIZE = { width: 360, height: 580 } as const;

const TEETH_DIAGRAM_FIT_STYLE = {
  aspectRatio: `${TEETH_DIAGRAM_SIZE.width} / ${TEETH_DIAGRAM_SIZE.height}`,
  width: `min(100cqw, calc(100cqh * ${TEETH_DIAGRAM_SIZE.width} / ${TEETH_DIAGRAM_SIZE.height}))`,
  height: `min(100cqh, calc(100cqw * ${TEETH_DIAGRAM_SIZE.height} / ${TEETH_DIAGRAM_SIZE.width}))`
} as const satisfies CSSProperties;

type ToothLayoutRow = readonly [
  tooth: number,
  x: number,
  y: number,
  size: number,
  labelX: number,
  labelY: number
];

const ADULT_TEETH_LAYOUT: ToothLayoutRow[] = [
  [11, 165.5, 89.5, 35, 160.5, 37.5],
  [12, 135.5, 93.5, 31, 118.5, 46.5],
  [13, 117.5, 111.5, 35, 88.5, 70.5],
  [14, 102, 132, 40, 64, 100],
  [15, 90, 156, 40, 44, 135],
  [16, 79.5, 183.5, 47, 30.5, 174.5],
  [17, 75.5, 223.5, 47, 17.5, 218.5],
  [18, 70.5, 260.5, 45, 15.5, 265.5],
  [21, 198.5, 88.5, 33, 201.5, 37.5],
  [22, 227, 93, 30, 244, 46],
  [23, 248, 110, 36, 277, 69],
  [24, 263, 131, 38, 301, 99],
  [25, 274, 156, 40, 319, 135],
  [26, 285.5, 183.5, 47, 334.5, 174.5],
  [27, 289.5, 223.5, 47, 344.5, 220.5],
  [28, 291.5, 261.5, 43, 346.5, 266.5],
  [41, 167, 491, 34, 162, 546],
  [42, 137, 487, 30, 120, 534],
  [43, 117.5, 477.5, 35, 88.5, 518.5],
  [44, 101.5, 461.5, 39, 63.5, 493.5],
  [45, 89.5, 443.5, 43, 39.5, 459.5],
  [46, 80, 408, 48, 28, 417],
  [47, 74.5, 368.5, 45, 19.5, 372.5],
  [48, 74.5, 332.5, 45, 19.5, 327.5],
  [31, 199, 491, 34, 202, 546],
  [32, 227, 487, 30, 244, 534],
  [33, 247.5, 479.5, 35, 276.5, 520.5],
  [34, 264, 462, 40, 302, 494],
  [35, 274, 442, 40, 319, 463],
  [36, 286, 408, 48, 335, 417],
  [37, 290, 368, 48, 345, 371],
  [38, 293, 331, 42, 348, 326]
];

function toToothConfig(row: ToothLayoutRow): ToothConfig {
  const [tooth, x, y, size, labelX, labelY] = row;

  return { tooth, x, y, size, labelX, labelY };
}

const ADULT_TEETH_CONFIG = ADULT_TEETH_LAYOUT.map(toToothConfig);

const ADULT_TEETH_BY_NUMBER = new Map(
  ADULT_TEETH_CONFIG.map((config) => [config.tooth, config])
);

const PRIMARY_TO_PERMANENT_FOR_SVG: Record<number, number> = {
  51: 11,
  52: 12,
  53: 13,
  54: 14,
  55: 16,
  61: 21,
  62: 22,
  63: 23,
  64: 24,
  65: 26,
  71: 31,
  72: 32,
  73: 33,
  74: 34,
  75: 36,
  81: 41,
  82: 42,
  83: 43,
  84: 44,
  85: 46
};

const CHILD_PRIMARY_ORDER = [
  51, 52, 53, 54, 55, 61, 62, 63, 64, 65, 81, 82, 83, 84, 85, 71, 72, 73, 74, 75
] as const;

const CHILD_TOOTH_LAYOUT_OVERRIDES: Partial<
  Record<number, Partial<Omit<ToothConfig, 'tooth' | 'renderTooth'>>>
> = {
  55: { x: 90, y: 155, size: 43, labelX: 48, labelY: 143 },
  65: { x: 275, y: 155, size: 43, labelX: 317, labelY: 143 },
  85: { x: 90, y: 444, size: 43, labelX: 48, labelY: 449 },
  75: { x: 275, y: 444, size: 43, labelX: 317, labelY: 449 }
};

const CHILD_JAW_GAP_OFFSET = 108;

function getChildJawYOffset(toothNumber: number): number {
  return toothNumber < 70 ? CHILD_JAW_GAP_OFFSET : -CHILD_JAW_GAP_OFFSET;
}

function buildChildTeethConfig(): ToothConfig[] {
  return CHILD_PRIMARY_ORDER.map((primary) => {
    const permanent = PRIMARY_TO_PERMANENT_FOR_SVG[primary];
    const base = ADULT_TEETH_BY_NUMBER.get(permanent);
    if (!base) {
      throw new Error(
        `TeethSchema: missing adult layout for tooth ${permanent}`
      );
    }

    const override = CHILD_TOOTH_LAYOUT_OVERRIDES[primary];
    const jawOffset = getChildJawYOffset(primary);

    return {
      tooth: primary,
      renderTooth: permanent,
      x: override?.x ?? base.x,
      y: (override?.y ?? base.y) + jawOffset,
      size: override?.size ?? base.size,
      labelX: override?.labelX ?? base.labelX,
      labelY: (override?.labelY ?? base.labelY) + jawOffset
    };
  });
}

const CHILD_TEETH_CONFIG = buildChildTeethConfig();

function toStagePercent(axis: 'x' | 'y', value: number): string {
  const size =
    axis === 'x' ? TEETH_DIAGRAM_SIZE.width : TEETH_DIAGRAM_SIZE.height;

  return `${(value / size) * 100}%`;
}

function getToothPlacementStyle(config: ToothConfig): CSSProperties {
  return {
    insetInlineStart: toStagePercent('x', config.x),
    top: toStagePercent('y', config.y),
    width: toStagePercent('x', config.size),
    transform: 'translate(-50%, -50%)'
  };
}

function getLabelStyle(config: ToothConfig): CSSProperties {
  const localX = config.labelX - config.x + config.size / 2;
  const localY = config.labelY - config.y + config.size / 2;

  return {
    insetInlineStart: `${(localX / config.size) * 100}%`,
    top: `${(localY / config.size) * 100}%`,
    transform: 'translate(-50%, -50%)'
  };
}

interface ToothNumberLabelProps {
  config: ToothConfig;
  isSelected: boolean;
  hasHoverEffect: boolean;
}

function ToothNumberLabel(props: ToothNumberLabelProps) {
  return (
    <span
      data-tooth-number-label
      className={cn(
        'pointer-events-none absolute whitespace-nowrap text-xs font-medium leading-none transition-colors duration-200',
        props.isSelected ? 'text-primary' : 'text-text-tooth',
        props.hasHoverEffect && !props.isSelected && 'group-hover:text-primary'
      )}
      style={getLabelStyle(props.config)}
    >
      {props.config.tooth}
    </span>
  );
}

function TeethSchemaComponent(props: TeethSchemaProps) {
  const dentition = props.dentition ?? 'adult';
  const teethConfig =
    dentition === 'child' ? CHILD_TEETH_CONFIG : ADULT_TEETH_CONFIG;
  const showNumbers = props.showNumbers ?? true;

  return (
    <div
      className="relative flex size-full min-h-0 min-w-0 items-center justify-center select-none"
      style={{ containerType: 'size' }}
    >
      <div className="relative shrink-0" style={TEETH_DIAGRAM_FIT_STYLE}>
        <div className="absolute inset-0" dir="ltr">
          {teethConfig.map((config) => {
            const toothNumber = config.tooth;
            const toothData = props.teethData?.[toothNumber];
            const customColors = resolveToothPaletteFromTreatments(
              toothData,
              props.treatmentCatalogMap
            );
            const isSelected = props.selectedTooth === toothNumber;
            const hasHoverEffect =
              props.getToothHasHoverEffect?.(toothNumber) ?? true;
            const status =
              toothData?.status ??
              props.getToothStatus?.(toothNumber) ??
              'healthy';

            const toothElement = (
              <div
                className={cn(
                  'relative aspect-square w-full',
                  hasHoverEffect && 'group'
                )}
              >
                <ToothSchema
                  config={{
                    tooth: config.tooth,
                    renderTooth: config.renderTooth,
                    size: '100%'
                  }}
                  status={status}
                  customColors={customColors}
                  isSelected={isSelected}
                  hasHoverEffect={hasHoverEffect}
                  onClick={props.onToothSelect}
                />
                {showNumbers ? (
                  <ToothNumberLabel
                    config={config}
                    isSelected={isSelected}
                    hasHoverEffect={hasHoverEffect}
                  />
                ) : null}
              </div>
            );

            const slotContent = props.renderToothWrapper
              ? props.renderToothWrapper(toothNumber, toothElement, config)
              : toothElement;

            return (
              <div
                key={toothNumber}
                className="absolute"
                style={getToothPlacementStyle(config)}
              >
                {slotContent}
              </div>
            );
          })}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute start-1/2 top-1/2 h-[82%] w-px -translate-x-1/2 -translate-y-1/2 bg-gradient-to-b from-transparent via-border/35 to-transparent" />
            <div className="absolute start-1/2 top-1/2 h-px w-[82%] -translate-x-1/2 -translate-y-1/2 bg-gradient-to-r from-transparent via-border/35 to-transparent" />
            <div className="absolute start-1/2 top-1/2 h-40 w-px -translate-x-1/2 -translate-y-1/2 bg-gradient-to-b from-transparent via-border/80 to-transparent" />
            <div className="absolute start-1/2 top-1/2 h-px w-40 -translate-x-1/2 -translate-y-1/2 bg-gradient-to-r from-transparent via-border/80 to-transparent" />
          </div>
        </div>
      </div>
    </div>
  );
}

export const TeethSchema = memo(TeethSchemaComponent);

TeethSchema.displayName = 'TeethSchema';
