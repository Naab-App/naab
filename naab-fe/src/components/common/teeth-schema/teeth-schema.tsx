import type { CSSProperties, ReactNode } from 'react';
import { memo, useSyncExternalStore } from 'react';
import type {
  ToothColorPreviewSource,
  ToothConfig
} from '@/@types/common/components/teeth-schema/teeth-schema';
import type { DentitionMode } from '@naab/shared/clinical';
import { ToothSchema } from '@/components/common/teeth-schema/tooth-schema';
import {
  createTreatmentToothPalette,
  resolveToothPaletteFromTreatments
} from '@/components/common/teeth-schema/treatment-colors';
import type { ToothColorPalette } from '@/components/common/teeth-schema/treatment-colors';
import type {
  TeethData,
  ToothStatus,
  ToothTreatmentCatalogMap
} from '@/components/common/teeth-schema/types';
import { cn } from '@/utils/common/cn';

export type {
  ToothColorPreviewSource,
  ToothConfig
} from '@/@types/common/components/teeth-schema/teeth-schema';
export type { DentitionMode } from '@naab/shared/clinical';

interface TeethSchemaProps {
  selectedTooth?: number | null;
  onToothSelect?: (toothNumber: number) => void;

  getToothStatus?: (toothNumber: number) => ToothStatus;
  teethData?: TeethData;
  treatmentCatalogMap?: ToothTreatmentCatalogMap;

  orientation?: 'vertical' | 'horizontal';
  showNumbers?: boolean;

  dentition?: DentitionMode;

  getToothHasHoverEffect?: (toothNumber: number) => boolean;

  toothPreview?: ToothColorPreviewSource;

  renderToothWrapper?: (
    toothNumber: number,
    toothElement: ReactNode,
    config: ToothConfig
  ) => ReactNode;
}

const TEETH_DIAGRAM_SIZE = {
  width: 360,
  height: 580
} as const;

const TEETH_DIAGRAM_VERTICAL_FIT_STYLE = {
  aspectRatio: `${TEETH_DIAGRAM_SIZE.width} / ${TEETH_DIAGRAM_SIZE.height}`,
  width: `min(100cqw, calc(100cqh * ${TEETH_DIAGRAM_SIZE.width} / ${TEETH_DIAGRAM_SIZE.height}))`,
  height: `min(100cqh, calc(100cqw * ${TEETH_DIAGRAM_SIZE.height} / ${TEETH_DIAGRAM_SIZE.width}))`
} as const satisfies CSSProperties;

const TEETH_DIAGRAM_HORIZONTAL_FIT_STYLE = {
  aspectRatio: `${TEETH_DIAGRAM_SIZE.height} / ${TEETH_DIAGRAM_SIZE.width}`,
  width: `min(100cqw, calc(100cqh * ${TEETH_DIAGRAM_SIZE.height} / ${TEETH_DIAGRAM_SIZE.width}))`,
  height: `min(100cqh, calc(100cqw * ${TEETH_DIAGRAM_SIZE.width} / ${TEETH_DIAGRAM_SIZE.height}))`
} as const satisfies CSSProperties;

const TEETH_DIAGRAM_HORIZONTAL_LAYER_STYLE = {
  width: `${(TEETH_DIAGRAM_SIZE.width / TEETH_DIAGRAM_SIZE.height) * 100}%`,
  height: `${(TEETH_DIAGRAM_SIZE.height / TEETH_DIAGRAM_SIZE.width) * 100}%`
} as const satisfies CSSProperties;

