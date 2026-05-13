import { memo } from 'react';
import { MagnifyingGlassIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { resolveAutoFocus } from '@/utils/common/can-auto-focus';

interface HeaderSectionProps {
  onQueryChange: (value: string) => void;
  query: string;
}

export const HeaderSection = memo(function HeaderSection(
  props: HeaderSectionProps
) {
  const translation = useTranslation();
  const searchPlaceholder = translation.t('commandPalette.searchPlaceholder');

  return (
    <div className="flex flex-col">
      <div className="flex items-center gap-3 border-b border-border-default px-5">
        <MagnifyingGlassIcon
          className="size-5 shrink-0 text-text-tertiary"
          weight="regular"
        />
        <input
          className="h-14 w-full bg-transparent text-lg outline-none placeholder:text-text-tertiary"
          aria-label={searchPlaceholder}
          placeholder={searchPlaceholder}
          value={props.query}
          onChange={(event) => props.onQueryChange(event.currentTarget.value)}
          autoFocus={resolveAutoFocus(true)}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
        />
      </div>
    </div>
  );
});
