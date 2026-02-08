import { MinusIcon, PlusIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { cn } from '@/utils/common';

interface QuantitySelectorProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  disabled?: boolean;
  className?: string;
}

export function QuantitySelector(props: QuantitySelectorProps) {
  const { t } = useTranslation();
  const { value, onChange, min = 0, max, disabled = false, className } = props;

  const handleDecrement = () => {
    if (value > min) {
      onChange(value - 1);
    }
  };

  const handleIncrement = () => {
    if (max === undefined || value < max) {
      onChange(value + 1);
    }
  };

  const canDecrement = value > min && !disabled;
  const canIncrement = (max === undefined || value < max) && !disabled;

  return (
    <div className={cn('flex items-center gap-1', className)}>
      <button
        type="button"
        onClick={handleDecrement}
        disabled={!canDecrement}
        className={cn(
          'flex items-center justify-center size-8 rounded-lg border transition-all duration-150',
          canDecrement
            ? 'border-border-default bg-background-base hover:bg-background-surface active:scale-95 cursor-pointer'
            : 'border-border-subtle bg-background-muted cursor-not-allowed opacity-50'
        )}
        aria-label={t('common.tooltips.decreaseQuantity')}
      >
        <MinusIcon size={16} weight="bold" className="text-text-secondary" />
      </button>
      <span className="min-w-8 text-center text-sm font-medium text-text-primary tabular-nums">
        {value}
      </span>
      <button
        type="button"
        onClick={handleIncrement}
        disabled={!canIncrement}
        className={cn(
          'flex items-center justify-center size-8 rounded-lg border transition-all duration-150',
          canIncrement
            ? 'border-primary/30 bg-primary/10 hover:bg-primary/20 active:scale-95 cursor-pointer'
            : 'border-border-subtle bg-background-muted cursor-not-allowed opacity-50'
        )}
        aria-label={t('common.tooltips.increaseQuantity')}
      >
        <PlusIcon size={16} weight="bold" className="text-primary" />
      </button>
    </div>
  );
}
