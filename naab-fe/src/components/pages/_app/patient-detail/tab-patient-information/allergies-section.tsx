import { WarningDiamondIcon } from '@phosphor-icons/react';
import { TruncateText } from '@/components/common/truncate-text';
import { InformationSection } from '@/components/pages/_app/patient-detail/tab-patient-information/information-section';
import { Badge } from '@/components/ui/badge';
import { useAllergiesSection } from '@/hooks/pages/_app/patient-detail/allergies-section';
import type { PatientAllergyItem } from '@/lib/convex/data/allergies/types';

interface AllergiesSectionProps {
  title: string;
  items: PatientAllergyItem[];
}

export function AllergiesSection(props: AllergiesSectionProps) {
  const allergiesSection = useAllergiesSection({ items: props.items });

  return (
    <section className="flex min-w-0 flex-col gap-3">
      <InformationSection
        icon={WarningDiamondIcon}
        title={props.title}
      />
      <div className="flex min-w-0 flex-wrap gap-1.5 overflow-hidden">
        {allergiesSection.badges.map((badge) => (
          <Badge
            key={badge.id}
            variant={badge.variant}
            className="max-w-full min-w-0 shrink"
          >
            <TruncateText
              as="span"
              className="min-w-0 max-w-48 sm:max-w-72"
            >
              {badge.name}
            </TruncateText>
          </Badge>
        ))}
      </div>
    </section>
  );
}
