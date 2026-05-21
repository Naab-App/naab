import type { ReactNode } from 'react';
import { SettingsDescriptionRow } from '@/components/pages/_app/settings/settings-row';
import { useBreakpoint } from '@/hooks/common/breakpoint';

interface AppearanceSectionProps {
  title: string;
  description?: string;
  descriptionMobile?: string;
  children: ReactNode;
}

export function AppearanceSection(props: AppearanceSectionProps) {
  const { isMobile } = useBreakpoint();
  const description =
    isMobile && props.descriptionMobile
      ? props.descriptionMobile
      : props.description;

  return (
    <SettingsDescriptionRow title={props.title} description={description}>
      {props.children}
    </SettingsDescriptionRow>
  );
}
