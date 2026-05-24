export type StatCardSizingPreset = 'clinic' | 'sales' | 'treasury';

const ROW_CHROME_MOBILE_PX = 74;

const STAT_CARD_LAYOUT_BY_PRESET = {
  clinic: { textColumnMinPx: 192, breakpointsPx: [538, 810, 1082] },
  sales: { textColumnMinPx: 205, breakpointsPx: [574, 869, 1164] },
  treasury: { textColumnMinPx: 178, breakpointsPx: [510, 768, 1026] }
} satisfies Record<
  StatCardSizingPreset,
  { textColumnMinPx: number; breakpointsPx: readonly [number, number, number] }
>;

const COLUMN_FLEX = [
  ['50%', 0.5],
  ['33.333%', 0.667],
  ['25%', 0.75]
] as const;

function buildColumnFlexClass(
  breakpointPx: number,
  basis: string,
  gapFactor: number
): string {
  return `@[${breakpointPx}px]:flex-[1_0_calc(${basis}-${gapFactor}*var(--stat-gap))]`;
}

export function getStatCardLayoutSizing(preset: StatCardSizingPreset) {
  const { textColumnMinPx, breakpointsPx } =
    STAT_CARD_LAYOUT_BY_PRESET[preset];
  const [twoPx, threePx, fourPx] = breakpointsPx;

  return {
    minWidthPx: ROW_CHROME_MOBILE_PX + textColumnMinPx,
    twoColumnFlexClass: buildColumnFlexClass(
      twoPx,
      COLUMN_FLEX[0][0],
      COLUMN_FLEX[0][1]
    ),
    threeColumnFlexClass: buildColumnFlexClass(
      threePx,
      COLUMN_FLEX[1][0],
      COLUMN_FLEX[1][1]
    ),
    fourColumnFlexClass: buildColumnFlexClass(
      fourPx,
      COLUMN_FLEX[2][0],
      COLUMN_FLEX[2][1]
    )
  };
}
