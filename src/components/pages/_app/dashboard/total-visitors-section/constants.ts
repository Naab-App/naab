export type VisitorsRange = '7d' | '30d' | '3m';

export const VISITOR_RANGE_OPTIONS: ReadonlyArray<{
  value: VisitorsRange;
  label: string;
}> = [
  { value: '7d', label: 'اخر 7 أيام' },
  { value: '30d', label: 'اخر 30 يوم' },
  { value: '3m', label: 'اخر 3 أشهر' }
];
