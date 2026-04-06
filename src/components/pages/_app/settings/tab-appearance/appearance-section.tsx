import type { ReactNode } from 'react';

interface AppearanceSectionProps {
  title: string;
  description?: string;
  children: ReactNode;
}

export function AppearanceSection(props: AppearanceSectionProps) {
  return (
    <div className="flex flex-row items-center justify-between gap-3 sm:gap-4 py-2.5 md:py-5">
      <div className="flex min-w-0 flex-1 flex-col gap-y-0.5 overflow-hidden">
        <span className="text-xs md:text-sm font-medium text-text-primary">
          {props.title}
        </span>
        {props.description && (
          <span className="text-[10px] md:text-sm text-text-secondary">
            {props.description}
          </span>
        )}
      </div>
      <div className="flex items-center shrink-0">{props.children}</div>
    </div>
  );
}
