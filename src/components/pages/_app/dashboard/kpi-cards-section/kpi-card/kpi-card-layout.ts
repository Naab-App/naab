/**
 * KPI card minimum width derived from the mobile header row (narrowest case where
 * the title should still truncate with an ellipsis rather than collapsing the layout).
 *
 * - Horizontal padding: `p-3` → 12px × 2
 * - Icon: `size-5` → 20px
 * - Icon/title gap: `gap-x-2` → 8px
 * - Minimum usable lane for the truncated title text: 115px
 */
export const KPI_CARD_HORIZONTAL_PADDING_MOBILE_PX = 24;
export const KPI_CARD_ICON_WIDTH_PX = 20;
export const KPI_CARD_ICON_TITLE_GAP_PX = 8;
export const KPI_CARD_TITLE_MIN_LANE_PX = 115;

export function getKpiCardMinWidthPx(): number {
  return (
    KPI_CARD_HORIZONTAL_PADDING_MOBILE_PX +
    KPI_CARD_ICON_WIDTH_PX +
    KPI_CARD_ICON_TITLE_GAP_PX +
    KPI_CARD_TITLE_MIN_LANE_PX
  );
}

/**
 * Mobile KPI strip gap from `ScrollableCardStrip` `[--kpi-gap:0.375rem]` below `md`
 * (typically 16px root → 6px).
 */
export const KPI_CARD_STRIP_GAP_MOBILE_PX = 6;

/**
 * `@container` width where two KPI cards fit without going below {@link getKpiCardMinWidthPx}.
 */
export function getKpiCardTwoColumnContainerWidthPx(): number {
  return getKpiCardMinWidthPx() * 2 + KPI_CARD_STRIP_GAP_MOBILE_PX;
}

export const KPI_CARD_MIN_WIDTH_PX = getKpiCardMinWidthPx();
export const KPI_CARD_TWO_COLUMN_CONTAINER_WIDTH_PX =
  getKpiCardTwoColumnContainerWidthPx();

/**
 * Keep this class static so Tailwind can discover and emit the container query.
 * It must match {@link KPI_CARD_TWO_COLUMN_CONTAINER_WIDTH_PX}.
 */
export const KPI_CARD_TWO_COLUMN_CONTAINER_CLASS =
  '@[340px]:flex-[0_0_calc((100%-var(--kpi-gap))/2-1px)]';
