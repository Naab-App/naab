import { useState } from 'react';
import { FloppyDiskIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { Input } from '@/components/ui/input';

interface SaveFilterDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialName?: string;
  isLoading?: boolean;
  onSave: (name: string) => void;
}

export function SaveFilterDialog(props: SaveFilterDialogProps) {
  const { t } = useTranslation();
  const [name, setName] = useState(props.initialName ?? '');

  const handleOpenChange = (open: boolean) => {
    if (open) {
      setName(props.initialName ?? '');
    }
    props.onOpenChange(open);
  };

  const handleConfirm = () => {
    const trimmed = name.trim();
    if (trimmed.length > 0) {
      props.onSave(trimmed);
    }
  };

  return (
    <DialogWrapper
      open={props.open}
      onOpenChange={handleOpenChange}
      title={
        props.initialName
          ? t('common.advancedFilter.saveDialog.editTitle')
          : t('common.advancedFilter.saveDialog.title')
      }
      icon={FloppyDiskIcon}
      isLoading={props.isLoading}
      cancelLabel={t('common.cancel')}
      confirmLabel={t('common.save')}
      onConfirm={handleConfirm}
      confirmDisabled={name.trim().length === 0}
      onEnterSubmit={handleConfirm}
      isEnterDisabled={() => name.trim().length === 0}
    >
      <div className="flex flex-col gap-4 px-6">
        <label className="text-sm font-medium text-text-primary">
          {t('common.advancedFilter.saveDialog.nameLabel')}
        </label>
        <Input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t('common.advancedFilter.saveDialog.namePlaceholder')}
          disabled={props.isLoading}
        />
      </div>
    </DialogWrapper>
  );
}
