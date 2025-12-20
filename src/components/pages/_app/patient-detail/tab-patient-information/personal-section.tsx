import { UserCircleIcon } from '@phosphor-icons/react';

import { PatientInformationCardIcon } from './patient-information-card-icon';
import { PatientInformationItem } from './patient-information-item';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { TabPatientInformationItem } from '@/hooks/pages/_app/patient-detail/tab-patient-information';

interface PersonalSectionProps {
  section: {
    title: string;
    items: TabPatientInformationItem[];
  };
}

interface PersonalSectionComponentProps {
  props: PersonalSectionProps;
}

export function PersonalSection(props: PersonalSectionComponentProps) {
  const sectionProps = props.props;
  const section = sectionProps.section;

  return (
    <Card className="gap-0 p-5">
      <CardHeader className="flex flex-row items-center justify-between gap-3 border-b border-border-default/60 !pb-3.5">
        <div className="flex items-center gap-2">
          <PatientInformationCardIcon
            props={{
              icon: (
                <UserCircleIcon
                  weight="duotone"
                  className="size-6 text-primary"
                />
              )
            }}
          />
          <CardTitle className="text-lg tracking-tight">
            {section.title}
          </CardTitle>
        </div>
      </CardHeader>
      <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-5">
        {section.items.map((item) => (
          <PatientInformationItem key={item.label} props={{ item }} />
        ))}
      </CardContent>
    </Card>
  );
}