const ADULT_TEETH_CONFIG: ToothConfig[] = [
  {
    tooth: 11,
    x: 165.5,
    y: 89.5,
    size: 35,
    labelX: 160.5,
    labelY: 37.5
  },
  {
    tooth: 12,
    x: 135.5,
    y: 93.5,
    size: 31,
    labelX: 118.5,
    labelY: 46.5
  },
  {
    tooth: 13,
    x: 117.5,
    y: 111.5,
    size: 35,
    labelX: 88.5,
    labelY: 70.5
  },
  {
    tooth: 14,
    x: 102,
    y: 132,
    size: 40,
    labelX: 64,
    labelY: 100
  },
  {
    tooth: 15,
    x: 90,
    y: 156,
    size: 40,
    labelX: 44,
    labelY: 135
  },
  {
    tooth: 16,
    x: 79.5,
    y: 183.5,
    size: 47,
    labelX: 30.5,
    labelY: 174.5
  },
  {
    tooth: 17,
    x: 75.5,
    y: 223.5,
    size: 47,
    labelX: 17.5,
    labelY: 218.5
  },
  {
    tooth: 18,
    x: 70.5,
    y: 260.5,
    size: 45,
    labelX: 15.5,
    labelY: 265.5
  },

  {
    tooth: 21,
    x: 198.5,
    y: 88.5,
    size: 33,
    labelX: 201.5,
    labelY: 37.5
  },
  {
    tooth: 22,
    x: 227,
    y: 93,
    size: 30,
    labelX: 244,
    labelY: 46
  },
  {
    tooth: 23,
    x: 248,
    y: 110,
    size: 36,
    labelX: 277,
    labelY: 69
  },
  {
    tooth: 24,
    x: 263,
    y: 131,
    size: 38,
    labelX: 301,
    labelY: 99
  },
  {
    tooth: 25,
    x: 274,
    y: 156,
    size: 40,
    labelX: 319,
    labelY: 135
  },
  {
    tooth: 26,
    x: 285.5,
    y: 183.5,
    size: 47,
    labelX: 334.5,
    labelY: 174.5
  },
  {
    tooth: 27,
    x: 289.5,
    y: 223.5,
    size: 47,
    labelX: 344.5,
    labelY: 220.5
  },
  {
    tooth: 28,
    x: 291.5,
    y: 261.5,
    size: 43,
    labelX: 346.5,
    labelY: 266.5
  },

  {
    tooth: 41,
    x: 167,
    y: 491,
    size: 34,
    labelX: 162,
    labelY: 546
  },
  {
    tooth: 42,
    x: 137,
    y: 487,
    size: 30,
    labelX: 120,
    labelY: 534
  },
  {
    tooth: 43,
    x: 117.5,
    y: 477.5,
    size: 35,
    labelX: 88.5,
    labelY: 518.5
  },
  {
    tooth: 44,
    x: 101.5,
    y: 461.5,
    size: 39,
    labelX: 63.5,
    labelY: 493.5
  },
  {
    tooth: 45,
    x: 89.5,
    y: 443.5,
    size: 43,
    labelX: 39.5,
    labelY: 459.5
  },
  {
    tooth: 46,
    x: 80,
    y: 408,
    size: 48,
    labelX: 28,
    labelY: 417
  },
  {
    tooth: 47,
    x: 74.5,
    y: 368.5,
    size: 45,
    labelX: 19.5,
    labelY: 372.5
  },
  {
    tooth: 48,
    x: 74.5,
    y: 332.5,
    size: 45,
    labelX: 19.5,
    labelY: 327.5
  },

  {
    tooth: 31,
    x: 199,
    y: 491,
    size: 34,
    labelX: 202,
    labelY: 546
  },
  {
    tooth: 32,
    x: 227,
    y: 487,
    size: 30,
    labelX: 244,
    labelY: 534
  },
  {
    tooth: 33,
    x: 247.5,
    y: 479.5,
    size: 35,
    labelX: 276.5,
    labelY: 520.5
  },
  {
    tooth: 34,
    x: 264,
    y: 462,
    size: 40,
    labelX: 302,
    labelY: 494
  },
  {
    tooth: 35,
    x: 274,
    y: 442,
    size: 40,
    labelX: 319,
    labelY: 463
  },
  {
    tooth: 36,
    x: 286,
    y: 408,
    size: 48,
    labelX: 335,
    labelY: 417
  },
  {
    tooth: 37,
    x: 290,
    y: 368,
    size: 48,
    labelX: 345,
    labelY: 371
  },
  {
    tooth: 38,
    x: 293,
    y: 331,
    size: 42,
    labelX: 348,
    labelY: 326
  }
];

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
  55: {
    x: 90,
    y: 155,
    size: 43,
    labelX: 48,
    labelY: 143
  },
  65: {
    x: 275,
    y: 155,
    size: 43,
    labelX: 317,
    labelY: 143
  },
  85: {
    x: 90,
    y: 444,
    size: 43,
    labelX: 48,
    labelY: 449
  },
  75: {
    x: 275,
    y: 444,
    size: 43,
    labelX: 317,
    labelY: 449
  }
};

