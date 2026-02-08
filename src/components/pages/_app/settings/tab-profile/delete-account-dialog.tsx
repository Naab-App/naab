import { CheckCircleIcon, TrashIcon, WarningCircleIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { DialogWrapper } from '@/components/common';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { DialogCancelButton, DialogFooter } from '@/components/ui/dialog';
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

  return (
    <DialogWrapper
      open={props.isOpen}
      onOpenChange={deleteAccountDialog.handleClose}
      title={t('settings.deleteAccount.title')}
      icon={TrashIcon}
      isLoading={deleteAccountDialog.isDeleting}
      hideFooter
    >
      {deleteAccountDialog.isLoadingData ? (
        <div className="flex items-center justify-center py-8">
          <LoadingSpinner color="default" size="sm" removePadding />
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-5 px-6">
            <Alert variant="error">
              <WarningCircleIcon className="size-4 shrink-0 mt-0.5" weight="fill" />
              <div className="flex flex-col gap-1">
                <AlertTitle>
                  {t('settings.deleteAccount.warningTitle')}
                </AlertTitle>
                <AlertDescription className="text-text-secondary">
                  {deleteAccountDialog.isOwner
                    ? t('settings.deleteAccount.ownerWarningDescription')
                    : t('settings.deleteAccount.warningDescription')}
                </AlertDescription>
              </div>
            </Alert>
            {deleteAccountDialog.isOwner && (
              <div className="flex flex-col gap-2.5 rounded-lg border border-border-default bg-background-surface p-4">
                <Label
                  htmlFor="new-owner-select"
                  className="text-sm font-medium"
                >
                  {t('settings.deleteAccount.selectNewOwner')}
                </Label>
                {deleteAccountDialog.eligibleOwners.length > 0 ? (
                  <>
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
                          (owner: {
                            id: string;
                            userId: string;
                            name: string;
                          }) => (
                            <SelectItem key={owner.id} value={owner.userId}>
                              {owner.name}
                            </SelectItem>
                          )
                        )}
                      </SelectContent>
                    </Select>
                    <p
                      id="new-owner-hint"
                      className="text-xs text-text-tertiary"
                    >
                      {t('settings.deleteAccount.selectNewOwnerHint')}
                    </p>
                  </>
                ) : (
                  <p className="text-sm text-text-tertiary">
                    {t('settings.deleteAccount.noEligibleOwners')}
                  </p>
                )}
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
              className="min-w-18 flex-1"
              disabled={deleteAccountDialog.isDeleting}
            >
              {t('settings.deleteAccount.cancelButton')}
            </DialogCancelButton>
            <Button
              type="button"
              variant="destructive"
              className="min-w-18 flex-1"
              onClick={deleteAccountDialog.handleDelete}
              disabled={!deleteAccountDialog.canDelete}
              loading={deleteAccountDialog.isDeleting}
              loadingProps={{ color: 'white' }}
            >
              {t('settings.deleteAccount.confirmButton')}
            </Button>
          </DialogFooter>
        </>
      )}
    </DialogWrapper>
  );
}
