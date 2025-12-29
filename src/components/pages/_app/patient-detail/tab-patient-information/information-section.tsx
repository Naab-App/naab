import type { ReactNode } from 'react';

interface InformationSectionProps {
  icon: ReactNode;
  title: string;
}

interface InformationSectionComponentProps {
  props: InformationSectionProps;
}

export function InformationSection(props: InformationSectionComponentProps) {
  const sectionProps = props.props;

  return (
    <div className="flex items-center gap-2.5">
      <div className="size-8 rounded-lg bg-primary/10 ring-1 ring-primary/20 flex items-center justify-center">
        {sectionProps.icon}
      </div>
      <span className="text-base font-medium">{sectionProps.title}</span>
    </div>
  );
}
