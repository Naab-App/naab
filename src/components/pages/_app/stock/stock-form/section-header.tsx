import type { Icon } from '@phosphor-icons/react';

interface SectionHeaderProps {
  icon: Icon;
  title: string;
  subtitle?: string;
}

export function SectionHeader(props: SectionHeaderProps) {
  const IconComponent = props.icon;

  return (
    <div className="flex items-start gap-3">
      <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
        <IconComponent size={20} weight="duotone" className="text-primary" />
      </div>
      <div>
        <h2 className="text-base font-semibold text-text-primary">
          {props.title}
        </h2>
        {props.subtitle && (
          <p className="text-sm text-text-secondary mt-0.5">{props.subtitle}</p>
        )}
      </div>
    </div>
  );
}
