export const VISIBLE_ITEM_COUNT_COLLAPSED = 4;
export const ITEM_HEIGHT = 44;
export const ITEM_GAP = 6;

export function getCollapsedListHeight(): number {
  return (
    VISIBLE_ITEM_COUNT_COLLAPSED * ITEM_HEIGHT +
    (VISIBLE_ITEM_COUNT_COLLAPSED - 1) * ITEM_GAP
  );
}

export const ANIMATION = {
  duration: { fast: 0.15, normal: 0.2, slow: 0.3, expand: 0.35 },
  ease: [0.4, 0, 0.2, 1] as const
} as const;

export const EXPAND_BUTTON = {
  collapsed: { marginTop: -60, paddingTop: 40 },
  expanded: { marginTop: 6, paddingTop: 4 }
} as const;
