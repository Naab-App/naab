import { CalendarPlusIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { Input } from '@/components/ui/input';
import type { AdminUser } from '@/hooks/pages/_admin/users';
import { useExtendTrialDialog } from '@/hooks/pages/_admin/users/extend-trial-dialog';

interface ExtendTrialDialogProps {
  isOpen: boolean;
  user: AdminUser;
  onClose: () => void;
}

export function ExtendTrialDialog(props: ExtendTrialDialogProps) {
  const { t } = useTranslation();
  const extendTrialDialog = useExtendTrialDialog(props);

  return (
    <DialogWrapper
      open={props.isOpen}
      onOpenChange={extendTrialDialog.handleOpenChange}
      title={t('adminUsers.extendTrialDialog.title')}
      icon={CalendarPlusIcon}
      maxWidth="md:max-w-[420px]"
      cancelLabel={t('common.cancel')}
      confirmLabel={t('adminUsers.extendTrialDialog.confirm')}
      onConfirm={extendTrialDialog.handleConfirm}
      confirmDisabled={!extendTrialDialog.canSubmit}
      isLoading={extendTrialDialog.isProcessing}
    >
      <div className="px-6">
        <Input
          type="number"
          inputMode="numeric"
          min={1}
          max={365}
          step={1}
          required
          autoComplete="off"
          autoFocus
          value={extendTrialDialog.days}
          placeholder={t('adminUsers.extendTrialDialog.daysPlaceholder')}
          onChange={extendTrialDialog.handleDaysChange}
        />
      </div>
    </DialogWrapper>
  );
}
