import { BuildingIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { DialogHeader, DialogTitle } from '@/components/dialogts/ui/dialog';

export function ModalHeader() {
  const { t } = useTranslation();

  return (
    <DialogHeader className="flex flex-row items-center gap-2 px-6 pt-0 pb-3 bg-background-base border-b border-border-subtle md:pt-4 md:bg-background-surface">
      <div className="rounded-xl bg-background-base p-2 border">
        <BuildingIcon size={24} weight="duotone" />
      </div>
      <DialogTitle>{t('switchClinic.modal.title')}</DialogTitle>
    </DialogHeader>
  );
}