const CHILD_JAW_GAP_OFFSET = 108;

function getChildJawYOffset(toothNumber: number): number {
  return toothNumber < 70 ? CHILD_JAW_GAP_OFFSET : -CHILD_JAW_GAP_OFFSET;
}

function pickAdultLayout(
  adult: ToothConfig[],
  permanentTooth: number
): ToothConfig {
  const found = adult.find((c) => c.tooth === permanentTooth);
  if (!found) {
    throw new Error(
      `TeethSchema: missing adult layout for tooth ${permanentTooth}`
    );
  }

  return found;
}

function buildChildTeethConfig(adult: ToothConfig[]): ToothConfig[] {
  return CHILD_PRIMARY_ORDER.map((primary) => {
    const permanent = PRIMARY_TO_PERMANENT_FOR_SVG[primary];
    const base = pickAdultLayout(adult, permanent);
    const override = CHILD_TOOTH_LAYOUT_OVERRIDES[primary] ?? {};
    const layout = {
      x: base.x,
      y: base.y,
      size: base.size,
      labelX: base.labelX,
      labelY: base.labelY,
      ...override
    };

    return {
      tooth: primary,
      renderTooth: permanent,
      ...layout,
      y: layout.y + getChildJawYOffset(primary),
      labelY: layout.labelY + getChildJawYOffset(primary)
    };
  });
}

const CHILD_TEETH_CONFIG: ToothConfig[] =
  buildChildTeethConfig(ADULT_TEETH_CONFIG);

function toStageXPercent(value: number): string {
  return `${(value / TEETH_DIAGRAM_SIZE.width) * 100}%`;
}

function toStageYPercent(value: number): string {
  return `${(value / TEETH_DIAGRAM_SIZE.height) * 100}%`;
}

