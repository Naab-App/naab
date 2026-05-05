import { useId, useState, type ChangeEvent } from 'react';
import { FloppyDiskIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const FILTER_NAME_MAX_LENGTH = 20;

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
  const nameInputId = useId();
  const trimmedName = name.trim();
  const exceedsMaxLength =
    trimmedName.length > FILTER_NAME_MAX_LENGTH;
  const canSave =
    trimmedName.length > 0 && !exceedsMaxLength;

  const handleOpenChange = (open: boolean) => {
    if (open) {
      setName(props.initialName ?? '');
    }
    props.onOpenChange(open);
  };

  const handleNameChange = (event: ChangeEvent<HTMLInputElement>) => {
    let next = event.target.value;
    if (next.length > FILTER_NAME_MAX_LENGTH) {
      if (next.length < name.length) {
        setName(next);
        return;
      }
      next = next.slice(0, FILTER_NAME_MAX_LENGTH);
    }
    setName(next);
  };

  const handleConfirm = () => {
    const trimmed = name.trim();
    if (trimmed.length > 0 && trimmed.length <= FILTER_NAME_MAX_LENGTH) {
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
      confirmDisabled={!canSave}
      onEnterSubmit={handleConfirm}
      isEnterDisabled={() => !canSave}
    >
      <div className="grid gap-5 px-6">
        <div className="grid gap-2">
          <Label htmlFor={nameInputId}>
            {t('common.advancedFilter.saveDialog.nameLabel')}
          </Label>
          <Input
            id={nameInputId}
            autoFocus
            value={name}
            onChange={handleNameChange}
            placeholder={t('common.advancedFilter.saveDialog.namePlaceholder')}
            disabled={props.isLoading}
            data-invalid={exceedsMaxLength || undefined}
          />
          {exceedsMaxLength ? (
            <p className="text-sm text-error">
              {t('common.advancedFilter.saveDialog.nameMaxLength', {
                max: FILTER_NAME_MAX_LENGTH
              })}
            </p>
          ) : null}
        </div>
      </div>
    </DialogWrapper>
  );
}
