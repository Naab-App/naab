export type StatCardSizingPreset = 'clinic' | 'sales' | 'treasury';

/**
 * Narrowest mobile chrome for `StatCard` content row (`p-3` horizontal + `size-10` tile + row gap).
 * - Padding: `p-3` → 12px × 2 = 24px
 * - Icon tile: `size-10` → 40px
 * - Row gap between tile and labels: `gap-2.5` → 10px
 */
export const STAT_CARD_ROW_CHROME_MOBILE_PX = 24 + 40 + 10;

/**
 * Minimum width for the stacked title/value column (title uses `TruncateText`).
 *
 * Sizes are conservative vs the KPI title-only lane, because StatCard stacks title + bold value and
 * RTL currency labels can be wide.
 *
 * Bottleneck title keys (Arabic skews widest):
 * - **sales**: `sales.stats.totalUnpaid.title`
 * - **clinic**: long `clinic.stats.*` labels (5 cards)
 * - **treasury**: `treasury.stats.*` overlaps the first three clinic treasury metrics
 */
const STAT_CARD_TEXT_COLUMN_MIN_BY_PRESET_PX: Record<
  StatCardSizingPreset,
  number
> = {
  sales: 205,
  clinic: 192,
  treasury: 178
};

function getStatCardMinWidthPx(preset: StatCardSizingPreset): number {
  return (
    STAT_CARD_ROW_CHROME_MOBILE_PX +
    STAT_CARD_TEXT_COLUMN_MIN_BY_PRESET_PX[preset]
  );
}

/**
 * Default `ScrollableCardStrip` KPI-style mobile gap (6px before `md` replaces with 1rem globally).
 * Used for thresholds on clinic + treasury sections that do not override `[--stat-gap]`.
 */
export const STAT_CARD_STRIP_GAP_DEFAULT_MOBILE_PX = 6;

/**
 * `SalesStatsSection` overrides `[--stat-gap:1rem]` (16px always) on the strip.
 */
export const STAT_CARD_STRIP_GAP_SALES_MOBILE_PX = 16;

export function getStatCardTwoColumnThresholdPx(
  preset: StatCardSizingPreset
): number {
  const minW = getStatCardMinWidthPx(preset);
  const gap =
    preset === 'sales'
      ? STAT_CARD_STRIP_GAP_SALES_MOBILE_PX
      : STAT_CARD_STRIP_GAP_DEFAULT_MOBILE_PX;

  return minW * 2 + gap;
}

export function getStatCardThreeColumnThresholdPx(
  preset: StatCardSizingPreset
): number {
  const minW = getStatCardMinWidthPx(preset);
  const gap =
    preset === 'sales'
      ? STAT_CARD_STRIP_GAP_SALES_MOBILE_PX
      : STAT_CARD_STRIP_GAP_DEFAULT_MOBILE_PX;

  return minW * 3 + 2 * gap;
}

export function getStatCardFourColumnThresholdPx(
  preset: StatCardSizingPreset
): number {
  const minW = getStatCardMinWidthPx(preset);
  const gap =
    preset === 'sales'
      ? STAT_CARD_STRIP_GAP_SALES_MOBILE_PX
      : STAT_CARD_STRIP_GAP_DEFAULT_MOBILE_PX;

  return minW * 4 + 3 * gap;
}

/**
 * Full literal class strings for `@container` breakpoints. Must stay static (no template literals)
 * so Tailwind can emit the variants.
 */
/** clinic: minW=266, gap=6 ⇒ 538 / 810 / 1082 */
export const STAT_CARD_CLINIC_TWO_COLUMN_CLASS =
  '@[538px]:flex-[1_0_calc(50%-0.5*var(--stat-gap))]';

export const STAT_CARD_CLINIC_THREE_COLUMN_CLASS =
  '@[810px]:flex-[1_0_calc(33.333%-0.667*var(--stat-gap))]';

export const STAT_CARD_CLINIC_FOUR_COLUMN_CLASS =
  '@[1082px]:flex-[1_0_calc(25%-0.75*var(--stat-gap))]';

/** sales: minW=279, gap=16 ⇒ 574 / 869 / 1164 */
export const STAT_CARD_SALES_TWO_COLUMN_CLASS =
  '@[574px]:flex-[1_0_calc(50%-0.5*var(--stat-gap))]';

export const STAT_CARD_SALES_THREE_COLUMN_CLASS =
  '@[869px]:flex-[1_0_calc(33.333%-0.667*var(--stat-gap))]';

export const STAT_CARD_SALES_FOUR_COLUMN_CLASS =
  '@[1164px]:flex-[1_0_calc(25%-0.75*var(--stat-gap))]';

/** treasury: minW=252, gap=6 ⇒ 510 / 768 / 1026 */
export const STAT_CARD_TREASURY_TWO_COLUMN_CLASS =
  '@[510px]:flex-[1_0_calc(50%-0.5*var(--stat-gap))]';

export const STAT_CARD_TREASURY_THREE_COLUMN_CLASS =
  '@[768px]:flex-[1_0_calc(33.333%-0.667*var(--stat-gap))]';

export const STAT_CARD_TREASURY_FOUR_COLUMN_CLASS =
  '@[1026px]:flex-[1_0_calc(25%-0.75*var(--stat-gap))]';

export interface StatCardLayoutSizing {
  minWidthPx: number;
  twoColumnFlexClass: string;
  threeColumnFlexClass: string;
  fourColumnFlexClass: string;
}

export function getStatCardLayoutSizing(
  preset: StatCardSizingPreset
): StatCardLayoutSizing {
  switch (preset) {
    case 'clinic':
      return {
        minWidthPx: getStatCardMinWidthPx('clinic'),
        twoColumnFlexClass: STAT_CARD_CLINIC_TWO_COLUMN_CLASS,
        threeColumnFlexClass: STAT_CARD_CLINIC_THREE_COLUMN_CLASS,
        fourColumnFlexClass: STAT_CARD_CLINIC_FOUR_COLUMN_CLASS
      };
    case 'sales':
      return {
        minWidthPx: getStatCardMinWidthPx('sales'),
        twoColumnFlexClass: STAT_CARD_SALES_TWO_COLUMN_CLASS,
        threeColumnFlexClass: STAT_CARD_SALES_THREE_COLUMN_CLASS,
        fourColumnFlexClass: STAT_CARD_SALES_FOUR_COLUMN_CLASS
      };
    case 'treasury':
      return {
        minWidthPx: getStatCardMinWidthPx('treasury'),
        twoColumnFlexClass: STAT_CARD_TREASURY_TWO_COLUMN_CLASS,
        threeColumnFlexClass: STAT_CARD_TREASURY_THREE_COLUMN_CLASS,
        fourColumnFlexClass: STAT_CARD_TREASURY_FOUR_COLUMN_CLASS
      };
  }
}
