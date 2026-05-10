import * as React from 'react';
import { CaretDownIcon, MagnifyingGlassIcon } from '@phosphor-icons/react';
import { type VariantProps, cva } from 'class-variance-authority';
import { useTranslation } from 'react-i18next';
import { CachedImage } from '@/components/common/cached-image';
import { PhoneInputCountryItem } from '@/components/common/phone-input-country-item';
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle
} from '@/components/ui/empty';
import {
  Popover,
  PopoverContent,
  PopoverTrigger
} from '@/components/ui/popover';
import { useDirection } from '@/hooks/common/direction';
import { usePhoneInput } from '@/hooks/common/phone-input';
import { cn } from '@/utils/common/cn';
import { isDataInvalid } from '@/utils/common/data-invalid';
import { normalizeIsraelPalestinePhone } from '@/utils/common/normalize-israel-palestine-phone';

const phoneInputVariants = cva(
  'flex shrink-0 cursor-text items-center bg-background-base border placeholder:text-text-tertiary overflow-hidden transition-colors duration-150',
  {
    variants: {
      variant: {
        default: 'border-border-default focus-within:border-border-dark',
        error: 'border-error/90 focus-within:border-error'
      },
      size: {
        lg: 'h-10 min-h-10',
        xl: 'h-11 min-h-11',
        '2xl': 'h-12.5 min-h-12.5',
        '3xl': 'h-15 min-h-15'
      },
      roundness: {
        default: 'rounded-lg',
        full: 'rounded-full'
      }
    },
    defaultVariants: {
      variant: 'default',
      size: 'lg',
      roundness: 'default'
    }
  }
);

type PhoneInputVariantProps = VariantProps<typeof phoneInputVariants>;

interface PhoneInputProps extends PhoneInputVariantProps {
  value?: string;
  onChange?: (value: string) => void;
  onBlur?: React.FocusEventHandler<HTMLInputElement>;

  normalizeIlPsOnBlur?: boolean;
  defaultCountryCode?: string;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  name?: string;
  'data-invalid'?: boolean;
}

export function PhoneInput(props: PhoneInputProps) {
  const { t } = useTranslation();
  const direction = useDirection();
  const phoneInput = usePhoneInput({
    defaultCountryCode: props.defaultCountryCode,
    value: props.value,
    onChange: props.onChange
  });

  const handleTelBlur = (event: React.FocusEvent<HTMLInputElement>) => {
    props.onBlur?.(event);

    if (!props.normalizeIlPsOnBlur || !props.onChange) {
      return;
    }

    const full =
      `${phoneInput.selectedCountry.dialCode}${phoneInput.phoneNumber}`.replace(
        /\s/g,
        ''
      );
    if (!full.startsWith('+')) {
      return;
    }

    const normalized = normalizeIsraelPalestinePhone(full).replace(/\s/g, '');
    if (normalized !== full) {
      props.onChange(normalized);
    }
  };

  const selectedLabel = phoneInput.getCountryLabel(phoneInput.selectedCountry);
  const inputVariant = isDataInvalid(props) ? 'error' : props.variant;

  return (
    <div
      onClick={(e) => {
        if (props.disabled) return;
        if (e.target instanceof HTMLInputElement) return;
        if ((e.target as HTMLElement).closest('button')) return;
        e.preventDefault();
        e.currentTarget
          .querySelector<HTMLInputElement>('input[type="tel"]')
          ?.focus();
      }}
      className={cn(
        phoneInputVariants({
          variant: inputVariant,
          size: props.size,
          roundness: props.roundness
        }),
        props.disabled && 'pointer-events-none opacity-50',
        props.className
      )}
    >
      <Popover
        open={phoneInput.isOpen}
        onOpenChange={phoneInput.handleOpenChange}
      >
        <PopoverTrigger asChild disabled={props.disabled}>
          <button
            type="button"
            className="flex h-full shrink-0 cursor-pointer items-center gap-1 border-e border-border-default bg-background-surface px-3"
          >
            <div className="flex h-4 w-6 shrink-0 items-center justify-center overflow-hidden rounded-sm border border-border-default bg-background-muted">
              <CachedImage
                src={`https://purecatamphetamine.github.io/country-flag-icons/3x2/${phoneInput.selectedCountry.code}.svg`}
                alt={selectedLabel}
                className="h-full w-full object-cover"
              />
            </div>
            <CaretDownIcon
              className="size-3.5 text-text-tertiary"
              weight="bold"
            />
          </button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          side="bottom"
          sideOffset={8}
          className="flex max-h-(--radix-popover-content-available-height) w-72 flex-col overflow-hidden p-0"
        >
          <div className="flex items-center gap-2 border-b border-border-default px-3 py-2.5">
            <MagnifyingGlassIcon
              className="size-4 text-text-tertiary"
              weight="regular"
            />
            <input
              ref={phoneInput.searchInputRef}
              type="text"
              value={phoneInput.searchQuery}
              onChange={(e) => phoneInput.setSearchQuery(e.target.value)}
              onKeyDown={phoneInput.handleKeyDown}
              placeholder={t('phoneInput.searchPlaceholder')}
              className="flex-1 bg-transparent text-sm text-text-primary outline-none placeholder:text-text-tertiary"
            />
          </div>
          <div
            ref={phoneInput.setScrollElement}
            onWheel={(e) => e.stopPropagation()}
            className="max-h-64 min-h-0 flex-1 overflow-auto overscroll-contain"
          >
            <div
              className="relative w-full"
              style={{ height: `${phoneInput.virtualizer.getTotalSize()}px` }}
            >
              {phoneInput.virtualizer.getVirtualItems().map((virtualItem) => {
                const country = phoneInput.filteredCountries[virtualItem.index];

                return (
                  <PhoneInputCountryItem
                    key={country.code}
                    country={country}
                    label={phoneInput.getCountryLabel(country)}
                    isSelected={
                      country.code === phoneInput.selectedCountry.code
                    }
                    isHighlighted={
                      virtualItem.index === phoneInput.highlightedIndex
                    }
                    onSelect={phoneInput.handleCountrySelect}
                    style={{
                      height: `${virtualItem.size}px`,
                      transform: `translateY(${virtualItem.start}px)`
                    }}
                  />
                );
              })}
            </div>
          </div>
          {phoneInput.filteredCountries.length === 0 && (
            <div className="px-3 py-2">
              <Empty>
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <MagnifyingGlassIcon className="size-5" />
                  </EmptyMedia>
                  <EmptyTitle>
                    {phoneInput.searchQuery.trim()
                      ? t('common.dataTable.criteriaEmptyDescription')
                      : t('phoneInput.noCountriesFound')}
                  </EmptyTitle>
                </EmptyHeader>
              </Empty>
            </div>
          )}
        </PopoverContent>
      </Popover>
      <input
        type="tel"
        inputMode="numeric"
        value={phoneInput.phoneNumber}
        onChange={(e) => phoneInput.handlePhoneNumberChange(e.target.value)}
        onBlur={handleTelBlur}
        placeholder={props.placeholder ?? t('phoneInput.phonePlaceholder')}
        disabled={props.disabled}
        className="h-full flex-1 bg-transparent ps-3 text-sm text-text-primary outline-none placeholder:text-text-tertiary"
        dir={direction}
      />
      {props.name && (
        <input
          type="hidden"
          name={props.name}
          value={`${phoneInput.selectedCountry.dialCode}${phoneInput.phoneNumber}`}
        />
      )}
    </div>
  );
}
