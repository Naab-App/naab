export type VisitorsRange = '7d' | '30d' | '3m';

export const VISITOR_RANGE_OPTIONS: ReadonlyArray<{
  value: VisitorsRange;
  labelKey: string;
}> = [
  { value: '7d', labelKey: 'dashboard.totalVisitors.ranges.7d' },
  { value: '30d', labelKey: 'dashboard.totalVisitors.ranges.30d' },
  { value: '3m', labelKey: 'dashboard.totalVisitors.ranges.3m' }
];
