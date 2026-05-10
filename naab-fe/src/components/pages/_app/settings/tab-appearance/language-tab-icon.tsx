import type { LanguageOption } from '@/@types/pages/_app/settings';
import { CachedImage } from '@/components/common/cached-image';

interface LanguageTabIconProps {
  option: LanguageOption;
}

export function LanguageTabIcon(props: LanguageTabIconProps) {
  if (props.option.icon) {
    const IconComponent = props.option.icon;

    return <IconComponent className="size-4" weight="duotone" />;
  }

  return (
    <div className="flex h-4 w-5 shrink-0 items-center justify-center overflow-hidden rounded-sm">
      <CachedImage
        src={`https://purecatamphetamine.github.io/country-flag-icons/3x2/${props.option.countryCode}.svg`}
        alt={props.option.nativeLabel}
        loading="lazy"
        className="size-full object-cover"
      />
    </div>
  );
}
