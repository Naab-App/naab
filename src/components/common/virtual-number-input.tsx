import {
  type UseVirtualNumberInputOptions,
  useVirtualNumberInput
} from '@/hooks/common/virtual-number-input';
import { cn } from '@/utils/common/cn';
import { getCurrencySymbol } from '@/utils/common/currency';

interface VirtualNumberInputProps {
  currencySymbol?: string;
  placeholder?: string;
  className?: string;
  hasError?: boolean;
  value?: string;
  onChange?: (value: string) => void;
  maxDecimals?: number;
  maxValue?: number;
  replaceFirstDigitSessionId?: number;
}

export function VirtualNumberInput(props: VirtualNumberInputProps) {
  const currencySymbol = props.currencySymbol ?? getCurrencySymbol();
  const placeholder = props.placeholder ?? '0.00';
  const hasError = props.hasError ?? false;

  const virtualInput = useVirtualNumberInput({
    initialValue: props.value ?? '',
    onChange: props.onChange,
    maxDecimals: props.maxDecimals ?? 2,
    maxValue: props.maxValue,
    replaceFirstDigitSessionId: props.replaceFirstDigitSessionId
  });

  const { displayParts } = virtualInput;

  return (
    <div className={cn('flex flex-col items-center', props.className)}>
      <div className="flex items-center justify-center gap-1 ltr:flex-row rtl:flex-row-reverse">
        <span
          className={cn(
            'text-5xl font-bold transition-colors duration-100',
            hasError ? 'text-error' : 'text-text-primary'
          )}
        >
          {currencySymbol}
        </span>
        <span className="text-5xl font-bold min-w-[97px] text-end" dir="ltr">
          {virtualInput.isEmpty ? (
            <span
              className={cn(
                'transition-colors duration-100',
                hasError ? 'text-error' : 'text-text-tertiary'
              )}
            >
              {placeholder}
            </span>
          ) : (
            <>
              <span
                className={cn(
                  'transition-colors duration-100',
                  hasError ? 'text-error' : 'text-text-primary'
                )}
              >
                {displayParts.integerPart}
              </span>
              <span
                className={cn(
                  'transition-colors duration-100',
                  hasError
                    ? 'text-error'
                    : displayParts.hasDot
                      ? 'text-text-primary'
                      : 'text-text-tertiary'
                )}
              >
                .
              </span>
              <span
                className={cn(
                  'inline-block text-start min-w-[54px] transition-colors duration-100',
                  hasError
                    ? 'text-error'
                    : displayParts.enteredDecimals
                      ? 'text-text-primary'
                      : 'text-text-tertiary'
                )}
              >
                {displayParts.enteredDecimals}
                {displayParts.paddingDecimals}
              </span>
            </>
          )}
        </span>
      </div>
    </div>
  );
}

export { useVirtualNumberInput, type UseVirtualNumberInputOptions };
