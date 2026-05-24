import type { CSSProperties } from 'react';
import { CheckIcon } from '@phosphor-icons/react';
import { CachedImage } from '@/components/common/cached-image';
import { TruncateText } from '@/components/common/truncate-text';
import type { Country } from '@/constants/common/countries';
import { cn } from '@/utils/common/cn';

interface PhoneInputCountryItemProps {
  country: Country;
  label: string;
  isSelected: boolean;
  isHighlighted: boolean;
  onSelect: (country: Country) => void;
  style: CSSProperties;
}

export function PhoneInputCountryItem(props: PhoneInputCountryItemProps) {
  return (
    <button
      type="button"
      onClick={() => props.onSelect(props.country)}
      style={props.style}
      className={cn(
        'absolute start-0 top-0 flex w-full cursor-pointer items-center gap-3 px-3 py-2.5 text-sm text-text-secondary transition-colors duration-200',
        props.isSelected
          ? 'bg-primary/10'
          : props.isHighlighted
            ? 'bg-secondary text-secondary-foreground'
            : 'hover:bg-secondary hover:text-secondary-foreground'
      )}
    >
      <div className="flex h-5 w-7 shrink-0 items-center justify-center overflow-hidden rounded-md border border-border-default bg-background-muted">
        <CachedImage
          src={`https://purecatamphetamine.github.io/country-flag-icons/3x2/${props.country.code}.svg`}
          alt={props.label}
          className="h-full w-full object-cover"
        />
      </div>
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <TruncateText className="text-start">{props.label}</TruncateText>
        <span className="shrink-0" dir="ltr">
          {props.country.dialCode}
        </span>
      </div>
      {props.isSelected && (
        <CheckIcon className="size-4 shrink-0 text-primary" weight="bold" />
      )}
    </button>
  );
}
