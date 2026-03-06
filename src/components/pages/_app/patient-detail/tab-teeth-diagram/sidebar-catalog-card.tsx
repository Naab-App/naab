import { memo } from 'react';
import { PencilSimpleIcon } from '@phosphor-icons/react';
import { TruncateText } from '@/components/common/truncate-text';
import { cn } from '@/utils/common/cn';
import { formatCurrency } from '@/utils/common/currency';

interface SidebarCatalogCardProps {
  treatment: {
    id: string;
    name: string;
    color: string;
    code?: string | null;
    price?: number;
  };
  overriddenPrice: number | undefined;
  onClickCard: () => void;
}

export const SidebarCatalogCard = memo(function SidebarCatalogCard(
  props: SidebarCatalogCardProps
) {
  const displayPrice = props.overriddenPrice ?? props.treatment.price ?? 0;

  return (
    <button
      type="button"
      onClick={props.onClickCard}
      className={cn(
        'group flex w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-start',
        'border-border-default/60 bg-background-default hover:border-border-default hover:bg-background-surface/50 transition-all duration-100'
      )}
    >
      <span
        className="size-4 rounded-[10px] shrink-0 ring-1 ring-black/5"
        style={{ backgroundColor: props.treatment.color }}
      />
      <div className="flex-1 min-w-0">
        <TruncateText as="p" className="text-sm font-medium text-text-primary">
          {props.treatment.name}
        </TruncateText>
        {props.treatment.code && (
          <TruncateText as="p" className="text-xs text-text-tertiary">
            {props.treatment.code}
          </TruncateText>
        )}
      </div>
      <div className="flex items-center gap-1.5 shrink-0">
        {props.overriddenPrice !== undefined &&
          props.overriddenPrice !== props.treatment.price && (
            <PencilSimpleIcon className="size-4 text-primary" />
          )}
        <span className="text-sm font-medium text-text-secondary tabular-nums">
          {formatCurrency(displayPrice)}
        </span>
      </div>
    </button>
  );
});
