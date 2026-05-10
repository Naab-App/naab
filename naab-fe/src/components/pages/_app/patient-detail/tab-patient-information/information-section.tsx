import type { ReactNode } from 'react';

interface InformationSectionProps {
  icon: ReactNode;
  title: string;
  action?: ReactNode;
}

export function InformationSection(props: InformationSectionProps) {
  return (
    <div className="flex items-center justify-between gap-2.5">
      <div className="flex items-center gap-2.5">
        <div className="size-8 rounded-lg bg-primary/10 ring-1 ring-primary/20 flex items-center justify-center">
          {props.icon}
        </div>
        <span className="text-base font-medium">{props.title}</span>
      </div>
      {props.action}
    </div>
  );
}
