import {
  SpinnerIcon,
  TrashIcon,
  WarningCircleIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { DialogWrapper } from '@/components/common';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { DialogClose, DialogFooter } from '@/components/ui/dialog';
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
  if (deleteAccountDialog.showDeleteWarning) {
    return (
      <DialogWrapper
        open={dialogProps.isOpen}
        onOpenChange={deleteAccountDialog.handleClose}
        title={t('settings.deleteAccount.clinicWarning.title')}
        icon={WarningCircleIcon}
        isLoading={deleteAccountDialog.isDeleting}
        hideFooter
      >
        <div className="grid gap-5 px-6 py-6">
          <Alert variant="error">
            <WarningCircleIcon className="size-4" weight="fill" />
            <div className="space-y-1">
              <AlertTitle>
                {t('settings.deleteAccount.clinicWarning.alertTitle')}
              </AlertTitle>
              <AlertDescription className="text-text-secondary">
                {t('settings.deleteAccount.clinicWarning.alertDescription', {
                  count: deleteAccountDialog.ownedClinics.length
                })}
              </AlertDescription>
            </div>
          </Alert>
          <div className="rounded-lg border border-border bg-background-surface/50 p-4">
            <p className="text-sm font-medium text-text-primary mb-2">
              {t('settings.deleteAccount.clinicWarning.clinicsToDelete')}
            </p>
            <ul className="list-disc list-inside text-sm text-text-secondary">
              {deleteAccountDialog.ownedClinics.map((clinic) => (
                <li key={clinic.id}>{clinic.name}</li>
              ))}
            </ul>
          </div>
        </div>
        <DialogFooter className="px-6 py-5">
          <Button
            type="button"
            variant="outline"
            className="min-w-18 flex-1"
            onClick={deleteAccountDialog.handleCancelWarning}
            disabled={deleteAccountDialog.isDeleting}
          >
            {t('settings.deleteAccount.clinicWarning.backButton')}
          </Button>
          <Button
            type="button"
            variant="destructive"
            className="min-w-18 flex-1"
            onClick={deleteAccountDialog.handleDelete}
            disabled={deleteAccountDialog.isDeleting}
          >
            {t('settings.deleteAccount.clinicWarning.confirmButton')}
          </Button>
        </DialogFooter>
      </DialogWrapper>
    );
  }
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
        {deleteAccountDialog.isLoadingData ? (
          <div className="flex items-center justify-center py-8">
            <SpinnerIcon className="size-6 animate-spin text-text-secondary" />
          </div>
        ) : (
          <>
            <Alert variant="error">
              <WarningCircleIcon className="size-4" weight="fill" />
              <div className="space-y-1">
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
            <div className="grid gap-2">
              <Label
                htmlFor="delete-account-confirmation"
                className="text-sm font-medium text-text-secondary"
              >
                {t('settings.deleteAccount.confirmEmailPrompt')}
              </Label>
              <Input
                id="delete-account-confirmation"
                value={deleteAccountDialog.confirmationEmail}
                onChange={(e) =>
                  deleteAccountDialog.handleConfirmationEmailChange(
                    e.target.value
                  )
                }
                placeholder={deleteAccountDialog.userEmail}
                disabled={deleteAccountDialog.isDeleting}
              />
            </div>
            {deleteAccountDialog.isOwner && (
              <div className="grid gap-2">
                <Label
                  htmlFor="new-owner-select"
                  className="text-sm font-medium text-text-secondary"
                >
                  {t('settings.deleteAccount.selectNewOwner')}
                </Label>
                {deleteAccountDialog.eligibleOwners.length > 0 ? (
                  <Select
                    value={deleteAccountDialog.selectedOwnerId ?? ''}
                    onValueChange={(value) =>
                      deleteAccountDialog.handleOwnerSelect(value || null)
                    }
                  >
                    <SelectTrigger id="new-owner-select" className="w-full">
                      <SelectValue
                        placeholder={t(
                          'settings.deleteAccount.selectNewOwnerPlaceholder'
                        )}
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {deleteAccountDialog.eligibleOwners.map((owner) => (
                        <SelectItem key={owner.id} value={owner.userId}>
                          <div className="flex items-center gap-2">
                            <Avatar className="size-6">
                              <AvatarImage
                                src={owner.image ?? undefined}
                                alt={owner.name}
                              />
                              <AvatarFallback className="text-xs">
                                {owner.name
                                  .split(' ')
                                  .map((n) => n[0])
                                  .join('')
                                  .slice(0, 2)
                                  .toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div className="flex flex-col">
                              <span className="text-sm font-medium">
                                {owner.name}
                              </span>
                              <span className="text-xs text-text-tertiary">
                                {owner.email} • {owner.organizationName}
                              </span>
                            </div>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <p className="text-sm text-text-tertiary">
                    {t('settings.deleteAccount.noEligibleOwners')}
                  </p>
                )}
                <p className="text-xs text-text-tertiary">
                  {t('settings.deleteAccount.selectNewOwnerHint')}
                </p>
              </div>
            )}
          </>
        )}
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
