import type * as React from 'react';

import {
  CaretDownIcon,
  CheckIcon,
  MagnifyingGlassIcon
} from '@phosphor-icons/react';
import { cva, type VariantProps } from 'class-variance-authority';
import { useTranslation } from 'react-i18next';

import { TruncateText } from '@/components/common';
import type { Country } from '@/constants/common/countries';
import { usePhoneInput } from '@/hooks/common/phone-input';
import { cn } from '@/utils/common';

import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from '../ui/empty';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';

const phoneInputVariants = cva(
  'flex items-center bg-background-base focus-within:hover:bg-background-base transition-colors duration-150 border placeholder:text-text-tertiary overflow-hidden',
  {
    variants: {
      variant: {
        default:
          'border-border-default hover:border-border-dark focus-within:border-border-dark',
        error: 'border-error/90 hover:border-error focus-within:border-error'
      },
      size: {
        lg: 'h-10',
        xl: 'h-11',
        '2xl': 'h-12.5',
        '3xl': 'h-15'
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
  defaultCountryCode?: string;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  name?: string;
  'aria-invalid'?: boolean;
}

interface CountryItemProps {
  country: Country;
  label: string;
  isSelected: boolean;
  isHighlighted: boolean;
  onSelect: (country: Country) => void;
  style: React.CSSProperties;
}

function CountryItem(props: CountryItemProps) {
  return (
    <button
      type="button"
      onClick={() => props.onSelect(props.country)}
      style={props.style}
      className={cn(
        'absolute start-0 top-0 flex w-full cursor-pointer items-center gap-3 px-3 py-2.5 transition-colors',
        props.isSelected && 'bg-primary/10',
        props.isHighlighted && !props.isSelected && 'bg-secondary',
        !props.isSelected && !props.isHighlighted && 'hover:bg-secondary'
      )}
    >
      <div className="flex h-5 w-7 shrink-0 items-center justify-center border border-border-default bg-background-muted rounded-md overflow-hidden">
        <img
          src={`https://purecatamphetamine.github.io/country-flag-icons/3x2/${props.country.code}.svg`}
          alt={props.label}
          className="h-full w-full object-cover"
          loading="lazy"
        />
      </div>
      <div className="flex flex-1 items-center gap-2 overflow-hidden">
        <TruncateText className="text-start text-sm text-text-primary">
          {props.label}
        </TruncateText>
        <span className="shrink-0 text-sm text-text-tertiary" dir="ltr">
          {props.country.dialCode}
        </span>
      </div>
      {props.isSelected && (
        <CheckIcon className="size-4 shrink-0 text-primary" weight="bold" />
      )}
    </button>
  );
}

export function PhoneInput(props: PhoneInputProps) {
  const { t } = useTranslation();
  const phoneInput = usePhoneInput({
    defaultCountryCode: props.defaultCountryCode,
    value: props.value,
    onChange: props.onChange
  });

  const selectedLabel = phoneInput.getCountryLabel(phoneInput.selectedCountry);
  const inputVariant = props['aria-invalid'] ? 'error' : props.variant;

  return (
    <div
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
            className="flex h-full shrink-0 cursor-pointer items-center gap-1 border-e border-border-default bg-background-surface px-3 transition-colors hover:bg-secondary"
          >
            <div className="flex h-4 w-6 shrink-0 items-center justify-center overflow-hidden rounded-sm border border-border-default bg-background-muted">
              <img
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
          sideOffset={8}
          className="w-72 overflow-hidden p-0"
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
            className="max-h-64 overflow-auto overscroll-contain"
          >
            <div
              className="relative w-full"
              style={{ height: `${phoneInput.virtualizer.getTotalSize()}px` }}
            >
              {phoneInput.virtualizer.getVirtualItems().map((virtualItem) => {
                const country = phoneInput.filteredCountries[virtualItem.index];
                return (
                  <CountryItem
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
                  <EmptyTitle>{t('phoneInput.noCountriesFound')}</EmptyTitle>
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
        placeholder={props.placeholder ?? t('phoneInput.phonePlaceholder')}
        disabled={props.disabled}
        className="h-full flex-1 bg-transparent ps-3 text-sm text-text-primary outline-none placeholder:text-text-tertiary"
        dir="rtl"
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
