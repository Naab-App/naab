import type { ReactNode } from 'react';

interface AppearanceSectionProps {
  title: string;
  description?: string;
}

interface AppearanceSectionComponentProps {
  props: AppearanceSectionProps;
  children: ReactNode;
}

export function AppearanceSection(props: AppearanceSectionComponentProps) {
  const sectionProps = props.props;

  return (
    <div className="flex items-center justify-between py-5">
      <div className="flex flex-col gap-y-0.5">
        <span className="text-sm font-medium text-text-primary">
          {sectionProps.title}
        </span>
        {sectionProps.description && (
          <span className="text-sm text-text-secondary">
            {sectionProps.description}
          </span>
        )}
      </div>
      <div className="flex items-center">{props.children}</div>
    </div>
  );
}
