import { useVirtualNumberInput } from '@/hooks/common/virtual-number-input';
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
  const hasError = props.hasError ?? false;
  const virtualInput = useVirtualNumberInput({
    initialValue: props.value,
    onChange: props.onChange,
    maxDecimals: props.maxDecimals ?? 2,
    maxValue: props.maxValue,
    replaceFirstDigitSessionId: props.replaceFirstDigitSessionId
  });
  const { displayParts, isEmpty } = virtualInput;
  const tone = (active: boolean) =>
    cn(
      'transition-colors duration-100',
      hasError ? 'text-error' : active ? 'text-text-primary' : 'text-text-tertiary'
    );

  return (
    <div className={cn('flex flex-col items-center', props.className)}>
      <div className="flex items-center justify-center gap-1 ltr:flex-row rtl:flex-row-reverse">
        <span className={cn('text-5xl font-bold', tone(true))}>
          {props.currencySymbol ?? getCurrencySymbol()}
        </span>
        <span className="text-5xl font-bold min-w-[97px] text-end" dir="ltr">
          {isEmpty ? (
            <span className={tone(false)}>{props.placeholder ?? '0.00'}</span>
          ) : (
            <>
              <span className={tone(true)}>{displayParts.integerPart}</span>
              <span className={tone(displayParts.hasDot)}>.</span>
              <span
                className={cn(
                  'inline-block min-w-[54px] text-start',
                  tone(Boolean(displayParts.enteredDecimals))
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
