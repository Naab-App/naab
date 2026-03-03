import { WarningDiamondIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { InformationSection } from '@/components/pages/_app/patient-detail/tab-patient-information/information-section';
import { Badge } from '@/components/ui/badge';
import type { PatientAllergyItem } from '@/hooks/pages/_app/patient-detail';

interface AllergiesSectionProps {
  title: string;
  items: PatientAllergyItem[];
}

export function AllergiesSection(props: AllergiesSectionProps) {
  const { t } = useTranslation();
  const dangerItems = props.items.filter(
    (item) => item.dangerLevel === 'danger'
  );
  const normalItems = props.items.filter(
    (item) => item.dangerLevel === 'normal'
  );

  return (
    <section className="flex min-w-0 flex-col gap-3 overflow-hidden">
      <InformationSection
        icon={
          <WarningDiamondIcon
            weight="duotone"
            className="size-5 text-primary"
          />
        }
        title={props.title}
      />
      <div className="flex min-w-0 flex-col gap-3 overflow-hidden">
        {dangerItems.length > 0 && (
          <div className="flex min-w-0 flex-wrap gap-1.5 overflow-hidden">
            {dangerItems.map((item) => (
              <Badge
                key={item.id}
                variant="destructive"
                className="max-w-full min-w-0 shrink"
              >
                <TruncateText
                  as="span"
                  className="max-w-[200px] sm:max-w-[280px] w-full min-w-0"
                >
                  {item.name}
                </TruncateText>
              </Badge>
            ))}
          </div>
        )}
        {normalItems.length > 0 && (
          <div className="flex min-w-0 flex-col gap-1.5 overflow-hidden">
            <span className="shrink-0 text-xs font-medium text-text-secondary">
              {t('allergies.dangerLevel.normal')}
            </span>
            <div className="flex min-w-0 flex-wrap gap-1.5 overflow-hidden">
              {normalItems.map((item) => (
                <Badge
                  key={item.id}
                  variant="secondary"
                  className="max-w-full min-w-0 shrink"
                >
                  <TruncateText
                    as="span"
                    className="max-w-[200px] sm:max-w-[280px] w-full min-w-0"
                  >
                    {item.name}
                  </TruncateText>
                </Badge>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
