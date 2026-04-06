import type { CustomerStatusType } from '@/@types/pages/_app/dashboard';

export const CUSTOMER_BREAKDOWN_ORDER: ReadonlyArray<CustomerStatusType> = [
  'new',
  'returning',
  'underTreatment',
  'completed'
];

export const CUSTOMER_BREAKDOWN_META: Record<
  CustomerStatusType,
  {
    labelKey: string;
    shortLabelKey: string;
    color: string;
  }
> = {
  new: {
    labelKey: 'dashboard.customerBreakdown.status.new.label',
    shortLabelKey: 'dashboard.customerBreakdown.status.new.shortLabel',
    color: 'var(--color-chart-1)'
  },
  returning: {
    labelKey: 'dashboard.customerBreakdown.status.returning.label',
    shortLabelKey: 'dashboard.customerBreakdown.status.returning.shortLabel',
    color: 'var(--color-chart-2)'
  },
  underTreatment: {
    labelKey: 'dashboard.customerBreakdown.status.underTreatment.label',
    shortLabelKey:
      'dashboard.customerBreakdown.status.underTreatment.shortLabel',
    color: 'var(--color-chart-3)'
  },
  completed: {
    labelKey: 'dashboard.customerBreakdown.status.completed.label',
    shortLabelKey: 'dashboard.customerBreakdown.status.completed.shortLabel',
    color: 'var(--color-chart-4)'
  }
};

export const CUSTOMER_BREAKDOWN_DEFAULT_COUNTS: Record<
  CustomerStatusType,
  number
> = {
  new: 63200,
  returning: 15178,
  underTreatment: 13800,
  completed: 8002
};

export const STOCK_COLORS = {
  available: 'var(--primary)',
  lowStock: 'color-mix(in srgb, var(--primary) 60%, transparent)',
  outOfStock: 'color-mix(in srgb, var(--primary) 30%, transparent)'
};

export const DASHBOARD_ALL_PATIENTS_SKIP_LOADING_KEY =
  'dashboard:all-patients:skip-loading';
