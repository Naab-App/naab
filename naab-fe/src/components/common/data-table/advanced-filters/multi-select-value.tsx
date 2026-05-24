import { useLayoutEffect } from 'react';
import { TruncateText } from '@/components/common/truncate-text';
import { Checkbox } from '@/components/ui/checkbox';
import { Combobox } from '@/components/ui/combobox';
import { resolveAutoFocus } from '@/utils/common/can-auto-focus';
import { cn } from '@/utils/common/cn';

const VALUE_CONTROL_WIDTH_CLASS = 'flex-1 min-w-36';

interface MultiSelectValueProps {
  options: { label: string; value: string }[];
  value: string[];
  onChange: (value: string[]) => void;
  isFirstValueFocusTarget?: boolean;
  exclusiveOverlayKey?: string;
}

export function MultiSelectValue(props: MultiSelectValueProps) {
  const firstOption = props.options[0];

  useLayoutEffect(() => {
    if (firstOption && props.value.length === 0) {
      props.onChange([firstOption.value]);
    }
  }, [firstOption?.value, props.value.length, props.onChange]);

  if (!firstOption) {
    return null;
  }

  const selection =
    props.value.length > 0 ? props.value : [firstOption.value];
  const shouldAutoFocus = resolveAutoFocus(!!props.isFirstValueFocusTarget);
  const firstValueMark = shouldAutoFocus
    ? ({ 'data-advanced-filter-first-value': '' } as const)
    : {};
  const displayText = selection
    .map(
      (selectedValue) =>
        props.options.find((option) => option.value === selectedValue)?.label
    )
    .filter((label): label is string => Boolean(label))
    .join(', ');

  const handleToggle = (optionValue: string) => {
    const current =
      props.value.length > 0 ? props.value : [firstOption.value];
    const next = current.includes(optionValue)
      ? current.filter((selectedValue) => selectedValue !== optionValue)
      : [...current, optionValue];
    props.onChange(next.length === 0 ? [firstOption.value] : next);
  };

  return (
    <Combobox
      items={props.options}
      selectedValues={selection}
      onItemSelect={(option) => handleToggle(option.value)}
      closeOnSelect={false}
      getItemValue={(option) => option.value}
      getItemLabel={(option) => option.label}
      matchTriggerWidth
      contentClassName="overflow-x-hidden"
      listClassName="p-1.5"
      itemClassName="rounded-lg px-2.5 py-2 gap-2.5"
      motionKey="advanced-filter-multi-select-highlight"
      renderTrigger={() => (
        <button
          type="button"
          data-exclusive-overlay-key={props.exclusiveOverlayKey}
          className={cn(
            'flex items-center h-9 px-3 text-sm rounded-lg border border-border-default whitespace-nowrap',
            'bg-background-base hover:border-border-dark transition-colors cursor-pointer truncate',
            VALUE_CONTROL_WIDTH_CLASS
          )}
          autoFocus={shouldAutoFocus}
          {...firstValueMark}
        >
          <TruncateText>{displayText}</TruncateText>
        </button>
      )}
      renderOption={(option) => (
        <>
          <Checkbox
            checked={selection.includes(option.value)}
            className="pointer-events-none"
          />
          <TruncateText className="text-text-primary">
            {option.label}
          </TruncateText>
        </>
      )}
    />
  );
}
