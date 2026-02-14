import { SpinnerIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

export function ModalLoadingState() {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3">
      <SpinnerIcon className="size-8 animate-spin text-text-secondary" />
      <p className="text-sm text-text-tertiary">
        {t('commandPalette.loading')}
      </p>
    </div>
  );
}
