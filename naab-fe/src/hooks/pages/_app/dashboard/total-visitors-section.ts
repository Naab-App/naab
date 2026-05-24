import { useState } from 'react';
import type { HideNumbersState } from '@/@types/common/components/sensitive-section/sensitive-section.types';
import type { CashFlowPeriod } from '@/lib/convex/data/dashboard';
import { DEFAULT_PERIOD } from '@/constants/pages/_app/dashboard';
import { useSensitiveNumbers } from '@/hooks/common/sensitive-numbers';
import {
  useSectionContent,
  type SectionContentHook
} from '@/hooks/pages/_app/dashboard/section-content';

export interface TotalVisitorsSectionControls {
  period: CashFlowPeriod;
  handlePeriodChange: (period: CashFlowPeriod) => void;
  sensitiveNumbers: HideNumbersState;
}

export type TotalVisitorsSectionState = TotalVisitorsSectionControls & {
  sectionContent: SectionContentHook;
};

export function useTotalVisitorsSection(): TotalVisitorsSectionState {
  const [period, setPeriod] = useState<CashFlowPeriod>(DEFAULT_PERIOD);
  const sensitiveNumbers = useSensitiveNumbers();
  const section: TotalVisitorsSectionControls = {
    period,
    handlePeriodChange: setPeriod,
    sensitiveNumbers
  };
  const sectionContent = useSectionContent({ section });

  return {
    ...section,
    sectionContent
  };
}
