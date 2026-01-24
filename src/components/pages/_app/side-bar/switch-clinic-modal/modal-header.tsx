import { BuildingIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { DialogHeader, DialogTitle } from '@/components/ui/dialog';

export function ModalHeader() {
  const { t } = useTranslation();

  return (
    <DialogHeader className="flex flex-row items-center gap-2 px-6 pt-4 pb-3 bg-background-surface border-b border-border-subtle">
      <div className="rounded-xl bg-background-base p-2 border">
        <BuildingIcon size={24} weight="duotone" />
      </div>
      <DialogTitle>{t('switchClinic.modal.title')}</DialogTitle>
    </DialogHeader>
  );
}
