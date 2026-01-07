import { TrashIcon, WarningCircleIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { DialogWrapper } from '@/components/common';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { DialogClose, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useDeleteAccountDialog } from '@/hooks/pages/_app/settings/delete-account-dialog';

interface DeleteAccountDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

interface DeleteAccountDialogComponentProps {
  props: DeleteAccountDialogProps;
}

export function DeleteAccountDialog(props: DeleteAccountDialogComponentProps) {
  const dialogProps = props.props;
  const { t } = useTranslation();

  const deleteAccountDialog = useDeleteAccountDialog({
    isOpen: dialogProps.isOpen,
    onClose: dialogProps.onClose
  });

  return (
    <DialogWrapper
      open={dialogProps.isOpen}
      onOpenChange={deleteAccountDialog.handleClose}
      title={t('settings.deleteAccount.title')}
      icon={TrashIcon}
      isLoading={deleteAccountDialog.isDeleting}
      hideFooter
    >
      <div className="grid gap-5 px-6 py-6">
        <Alert variant="error">
          <WarningCircleIcon className="size-4" weight="fill" />
          <div className="space-y-1">
            <AlertTitle>{t('settings.deleteAccount.warningTitle')}</AlertTitle>
            <AlertDescription className="text-text-secondary">
              {t('settings.deleteAccount.warningDescription')}
            </AlertDescription>
          </div>
        </Alert>

        <div className="grid gap-2">
          <Label
            htmlFor="delete-account-confirmation"
            className="text-sm font-medium text-text-secondary"
          >
            {t('settings.deleteAccount.confirmationPrompt')}
          </Label>
          <Input
            id="delete-account-confirmation"
            value={deleteAccountDialog.confirmationText}
            onChange={(e) =>
              deleteAccountDialog.handleConfirmationTextChange(e.target.value)
            }
            placeholder={t('settings.deleteAccount.confirmationPlaceholder')}
            disabled={deleteAccountDialog.isDeleting}
            className="font-mono"
          />
        </div>
      </div>

      <DialogFooter className="px-6 py-5">
        <DialogClose asChild>
          <Button
            type="button"
            variant="outline"
            className="min-w-18 flex-1"
            disabled={deleteAccountDialog.isDeleting}
          >
            {t('settings.deleteAccount.cancelButton')}
          </Button>
        </DialogClose>
        <Button
          type="button"
          variant="destructive"
          className="min-w-18 flex-1"
          onClick={deleteAccountDialog.handleDelete}
          disabled={!deleteAccountDialog.canDelete}
        >
          {t('settings.deleteAccount.confirmButton')}
        </Button>
      </DialogFooter>
    </DialogWrapper>
  );
}
