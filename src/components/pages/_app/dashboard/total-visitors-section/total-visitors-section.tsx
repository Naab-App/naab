import { useCallback, useState } from 'react';

import type { CashFlowPeriod } from '@/api/dashboard/types';

import { DEFAULT_PERIOD } from './constants';
import { SectionContent } from './section-content';
import { SectionHeader } from './section-header';
import { Card } from '@/components/ui/card';

export function TotalVisitorsSection() {
  const [period, setPeriod] = useState<CashFlowPeriod>(DEFAULT_PERIOD);

  const handlePeriodChange = useCallback((newPeriod: CashFlowPeriod) => {
    setPeriod(newPeriod);
  }, []);

  const sectionHeaderProps = {
    period,
    onPeriodChange: handlePeriodChange
  };

  const sectionContentProps = {
    period
  };

  return (
    <Card className="py-4 md:py-6">
      <SectionHeader props={sectionHeaderProps} />
      <SectionContent props={sectionContentProps} />
    </Card>
  );
}
