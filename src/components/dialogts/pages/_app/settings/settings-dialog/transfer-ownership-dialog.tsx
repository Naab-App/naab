import { CrownIcon, UserSwitchIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Form } from '@/components/common/form-wrapper';
import { TruncateText } from '@/components/common/truncate-text';
import {
  DialogFooter,
  DialogWrapper,
  useDialogWrapperFormId
} from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import type { ClinicSettingsHook } from '@/hooks/pages/_app/settings/clinic-settings';

interface TransferOwnershipDialogProps {
  clinic: ClinicSettingsHook;
}

function TransferOwnershipDialogContent(props: TransferOwnershipDialogProps) {
  const { t } = useTranslation();
  const dialog = props.clinic.transferOwnershipDialog;
  const dialogWrapperFormId = useDialogWrapperFormId();

  const renderSelectOwnerStep = () => (
    <div className="grid gap-5 px-6">
      <p className="text-sm text-text-secondary">
        {t('settings.clinic.transferOwnership.selectOwnerDescription')}
      </p>
      {dialog.eligibleOwners.length === 0 ? (
        <div className="py-4 text-center text-text-tertiary text-sm">
          {t('settings.clinic.transferOwnership.noEligibleOwners')}
        </div>
      ) : (
        <Select
          value={dialog.selectedOwnerId ?? ''}
          onValueChange={dialog.setSelectedOwnerId}
        >
          <SelectTrigger className="w-full">
            <SelectValue
              placeholder={t(
                'settings.clinic.transferOwnership.selectPlaceholder'
              )}
            />
          </SelectTrigger>
          <SelectContent>
            {dialog.eligibleOwners.map((owner) => (
              <SelectItem key={owner.id} value={owner.userId}>
                <div className="flex items-center gap-x-2 min-w-0">
                  <Avatar className="size-6 shrink-0">
                    <AvatarImage src={owner.image ?? undefined} />
                    <AvatarFallback className="bg-primary/10 text-primary text-xs font-medium">
                      {owner.name?.charAt(0)?.toUpperCase() ?? '?'}
                    </AvatarFallback>
                  </Avatar>
                  <TruncateText className="min-w-0">{owner.name}</TruncateText>
                  <span className="text-xs text-text-tertiary capitalize shrink-0">
                    ({owner.role})
                  </span>
                </div>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </div>
  );

  const renderPasswordStep = () => (
    <Form
      key="password-form"
      form={dialog.passwordForm}
      id={dialogWrapperFormId}
      onSubmit={dialog.onPasswordSubmit}
      className="flex flex-col gap-y-6"
    >
      <div className="grid gap-5 px-6">
        <div className="flex items-center gap-x-3 p-3 rounded-lg bg-background-surface border border-border-default">
          <Avatar className="size-9">
            <AvatarImage src={dialog.selectedOwner?.image ?? undefined} />
            <AvatarFallback className="bg-primary/10 text-primary font-medium">
              {dialog.selectedOwner?.name?.charAt(0)?.toUpperCase() ?? '?'}
            </AvatarFallback>
          </Avatar>
          <div className="flex flex-col flex-1 min-w-0">
            <TruncateText className="text-sm font-medium text-text-primary">
              {dialog.selectedOwner?.name}
            </TruncateText>
            <TruncateText className="text-xs text-text-tertiary">
              {dialog.selectedOwner?.email}
            </TruncateText>
          </div>
          <CrownIcon className="size-5 text-amber-500" weight="duotone" />
        </div>
        <p className="text-sm text-text-secondary">
          {t('settings.clinic.transferOwnership.passwordDescription')}
        </p>
        <FormField
          control={dialog.passwordForm.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel required>
                {t('settings.clinic.transferOwnership.passwordLabel')}
              </FormLabel>
              <FormControl>
                <Input
                  {...field}
                  ref={(element) => {
                    dialog.passwordInputRef.current = element;
                    field.ref(element);
                  }}
                  type="password"
                  placeholder={t(
                    'settings.clinic.transferOwnership.passwordPlaceholder'
                  )}
                  autoComplete="current-password"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
    </Form>
  );

  const renderContent = () => {
    switch (dialog.step) {
      case 'select':
        return renderSelectOwnerStep();
      case 'password':
        return renderPasswordStep();
      default:
        return null;
    }
  };

  return renderContent();
}

function TransferOwnershipDialogFooter(props: TransferOwnershipDialogProps) {
  const { t } = useTranslation();
  const dialog = props.clinic.transferOwnershipDialog;
  const isLoading = dialog.isSendingCode;
  const dialogWrapperFormId = useDialogWrapperFormId();

  if (dialog.step === 'password') {
    return (
      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          size="lgTall"
          layout="dialogActionDesktop"
          onClick={() => dialog.setStep('select')}
          disabled={isLoading}
        >
          {t('settings.clinic.transferOwnership.backButton')}
        </Button>
        <Button
          type="submit"
          variant="primary"
          size="lgTall"
          layout="grow"
          form={dialogWrapperFormId}
          disabled={isLoading}
          loading={isLoading}
        >
          {t('settings.clinic.transferOwnership.verifyButton')}
        </Button>
      </DialogFooter>
    );
  }

  return (
    <DialogFooter>
      <Button
        type="button"
        variant="outline"
        size="lgTall"
        layout="dialogActionDesktop"
        onClick={dialog.handleClose}
      >
        {t('settings.clinic.transferOwnership.cancelButton')}
      </Button>
      <Button
        type="button"
        variant="primary"
        size="lgTall"
        layout="grow"
        disabled={!dialog.selectedOwnerId || dialog.eligibleOwners.length === 0}
        onClick={() => dialog.setStep('password')}
      >
        {t('settings.clinic.transferOwnership.continueButton')}
      </Button>
    </DialogFooter>
  );
}

export function TransferOwnershipDialog(props: TransferOwnershipDialogProps) {
  const { t } = useTranslation();
  const dialog = props.clinic.transferOwnershipDialog;

  return (
    <DialogWrapper
      open={dialog.isOpen}
      onOpenChange={dialog.handleClose}
      title={t('settings.clinic.transferOwnership.title')}
      icon={UserSwitchIcon}
      maxWidth="md:max-w-md"
      footer={<TransferOwnershipDialogFooter clinic={props.clinic} />}
    >
      <TransferOwnershipDialogContent clinic={props.clinic} />
    </DialogWrapper>
  );
}
