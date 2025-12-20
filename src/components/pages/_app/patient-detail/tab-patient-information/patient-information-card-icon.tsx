import type { ReactNode } from 'react';

interface PatientInformationCardIconProps {
  icon: ReactNode;
}

interface PatientInformationCardIconComponentProps {
  props: PatientInformationCardIconProps;
}

export function PatientInformationCardIcon(
  props: PatientInformationCardIconComponentProps
) {
  const iconProps = props.props;
  return (
    <div className="size-10 rounded-xl bg-primary/10 ring-1 ring-primary/20 flex items-center justify-center">
      {iconProps.icon}
    </div>
  );
}
