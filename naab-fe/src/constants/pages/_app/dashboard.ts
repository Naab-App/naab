import type { CashFlowPeriod } from '@/lib/convex/data/dashboard';

export const STOCK_COLORS = {
  available: 'var(--primary)',
  lowStock: 'color-mix(in srgb, var(--primary) 60%, transparent)',
  outOfStock: 'color-mix(in srgb, var(--primary) 30%, transparent)'
};

export const DASHBOARD_ALL_PATIENTS_SKIP_LOADING_KEY =
  'dashboard:all-patients:skip-loading';

export const VISIBLE_ITEM_COUNT_COLLAPSED = 4;
export const getCollapsedListHeight = (): number =>
  VISIBLE_ITEM_COUNT_COLLAPSED * 44 + (VISIBLE_ITEM_COUNT_COLLAPSED - 1) * 6;

export const ANIMATION = {
  duration: { fast: 0.15, normal: 0.2, slow: 0.3, expand: 0.35 },
  ease: [0.4, 0, 0.2, 1] as const
} as const;

export const EXPAND_BUTTON = {
  collapsed: { marginTop: -60, paddingTop: 40 },
  expanded: { marginTop: 6, paddingTop: 4 }
} as const;

export const DEFAULT_PERIOD: CashFlowPeriod = 'weekly';

export const PERIOD_OPTIONS = (
  ['weekly', 'monthly'] as const satisfies readonly CashFlowPeriod[]
).map((value) => ({
  value,
  labelKey: `dashboard.cashFlow.periods.${value}`
}));

export const CASH_FLOW_CHART_MARGIN_TOP = 12,
  CASH_FLOW_CHART_MARGIN_BOTTOM = 12,
  CASH_FLOW_X_AXIS_HEIGHT = 22;

export const TOTAL_VISITORS_CHART_OUTER_CLASSNAME =
  'relative w-full min-w-0 flex-none shrink-0 overflow-visible h-[200px] md:h-[280px]';

export const TOTAL_VISITORS_CHART_CLASSNAME =
  '!mx-0 !h-full !min-h-0 !w-full !overflow-visible flex aspect-auto justify-center text-xs min-w-0 [&_.recharts-surface]:overflow-visible [&_.recharts-wrapper]:overflow-visible [&_svg]:overflow-visible';
