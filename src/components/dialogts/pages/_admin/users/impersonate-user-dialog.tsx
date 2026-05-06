import { UserSwitchIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { LoadingSpinner } from '@/components/common/loading-spinner';
import { TruncateText } from '@/components/common/truncate-text';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '@/components/ui/select';
import type { AdminUser } from '@/hooks/pages/_admin/users';
import { useImpersonateUserDialog } from '@/hooks/pages/_admin/users/impersonate-user-dialog';

interface ImpersonateUserDialogProps {
  isOpen: boolean;
  user: AdminUser;
  isProcessing: boolean;
  onClose: () => void;
  onConfirm: (clinicId: string) => Promise<void>;
}

export function ImpersonateUserDialog(props: ImpersonateUserDialogProps) {
  const { t } = useTranslation();
  const impersonateUserDialog = useImpersonateUserDialog(props);

  return (
    <DialogWrapper
      open={props.isOpen}
      onOpenChange={impersonateUserDialog.handleOpenChange}
      title={t('adminUsers.impersonateDialog.title')}
      icon={UserSwitchIcon}
      maxWidth="md:max-w-[440px]"
      cancelLabel={t('common.cancel')}
      confirmLabel={t('adminUsers.impersonateDialog.confirm')}
      onConfirm={impersonateUserDialog.handleConfirm}
      confirmDisabled={!impersonateUserDialog.canSubmit}
      isLoading={props.isProcessing}
    >
      <div className="flex flex-col gap-3 px-6">
        <p className="text-sm text-text-secondary">
          {t('adminUsers.impersonateDialog.description', {
            name: props.user.name
          })}
        </p>
        {impersonateUserDialog.isLoading ? (
          <div className="flex items-center justify-center py-6">
            <LoadingSpinner color="primary" size="xs" removePadding />
          </div>
        ) : (
          <Select
            value={impersonateUserDialog.selectedClinicId}
            onValueChange={impersonateUserDialog.handleClinicChange}
            disabled={props.isProcessing}
          >
            <SelectTrigger>
              <SelectValue
                placeholder={t(
                  'adminUsers.impersonateDialog.clinicPlaceholder'
                )}
              />
            </SelectTrigger>
            <SelectContent>
              {impersonateUserDialog.clinics.map((clinic) => (
                <SelectItem key={clinic.id} value={clinic.id}>
                  <TruncateText>{clinic.name}</TruncateText>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        {!impersonateUserDialog.isLoading &&
          impersonateUserDialog.clinics.length === 0 && (
            <p className="text-sm text-text-tertiary">
              {t('adminUsers.impersonateDialog.noClinics')}
            </p>
          )}
      </div>
    </DialogWrapper>
  );
}
