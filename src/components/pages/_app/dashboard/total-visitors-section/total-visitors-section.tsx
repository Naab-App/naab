import { SectionContent } from './section-content';
import { SectionHeader } from './section-header';
import { Card } from '@/components/ui/card';

export function TotalVisitorsSection() {
  return (
    <Card className="py-6">
      <SectionHeader />
      <SectionContent />
    </Card>
  );
}