function getToothPlacementStyle(config: ToothConfig): CSSProperties {
  return {
    insetInlineStart: toStageXPercent(config.x),
    top: toStageYPercent(config.y),
    width: toStageXPercent(config.size),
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

const NOOP_TOOTH_PREVIEW_SOURCE: ToothColorPreviewSource = {
  subscribe: () => () => undefined,
  getToothPreviewColor: () => null
};

interface ToothNumberLabelProps {
  config: ToothConfig;
  isSelected: boolean;
  hasHoverEffect: boolean;
  previewColor: string | null;
}

function ToothNumberLabel(props: ToothNumberLabelProps) {
  const labelStyle = props.previewColor
    ? { ...getLabelStyle(props.config), color: props.previewColor }
    : getLabelStyle(props.config);

  return (
    <span
      data-tooth-number-label
      className={cn(
        'pointer-events-none absolute whitespace-nowrap text-xs font-medium leading-none transition-colors duration-200',
        props.isSelected ? 'text-primary' : 'text-text-tooth',
        !props.previewColor &&
          props.hasHoverEffect &&
          !props.isSelected &&
          'group-hover:text-primary'
      )}
      style={labelStyle}
    >
      {props.config.tooth}
    </span>
  );
}

interface TeethSchemaToothProps {
  config: ToothConfig;
  status: ToothStatus;
  treatmentColors?: ToothColorPalette;
  isSelected: boolean;
  hasHoverEffect: boolean;
  showNumbers: boolean;
  previewSource: ToothColorPreviewSource;
  onToothSelect?: (toothNumber: number) => void;
  renderToothWrapper?: (
    toothNumber: number,
    toothElement: ReactNode,
    config: ToothConfig
  ) => ReactNode;
}

function TeethSchemaToothComponent(props: TeethSchemaToothProps) {
  const toothNumber = props.config.tooth;
  const previewSource = props.previewSource;
  const getToothPreviewColor = () =>
    previewSource.getToothPreviewColor(toothNumber);
  const previewColor = useSyncExternalStore(
    previewSource.subscribe,
    getToothPreviewColor,
    getToothPreviewColor
  );

  const isEmpty = !props.treatmentColors;
  const previewPalette =
    previewColor && isEmpty ? createTreatmentToothPalette(previewColor) : null;
  const effectiveColors = previewPalette ?? props.treatmentColors;
  const numberPreviewColor = previewPalette ? previewColor : null;

  const toothElement = (
    <div
      className={cn(
        'relative aspect-square w-full',
        props.hasHoverEffect && 'group'
      )}
    >
      <ToothSchema
        config={{
          tooth: props.config.tooth,
          renderTooth: props.config.renderTooth,
          size: '100%'
        }}
        status={props.status}
        customColors={effectiveColors}
        isSelected={props.isSelected}
        hasHoverEffect={props.hasHoverEffect}
        onClick={props.onToothSelect}
      />
      {props.showNumbers ? (
        <ToothNumberLabel
          config={props.config}
          isSelected={props.isSelected}
          hasHoverEffect={props.hasHoverEffect}
          previewColor={numberPreviewColor}
        />
      ) : null}
    </div>
  );

  return (
    <div className="absolute" style={getToothPlacementStyle(props.config)}>
      {props.renderToothWrapper
        ? props.renderToothWrapper(toothNumber, toothElement, props.config)
        : toothElement}
    </div>
  );
}

const TeethSchemaTooth = memo(TeethSchemaToothComponent);

function TeethSchemaComponent(props: TeethSchemaProps) {
  const {
    orientation: orientationProp,
    selectedTooth,
    onToothSelect,
    getToothStatus,
    teethData,
    treatmentCatalogMap,
    getToothHasHoverEffect,
    toothPreview,
    renderToothWrapper,
    showNumbers: showNumbersProp
  } = props;

  const orientation = orientationProp ?? 'vertical';
  const isHorizontal = orientation === 'horizontal';
  const showNumbers = showNumbersProp ?? true;
  const dentition = props.dentition ?? 'adult';
  const teethConfig =
    dentition === 'child' ? CHILD_TEETH_CONFIG : ADULT_TEETH_CONFIG;

  const previewSource = toothPreview ?? NOOP_TOOTH_PREVIEW_SOURCE;

  const getStatus = (toothNumber: number): ToothStatus => {
    if (teethData?.[toothNumber]) {
      return teethData[toothNumber].status;
    }

    return getToothStatus ? getToothStatus(toothNumber) : 'healthy';
  };

  return (
    <div
      className="relative flex size-full min-h-0 min-w-0 items-center justify-center select-none"
      style={{ containerType: 'size' }}
    >
      <div
        className="relative shrink-0"
        style={
          isHorizontal
            ? TEETH_DIAGRAM_HORIZONTAL_FIT_STYLE
            : TEETH_DIAGRAM_VERTICAL_FIT_STYLE
        }
      >
        <div
          className={cn(
            'absolute',
            isHorizontal &&
              'start-1/2 top-1/2 origin-center -translate-x-1/2 -translate-y-1/2 rotate-90',
            !isHorizontal && 'inset-0'
          )}
          dir="ltr"
          style={
            isHorizontal ? TEETH_DIAGRAM_HORIZONTAL_LAYER_STYLE : undefined
          }
        >
          {teethConfig.map((config) => {
            const toothNumber = config.tooth;
            const toothData = teethData?.[toothNumber];
            const treatmentColors = resolveToothPaletteFromTreatments(
              toothData,
              treatmentCatalogMap
            );
            const isSelected = selectedTooth === toothNumber;
            const hasHoverEffect = getToothHasHoverEffect
              ? getToothHasHoverEffect(toothNumber)
              : true;

            return (
              <TeethSchemaTooth
                key={toothNumber}
                config={config}
                status={getStatus(toothNumber)}
                treatmentColors={treatmentColors}
                isSelected={isSelected}
                hasHoverEffect={hasHoverEffect}
                showNumbers={showNumbers}
                previewSource={previewSource}
                onToothSelect={onToothSelect}
                renderToothWrapper={renderToothWrapper}
              />
            );
          })}
          <div className="absolute inset-0 pointer-events-none overflow-hidden">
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
