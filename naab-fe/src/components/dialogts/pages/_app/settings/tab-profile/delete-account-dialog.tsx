import { EnvelopeSimpleIcon, TrashIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import {
  DialogCancelButton,
  DialogFooter
} from '@/components/dialogts/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { ProfileHook } from '@/hooks/pages/_app/settings/profile';

interface DeleteAccountDialogProps {
  profile: ProfileHook;
}

export function DeleteAccountDialog(props: DeleteAccountDialogProps) {
  const { t } = useTranslation();
  const deleteAccountDialog = props.profile.deleteAccountDialog;

  return (
    <DialogWrapper
      open={deleteAccountDialog.isOpen}
      onOpenChange={deleteAccountDialog.handleClose}
      title={t('settings.deleteAccount.title')}
      icon={TrashIcon}
      isLoading={deleteAccountDialog.isDeleting}
      showCloseButton={!deleteAccountDialog.isDeleting}
      onConfirm={deleteAccountDialog.handleDelete}
      confirmDisabled={!deleteAccountDialog.canDelete}
      footer={
        <DialogFooter>
          <DialogCancelButton
            layout="dialogAction"
            disabled={deleteAccountDialog.isDeleting}
          >
            {t('settings.deleteAccount.cancelButton')}
          </DialogCancelButton>
          <Button
            type="button"
            variant="destructive"
            size="lgTall"
            layout="dialogAction"
            onClick={deleteAccountDialog.handleDelete}
            disabled={!deleteAccountDialog.canDelete}
            loading={deleteAccountDialog.isDeleting}
            loadingProps={{ color: 'white' }}
          >
            {t('settings.deleteAccount.confirmButton')}
          </Button>
        </DialogFooter>
      }
    >
      <div className="flex flex-col gap-3 px-6">
        <Label
          htmlFor="delete-account-confirmation"
          className="text-sm text-text-secondary"
        >
          {t('settings.deleteAccount.confirmEmailPrompt')}
        </Label>
        <Input
          id="delete-account-confirmation"
          value={deleteAccountDialog.confirmationEmail}
          onChange={(e) =>
            deleteAccountDialog.handleConfirmationEmailChange(e.target.value)
          }
          placeholder={deleteAccountDialog.userEmail}
          disabled={deleteAccountDialog.isDeleting}
          prefixIcon={
            <EnvelopeSimpleIcon className="size-4.5" weight="regular" />
          }
        />
      </div>
    </DialogWrapper>
  );
}
