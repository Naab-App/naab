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
    label: string;
    shortLabel: string;
    color: string;
  }
> = {
  new: {
    label: 'العملاء الجدد',
    shortLabel: 'عملاء جدد',
    color: 'var(--color-chart-1)'
  },
  returning: {
    label: 'العملاء العائدون',
    shortLabel: 'عملاء عائدون',
    color: 'var(--color-chart-2)'
  },
  underTreatment: {
    label: 'تحت العلاج',
    shortLabel: 'تحت العلاج',
    color: 'var(--color-chart-3)'
  },
  completed: {
    label: 'أنهى العلاج',
    shortLabel: 'أنهى العلاج',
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
