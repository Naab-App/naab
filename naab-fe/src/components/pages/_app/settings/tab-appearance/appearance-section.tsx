import type { ReactNode } from 'react';
import { SettingsDescriptionRow } from '@/components/pages/_app/settings/settings-row';

interface AppearanceSectionProps {
  title: string;
  description?: string;
  descriptionMobile?: string;
  children: ReactNode;
}

export function AppearanceSection(props: AppearanceSectionProps) {
  return (
    <SettingsDescriptionRow
      title={props.title}
      description={props.description}
      descriptionMobile={props.descriptionMobile}
    >
      {props.children}
    </SettingsDescriptionRow>
  );
}
