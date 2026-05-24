import { SensitiveSection } from '@/components/common/sensitive-section/sensitive-section';
import { SectionContentChart } from '@/components/pages/_app/dashboard/total-visitors-section/section-content-chart';
import { SectionHeader } from '@/components/pages/_app/dashboard/total-visitors-section/section-header';
import { Card } from '@/components/ui/card';
import { useTotalVisitorsSection } from '@/hooks/pages/_app/dashboard/total-visitors-section';

export function TotalVisitorsSection() {
  const totalVisitorsSection = useTotalVisitorsSection();

  return (
    <Card className="min-w-0 overflow-x-visible !pb-0.5 md:!pb-2.5">
      <SectionHeader section={totalVisitorsSection} />
      <SensitiveSection
        className="-mx-3 -my-2 px-3 py-2 md:-mx-5 md:px-5"
        hideNumbers={totalVisitorsSection.sensitiveNumbers}
      >
        <SectionContentChart
          sectionContent={totalVisitorsSection.sectionContent}
        />
      </SensitiveSection>
    </Card>
  );
}
