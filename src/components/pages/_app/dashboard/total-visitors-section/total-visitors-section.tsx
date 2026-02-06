import { useCallback, useState } from 'react';

import type { CashFlowPeriod } from '@/api/dashboard/types';

import { SensitiveSection, SensitiveSectionToggle } from '@/components/common';
import { DEFAULT_PERIOD } from './constants';
import { SectionContent } from './section-content';
import { SectionHeader } from './section-header';
import { Card } from '@/components/ui/card';
import { useHideNumbers } from '@/hooks/common';

export function TotalVisitorsSection() {
  const [period, setPeriod] = useState<CashFlowPeriod>(DEFAULT_PERIOD);
  const hideNumbers = useHideNumbers();
  const handlePeriodChange = useCallback((newPeriod: CashFlowPeriod) => {
    setPeriod(newPeriod);
  }, []);
  return (
    <Card className="pt-2 !px-0 !pb-0 gap-0.5 md:gap-4">
      <SectionHeader
        period={period}
        onPeriodChange={handlePeriodChange}
        toggleSlot={<SensitiveSectionToggle hideNumbers={hideNumbers} />}
      />
      <SensitiveSection hideNumbers={hideNumbers} className='px-5 pb-4'>
        <SectionContent period={period} />
      </SensitiveSection>
    </Card>
  );
}
