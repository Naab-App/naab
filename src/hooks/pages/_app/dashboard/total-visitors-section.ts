import { useCallback, useState } from 'react';
import type { CashFlowPeriod } from '@/lib/domain-types/dashboard';
import { DEFAULT_PERIOD } from '@/components/pages/_app/dashboard/total-visitors-section/constants';
import { useSensitiveNumbers } from '@/hooks/common/sensitive-numbers';

export interface TotalVisitorsSectionState {
  period: CashFlowPeriod;
  handlePeriodChange: (period: CashFlowPeriod) => void;
  sensitiveNumbers: ReturnType<typeof useSensitiveNumbers>;
}

export function useTotalVisitorsSection(): TotalVisitorsSectionState {
  const [period, setPeriod] = useState<CashFlowPeriod>(DEFAULT_PERIOD);
  const sensitiveNumbers = useSensitiveNumbers();
  const handlePeriodChange = useCallback((newPeriod: CashFlowPeriod) => {
    setPeriod(newPeriod);
  }, []);

  return {
    period,
    handlePeriodChange,
    sensitiveNumbers
  };
}
