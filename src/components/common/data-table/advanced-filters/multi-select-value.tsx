import { useCallback, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import { cn } from '@/utils/common/cn';

const VALUE_CONTROL_WIDTH_CLASS = 'flex-1 min-w-36';

interface MultiSelectValueProps {
  options: { label: string; value: string }[];
  value: string[];
  onChange: (value: string[]) => void;
}

export function MultiSelectValue(props: MultiSelectValueProps) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const options = props.options;
  const value = props.value;
  const onChange = props.onChange;

  const selectedLabels = useMemo(
    () =>
      value
        .map(
          (selectedValue) =>
            options.find((option) => option.value === selectedValue)?.label
        )
        .filter(Boolean),
    [options, value]
  );

  const handleToggle = useCallback(
    (optionValue: string) => {
      const newValue = value.includes(optionValue)
        ? value.filter((selectedValue) => selectedValue !== optionValue)
        : [...value, optionValue];
      onChange(newValue);
    },
    [onChange, value]
  );

  const displayText =
    selectedLabels.length > 0
      ? selectedLabels.join(', ')
      : t('common.advancedFilter.value');

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          ref={triggerRef}
          className={cn(
            'flex items-center h-9 px-3 text-sm rounded-lg border border-border-default whitespace-nowrap',
            'bg-background-base hover:border-border-dark transition-colors cursor-pointer truncate',
            VALUE_CONTROL_WIDTH_CLASS,
            selectedLabels.length === 0 && 'text-text-tertiary'
          )}
        >
          <TruncateText>{displayText}</TruncateText>
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-56 p-1.5">
        <div className="flex flex-col gap-0.5">
          {options.map((option) => (
            <button
              key={option.value}
              className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm hover:bg-background-elevated transition-colors cursor-pointer text-start"
              onClick={() => handleToggle(option.value)}
            >
              <Checkbox
                checked={value.includes(option.value)}
                className="pointer-events-none"
              />
              <TruncateText className="text-text-primary">
                {option.label}
              </TruncateText>
            </button>
          ))}
        </div>
      </PopoverContent>
    </Popover>
  );
}
