import { WarningDiamondIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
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
    <section className="flex flex-col gap-3">
      <InformationSection
        icon={
          <WarningDiamondIcon
            weight="duotone"
            className="size-5 text-primary"
          />
        }
        title={props.title}
      />
      <div className="flex flex-col gap-3">
        {dangerItems.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {dangerItems.map((item) => (
              <Badge key={item.id} variant="destructive">
                {item.name}
              </Badge>
            ))}
          </div>
        )}
        {normalItems.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-text-secondary">
              {t('allergies.dangerLevel.normal')}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {normalItems.map((item) => (
                <Badge key={item.id} variant="secondary">
                  {item.name}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
