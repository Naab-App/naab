import type { CashFlowPeriod } from '@/lib/domain-types/dashboard';

export const DEFAULT_PERIOD: CashFlowPeriod = 'weekly';

export const PERIOD_OPTIONS: { value: CashFlowPeriod; labelKey: string }[] = [
  { value: 'weekly', labelKey: 'dashboard.cashFlow.periods.weekly' },
  { value: 'monthly', labelKey: 'dashboard.cashFlow.periods.monthly' }
];
