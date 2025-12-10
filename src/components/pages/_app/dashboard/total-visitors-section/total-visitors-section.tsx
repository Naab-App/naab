import { useState } from 'react';

import { VISITOR_RANGE_OPTIONS, type VisitorsRange } from './constants';
import { SectionContent } from './section-content';
import { SectionHeader } from './section-header';
import { Card } from '@/components/ui/card';

export function TotalVisitorsSection() {
  const [range, setRange] = useState<VisitorsRange>(
    VISITOR_RANGE_OPTIONS[0].value
  );

  return (
    <Card className="py-6">
      <SectionHeader activeRange={range} onRangeChange={setRange} />
      <SectionContent range={range} />
    </Card>
  );
}
