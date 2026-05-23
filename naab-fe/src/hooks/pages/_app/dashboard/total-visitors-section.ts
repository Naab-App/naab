import { useState } from 'react';
import type { CashFlowPeriod } from '@/lib/convex/data/dashboard';
import { DEFAULT_PERIOD } from '@/constants/pages/_app/dashboard';
import { useSensitiveNumbers } from '@/hooks/common/sensitive-numbers';

export type TotalVisitorsSectionState = ReturnType<
  typeof useTotalVisitorsSection
>;

export function useTotalVisitorsSection() {
  const [period, setPeriod] = useState<CashFlowPeriod>(DEFAULT_PERIOD);
  const sensitiveNumbers = useSensitiveNumbers();

  return {
    period,
    handlePeriodChange: setPeriod,
    sensitiveNumbers
  };
}
