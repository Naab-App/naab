import { useCallback, useLayoutEffect, useMemo } from 'react';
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
  const options = props.options;
  const value = props.value;
  const onChange = props.onChange;

  const baseSelection = useMemo(() => {
    if (options.length === 0) {
      return [];
    }
    if (value.length > 0) {
      return value;
    }

    return [options[0].value];
  }, [options, value]);

  useLayoutEffect(() => {
    if (options.length === 0) {
      return;
    }
    if (value.length === 0) {
      onChange([options[0].value]);
    }
  }, [value.length, options, onChange]);

  const selectedLabels = useMemo(
    () =>
      baseSelection
        .map(
          (selectedValue) =>
            options.find((option) => option.value === selectedValue)?.label
        )
        .filter((v) => !!v),
    [options, baseSelection]
  );

  const handleToggle = useCallback(
    (optionValue: string) => {
      if (options.length === 0) {
        return;
      }
      const selection = value.length > 0 ? value : [options[0].value];
      const newValue = selection.includes(optionValue)
        ? selection.filter((selectedValue) => selectedValue !== optionValue)
        : [...selection, optionValue];
      if (newValue.length === 0) {
        onChange([options[0].value]);
      } else {
        onChange(newValue);
      }
    },
    [onChange, options, value]
  );

  const displayText = selectedLabels.join(', ');
  const shouldAutoFocus = resolveAutoFocus(!!props.isFirstValueFocusTarget);

  if (options.length === 0) {
    return null;
  }

  return (
    <Combobox
      items={options}
      selectedValues={baseSelection}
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
          {...(shouldAutoFocus
            ? ({ 'data-advanced-filter-first-value': '' } as const)
            : {})}
        >
          <TruncateText>{displayText}</TruncateText>
        </button>
      )}
      renderOption={(option) => (
        <>
          <Checkbox
            checked={baseSelection.includes(option.value)}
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
