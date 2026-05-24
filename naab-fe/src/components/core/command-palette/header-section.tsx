import { MagnifyingGlassIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { canAutoFocus } from '@/utils/common/can-auto-focus';

interface HeaderSectionProps {
  onQueryChange: (value: string) => void;
  query: string;
}

export function HeaderSection(props: HeaderSectionProps) {
  const { t } = useTranslation();

  return (
    <div className="flex items-center gap-3 border-b border-border-default px-5">
      <MagnifyingGlassIcon
        className="size-5 shrink-0 text-text-tertiary"
        weight="regular"
      />
      <input
        className="h-14 w-full bg-transparent text-lg outline-none placeholder:text-text-tertiary"
        placeholder={t('commandPalette.searchPlaceholder')}
        value={props.query}
        onChange={(event) => props.onQueryChange(event.currentTarget.value)}
        autoFocus={canAutoFocus()}
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
      />
    </div>
  );
}
