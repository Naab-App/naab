export type StatCardSizingPreset = 'clinic' | 'sales' | 'treasury';

const STAT_CARD_ROW_CHROME_MOBILE_PX = 24 + 40 + 10;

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






const STAT_CARD_CLINIC_TWO_COLUMN_CLASS =
  '@[538px]:flex-[1_0_calc(50%-0.5*var(--stat-gap))]';

const STAT_CARD_CLINIC_THREE_COLUMN_CLASS =
  '@[810px]:flex-[1_0_calc(33.333%-0.667*var(--stat-gap))]';

const STAT_CARD_CLINIC_FOUR_COLUMN_CLASS =
  '@[1082px]:flex-[1_0_calc(25%-0.75*var(--stat-gap))]';

const STAT_CARD_SALES_TWO_COLUMN_CLASS =
  '@[574px]:flex-[1_0_calc(50%-0.5*var(--stat-gap))]';

const STAT_CARD_SALES_THREE_COLUMN_CLASS =
  '@[869px]:flex-[1_0_calc(33.333%-0.667*var(--stat-gap))]';

const STAT_CARD_SALES_FOUR_COLUMN_CLASS =
  '@[1164px]:flex-[1_0_calc(25%-0.75*var(--stat-gap))]';

const STAT_CARD_TREASURY_TWO_COLUMN_CLASS =
  '@[510px]:flex-[1_0_calc(50%-0.5*var(--stat-gap))]';

const STAT_CARD_TREASURY_THREE_COLUMN_CLASS =
  '@[768px]:flex-[1_0_calc(33.333%-0.667*var(--stat-gap))]';

const STAT_CARD_TREASURY_FOUR_COLUMN_CLASS =
  '@[1026px]:flex-[1_0_calc(25%-0.75*var(--stat-gap))]';

interface StatCardLayoutSizing {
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
