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
  style: React.CSSProperties;
}

export function PhoneInputCountryItem(props: PhoneInputCountryItemProps) {
  return (
    <button
      type="button"
      onClick={() => props.onSelect(props.country)}
      style={props.style}
      className={cn(
        'absolute start-0 top-0 flex w-full cursor-pointer items-center gap-3 px-3 py-2.5 text-text-secondary transition-colors duration-200',
        props.isSelected && 'bg-primary/10',
        props.isHighlighted &&
          !props.isSelected &&
          'bg-secondary text-secondary-foreground',
        !props.isSelected &&
          !props.isHighlighted &&
          'hover:bg-secondary hover:text-secondary-foreground'
      )}
    >
      <div className="flex h-5 w-7 shrink-0 items-center justify-center border border-border-default bg-background-muted rounded-md overflow-hidden">
        <CachedImage
          src={`https://purecatamphetamine.github.io/country-flag-icons/3x2/${props.country.code}.svg`}
          alt={props.label}
          className="h-full w-full object-cover"
          loading="lazy"
        />
      </div>
      <div className="flex flex-1 items-center gap-2 overflow-hidden">
        <TruncateText className="text-start text-sm text-inherit">
          {props.label}
        </TruncateText>
        <span className="shrink-0 text-sm text-inherit" dir="ltr">
          {props.country.dialCode}
        </span>
      </div>
      {props.isSelected && (
        <CheckIcon className="size-4 shrink-0 text-primary" weight="bold" />
      )}
    </button>
  );
}
