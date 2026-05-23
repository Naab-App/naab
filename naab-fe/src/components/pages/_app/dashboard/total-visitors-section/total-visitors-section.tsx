import {
  SensitiveSection,
  SensitiveSectionToggle
} from '@/components/common/sensitive-section';
import { SectionContentChart } from '@/components/pages/_app/dashboard/total-visitors-section/section-content-chart';
import { SectionHeader } from '@/components/pages/_app/dashboard/total-visitors-section/section-header';
import { Card } from '@/components/ui/card';
import { useSectionContent } from '@/hooks/pages/_app/dashboard/section-content';
import { useTotalVisitorsSection } from '@/hooks/pages/_app/dashboard/total-visitors-section';

export function TotalVisitorsSection() {
  const totalVisitorsSection = useTotalVisitorsSection();
  const sectionContent = useSectionContent({ section: totalVisitorsSection });

  return (
    <Card className="min-w-0 overflow-x-visible !pb-0.5 md:!pb-2.5">
      <SectionHeader
        section={totalVisitorsSection}
        toggleSlot={
          <SensitiveSectionToggle
            sensitiveNumbers={totalVisitorsSection.sensitiveNumbers}
          />
        }
      />
      <SensitiveSection
        className="-mx-3 -my-2 px-3 py-2 md:-mx-5 md:px-5"
        sensitiveNumbers={totalVisitorsSection.sensitiveNumbers}
      >
        <SectionContentChart sectionContent={sectionContent} />
      </SensitiveSection>
    </Card>
  );
}
