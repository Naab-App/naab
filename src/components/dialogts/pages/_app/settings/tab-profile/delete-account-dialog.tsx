import { CheckCircleIcon, TrashIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import {
  DialogCancelButton,
  DialogFooter
} from '@/components/dialogts/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import { useDeleteAccountDialog } from '@/hooks/pages/_app/settings/delete-account-dialog';

interface DeleteAccountDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export function DeleteAccountDialog(props: DeleteAccountDialogProps) {
  const { t } = useTranslation();
  const deleteAccountDialog = useDeleteAccountDialog({
    isOpen: props.isOpen,
    onClose: props.onClose
  });
  const showTransferOwnershipSection =
    deleteAccountDialog.isOwner &&
    deleteAccountDialog.eligibleOwners.length > 0;

  return (
    <DialogWrapper
      open={props.isOpen}
      onOpenChange={deleteAccountDialog.handleClose}
      title={t('settings.deleteAccount.title')}
      icon={TrashIcon}
      isLoading={deleteAccountDialog.isDeleting}
      hideFooter
    >
      <>
        <div className="flex flex-col gap-5 px-6">
          {showTransferOwnershipSection && (
            <div className="flex flex-col gap-2.5 rounded-lg border border-border-default bg-background-surface p-4">
              <Label htmlFor="new-owner-select" className="text-sm font-medium">
                {t('settings.deleteAccount.selectNewOwner')}
              </Label>
              <Select
                value={deleteAccountDialog.selectedOwnerId ?? ''}
                onValueChange={(value) =>
                  deleteAccountDialog.handleOwnerSelect(value || null)
                }
              >
                <SelectTrigger
                  id="new-owner-select"
                  className="w-full"
                  aria-describedby="new-owner-hint"
                >
                  <SelectValue
                    placeholder={t(
                      'settings.deleteAccount.selectNewOwnerPlaceholder'
                    )}
                  />
                </SelectTrigger>
                <SelectContent>
                  {deleteAccountDialog.eligibleOwners.map(
                    (owner: { id: string; userId: string; name: string }) => (
                      <SelectItem key={owner.id} value={owner.userId}>
                        {owner.name}
                      </SelectItem>
                    )
                  )}
                </SelectContent>
              </Select>
              <p id="new-owner-hint" className="text-xs text-text-tertiary">
                {t('settings.deleteAccount.selectNewOwnerHint')}
              </p>
            </div>
          )}
          <div className="flex flex-col gap-2.5">
            <Label
              htmlFor="delete-account-confirmation"
              className="text-sm font-medium"
            >
              {t('settings.deleteAccount.confirmEmailPrompt')}
            </Label>
            <Input
              id="delete-account-confirmation"
              aria-describedby="delete-account-confirmation-hint"
              value={deleteAccountDialog.confirmationEmail}
              onChange={(e) =>
                deleteAccountDialog.handleConfirmationEmailChange(
                  e.target.value
                )
              }
              placeholder={deleteAccountDialog.userEmail}
              disabled={deleteAccountDialog.isDeleting}
              suffixIcon={
                deleteAccountDialog.isEmailConfirmationValid ? (
                  <CheckCircleIcon
                    className="size-4.5 text-success"
                    weight="fill"
                  />
                ) : undefined
              }
            />
            <p
              id="delete-account-confirmation-hint"
              className="text-xs text-text-tertiary"
            >
              {t('settings.deleteAccount.confirmEmailHint', {
                email: deleteAccountDialog.userEmail
              })}
            </p>
          </div>
        </div>
        <DialogFooter className="px-6 py-5 justify-center sm:justify-center">
          <DialogCancelButton
            layout="dialogAction"
            disabled={deleteAccountDialog.isDeleting}
          >
            {t('settings.deleteAccount.cancelButton')}
          </DialogCancelButton>
          <Button
            type="button"
            variant="destructive"
            layout="dialogAction"
            onClick={deleteAccountDialog.handleDelete}
            disabled={!deleteAccountDialog.canDelete}
            loading={deleteAccountDialog.isDeleting}
            loadingProps={{ color: 'white' }}
          >
            {t('settings.deleteAccount.confirmButton')}
          </Button>
        </DialogFooter>
      </>
    </DialogWrapper>
  );
}
