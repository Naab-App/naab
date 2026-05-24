import type { Icon } from '@phosphor-icons/react';
import type { ReactNode } from 'react';

interface InformationSectionProps {
  icon: Icon;
  title: string;
  action?: ReactNode;
}

export function InformationSection(props: InformationSectionProps) {
  const IconComponent = props.icon;

  return (
    <div className="flex min-w-0 items-center justify-between gap-2.5">
      <div className="flex min-w-0 items-center gap-2.5">
        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 ring-1 ring-primary/20">
          <IconComponent weight="duotone" className="size-5 text-primary" />
        </div>
        <h2 className="min-w-0 truncate text-base font-medium text-text-primary">
          {props.title}
        </h2>
      </div>
      {props.action != null ? (
        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
          {props.action}
        </div>
      ) : null}
    </div>
  );
}
