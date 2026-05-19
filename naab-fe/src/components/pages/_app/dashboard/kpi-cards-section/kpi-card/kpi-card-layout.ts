/**
 * KPI card minimum width derived from the mobile header row (narrowest case where
 * the title should still truncate with an ellipsis rather than collapsing the layout).
 *
 * - Horizontal padding: `p-3` → 12px × 2
 * - Icon: `size-5` → 20px
 * - Icon/title gap: `gap-x-2` → 8px
 * - Minimum usable lane for the truncated title text: 115px
 */
const KPI_CARD_HORIZONTAL_PADDING_MOBILE_PX = 24;
const KPI_CARD_ICON_WIDTH_PX = 20;
const KPI_CARD_ICON_TITLE_GAP_PX = 8;
const KPI_CARD_TITLE_MIN_LANE_PX = 115;

function getKpiCardMinWidthPx(): number {
  return (
    KPI_CARD_HORIZONTAL_PADDING_MOBILE_PX +
    KPI_CARD_ICON_WIDTH_PX +
    KPI_CARD_ICON_TITLE_GAP_PX +
    KPI_CARD_TITLE_MIN_LANE_PX
  );
}



export const KPI_CARD_MIN_WIDTH_PX = getKpiCardMinWidthPx();

/**
 * Keep this class static so Tailwind can discover and emit the container query.
 * It must match {@link KPI_CARD_TWO_COLUMN_CONTAINER_WIDTH_PX}.
 */
export const KPI_CARD_TWO_COLUMN_CONTAINER_CLASS =
  '@[340px]:flex-[0_0_calc((100%-var(--kpi-gap))/2-1px)]';
