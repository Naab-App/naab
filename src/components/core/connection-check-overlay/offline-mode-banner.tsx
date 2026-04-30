import { WifiSlashIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

export function OfflineModeBanner() {
  const { t } = useTranslation();

  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-50 flex justify-center px-3">
      <div className="pointer-events-auto flex max-w-[calc(100vw-1.5rem)] items-center gap-2 rounded-full border border-border-subtle bg-background-elevated/95 px-3 py-2 text-sm font-medium text-text-secondary shadow-lg backdrop-blur">
        <WifiSlashIcon
          className="size-4 shrink-0 text-primary"
          weight="duotone"
        />
        <span className="truncate">{t('common.offline.title')}</span>
      </div>
    </div>
  );
}
