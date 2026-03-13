import {
  BuildingsIcon,
  CheckCircleIcon,
  EnvelopeSimpleIcon,
  TrashIcon,
  UserSwitchIcon,
  WarningCircleIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import {
  DialogCancelButton,
  DialogFooter
} from '@/components/dialogts/ui/dialog';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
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
import type { ProfileHook } from '@/hooks/pages/_app/settings/profile';

interface DeleteAccountDialogProps {
  profile: ProfileHook;
}

export function DeleteAccountDialog(props: DeleteAccountDialogProps) {
  const { t } = useTranslation();
  const deleteAccountDialog = props.profile.deleteAccountDialog;
  const showOwnershipSection = deleteAccountDialog.isOwner;
  const showClinicDeletionAlert =
    showOwnershipSection &&
    !deleteAccountDialog.selectedOwnerId &&
    deleteAccountDialog.ownedClinics.length > 0;
  const showSelectedOwnerCard = Boolean(deleteAccountDialog.selectedOwner);
  const confirmButtonLabel =
    showOwnershipSection && !deleteAccountDialog.selectedOwnerId
      ? t('settings.deleteAccount.clinicWarning.confirmButton')
      : t('settings.deleteAccount.confirmButton');
  const isConfirmationInvalid =
    deleteAccountDialog.confirmationEmail.length > 0 &&
    !deleteAccountDialog.isEmailConfirmationValid;

  return (
    <DialogWrapper
      open={deleteAccountDialog.isOpen}
      onOpenChange={deleteAccountDialog.handleClose}
      title={t('settings.deleteAccount.title')}
      icon={TrashIcon}
      isLoading={deleteAccountDialog.isDeleting}
      showCloseButton={!deleteAccountDialog.isDeleting}
      hideFooter
    >
      <div className="flex flex-col gap-5 px-6">
        <div className="rounded-2xl border border-destructive/15 bg-destructive/5 p-4">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-destructive/10">
              <WarningCircleIcon
                className="size-5 text-destructive"
                weight="duotone"
              />
            </div>
            <div className="flex min-w-0 flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="destructive">
                  {t('settings.deleteAccount.dangerZone')}
                </Badge>
                <p className="text-sm font-semibold text-text-primary">
                  {t('settings.deleteAccount.warningTitle')}
                </p>
              </div>
              <p className="text-sm leading-6 text-text-secondary">
                {t('settings.deleteAccount.warningDescription')}
              </p>
              {showOwnershipSection && (
                <p className="text-sm leading-6 text-text-secondary">
                  {t('settings.deleteAccount.ownerWarningDescription')}
                </p>
              )}
            </div>
          </div>
        </div>
        {showOwnershipSection && (
          <div className="flex flex-col gap-4 rounded-2xl border border-border-default bg-background-surface/60 p-4">
            <div className="flex items-start gap-3">
              <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-warning/10">
                <BuildingsIcon
                  className="size-5 text-warning"
                  weight="duotone"
                />
              </div>
              <div className="flex min-w-0 flex-col gap-1">
                <p className="text-sm font-semibold text-text-primary">
                  {t('settings.deleteAccount.clinicWarning.title')}
                </p>
                <p className="text-sm leading-6 text-text-secondary">
                  {t('settings.deleteAccount.selectNewOwnerHint')}
                </p>
              </div>
            </div>
            {deleteAccountDialog.eligibleOwners.length > 0 ? (
              <div className="flex flex-col gap-2.5">
                <Label
                  htmlFor="new-owner-select"
                  className="text-sm font-medium"
                >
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
                    {deleteAccountDialog.eligibleOwners.map((owner) => (
                      <SelectItem key={owner.id} value={owner.userId}>
                        {owner.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p id="new-owner-hint" className="text-xs text-text-tertiary">
                  {t('settings.deleteAccount.selectNewOwnerHint')}
                </p>
              </div>
            ) : (
              <Alert variant="warning" className="rounded-xl">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-warning/10">
                  <BuildingsIcon
                    className="size-4.5 text-warning"
                    weight="duotone"
                  />
                </div>
                <div className="grid gap-1.5">
                  <AlertTitle className="text-sm text-text-primary">
                    {t('settings.deleteAccount.noEligibleOwners')}
                  </AlertTitle>
                  <AlertDescription className="text-text-secondary opacity-100">
                    {t(
                      'settings.deleteAccount.clinicWarning.alertDescription',
                      {
                        count: deleteAccountDialog.ownedClinics.length
                      }
                    )}
                  </AlertDescription>
                </div>
              </Alert>
            )}
            {showSelectedOwnerCard && deleteAccountDialog.selectedOwner && (
              <div className="flex items-center gap-3 rounded-xl border border-success/30 bg-success/10 px-3.5 py-3">
                <Avatar className="size-10 shrink-0">
                  <AvatarImage
                    src={deleteAccountDialog.selectedOwner.image ?? undefined}
                  />
                  <AvatarFallback className="bg-primary/10 text-primary text-sm font-medium">
                    {deleteAccountDialog.selectedOwner.name
                      ?.charAt(0)
                      ?.toUpperCase() ?? '?'}
                  </AvatarFallback>
                </Avatar>
                <div className="flex min-w-0 flex-1 flex-col">
                  <TruncateText className="text-sm font-medium text-text-primary">
                    {deleteAccountDialog.selectedOwner.name}
                  </TruncateText>
                  <TruncateText className="text-xs text-text-tertiary">
                    {deleteAccountDialog.selectedOwner.email}
                  </TruncateText>
                </div>
                <UserSwitchIcon
                  className="size-5 shrink-0 text-success"
                  weight="duotone"
                />
              </div>
            )}
            {showClinicDeletionAlert && (
              <Alert variant="warning" className="rounded-xl">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-warning/10">
                  <TrashIcon
                    className="size-4.5 text-warning"
                    weight="duotone"
                  />
                </div>
                <div className="grid gap-3">
                  <div className="grid gap-1.5">
                    <AlertTitle className="text-sm text-text-primary">
                      {t('settings.deleteAccount.clinicWarning.alertTitle')}
                    </AlertTitle>
                    <AlertDescription className="text-text-secondary opacity-100">
                      {t(
                        'settings.deleteAccount.clinicWarning.alertDescription',
                        {
                          count: deleteAccountDialog.ownedClinics.length
                        }
                      )}
                    </AlertDescription>
                  </div>
                  <div className="grid gap-2">
                    <p className="text-xs font-medium tracking-wide text-text-tertiary uppercase">
                      {t(
                        'settings.deleteAccount.clinicWarning.clinicsToDelete'
                      )}
                    </p>
                    <div className="grid gap-2">
                      {deleteAccountDialog.ownedClinics.map((clinic) => (
                        <div
                          key={clinic.id}
                          className="flex items-center gap-2 rounded-lg border border-border-default bg-background-base px-3 py-2"
                        >
                          <BuildingsIcon
                            className="size-4 shrink-0 text-text-tertiary"
                            weight="duotone"
                          />
                          <TruncateText className="text-sm text-text-primary">
                            {clinic.name}
                          </TruncateText>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </Alert>
            )}
          </div>
        )}
        <div className="flex flex-col gap-3 rounded-2xl border border-border-default bg-background-surface/60 p-4">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-full border border-border-subtle bg-background-base">
              <EnvelopeSimpleIcon
                className="size-5 text-text-secondary"
                weight="duotone"
              />
            </div>
            <div className="flex min-w-0 flex-col gap-1">
              <Label
                htmlFor="delete-account-confirmation"
                className="text-sm font-semibold text-text-primary"
              >
                {t('settings.deleteAccount.confirmEmailPrompt')}
              </Label>
              <p
                id="delete-account-confirmation-hint"
                className="text-sm leading-6 text-text-secondary"
              >
                {t('settings.deleteAccount.confirmEmailHint', {
                  email: deleteAccountDialog.userEmail
                })}
              </p>
            </div>
          </div>
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-border-subtle bg-background-base px-3 py-1.5">
            <span className="size-2 rounded-full bg-primary/70" />
            <span className="font-mono text-xs text-text-primary sm:text-sm">
              {deleteAccountDialog.userEmail}
            </span>
          </div>
          <Input
            id="delete-account-confirmation"
            aria-describedby="delete-account-confirmation-hint"
            aria-invalid={isConfirmationInvalid}
            value={deleteAccountDialog.confirmationEmail}
            onChange={(e) =>
              deleteAccountDialog.handleConfirmationEmailChange(e.target.value)
            }
            placeholder={deleteAccountDialog.userEmail}
            disabled={deleteAccountDialog.isDeleting}
            prefixIcon={
              <EnvelopeSimpleIcon className="size-4.5" weight="regular" />
            }
            suffixIcon={
              deleteAccountDialog.isEmailConfirmationValid ? (
                <CheckCircleIcon
                  className="size-4.5 text-success"
                  weight="fill"
                />
              ) : undefined
            }
          />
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
          prefixIcon={TrashIcon}
        >
          {confirmButtonLabel}
        </Button>
      </DialogFooter>
    </DialogWrapper>
  );
}
