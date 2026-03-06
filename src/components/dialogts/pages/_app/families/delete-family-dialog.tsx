import { TrashIcon, UsersFourIcon, UsersIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import {
  DialogCancelButton,
  DialogFooter
} from '@/components/dialogts/ui/dialog';
import { Button } from '@/components/ui/button';
import type { FamiliesHook } from '@/hooks/pages/_app/families';

interface DeleteFamilyDialogProps {
  deleteDialog: FamiliesHook['deleteDialog'];
}

export function DeleteFamilyDialog(props: DeleteFamilyDialogProps) {
  const { t } = useTranslation();
  const dialog = props.deleteDialog;

  return (
    <DialogWrapper
      open={dialog.isOpen}
      onOpenChange={dialog.close}
      title={t('families.dialog.deleteTitle')}
      icon={TrashIcon}
      hideFooter
    >
      <div className="flex flex-col gap-4 px-6">
        {dialog.family && (
          <div className="flex items-center gap-3 rounded-xl border border-border bg-background-surface/50 px-3.5 py-3">
            <div className="flex size-9 items-center justify-center rounded-full bg-destructive/10 shrink-0">
              <UsersFourIcon
                className="size-5 text-destructive"
                weight="duotone"
              />
            </div>
            <div className="flex flex-col min-w-0">
              <TruncateText className="text-sm font-medium text-text-primary">
                {dialog.family.name}
              </TruncateText>
              <span className="text-xs text-text-tertiary flex items-center gap-1">
                <UsersIcon className="size-3" weight="regular" />
                {t('families.dialog.memberCountLabel', {
                  count: dialog.family.memberCount
                })}
              </span>
            </div>
          </div>
        )}
        <p className="text-sm text-text-secondary">
          {t('families.dialog.deleteConfirm')}
        </p>
      </div>
      <DialogFooter className="px-6 py-5 justify-center sm:justify-center">
        <DialogCancelButton layout="dialogAction">
          {t('common.cancel')}
        </DialogCancelButton>
        <Button
          variant="destructive"
          layout="dialogAction"
          onClick={dialog.confirm}
        >
          {t('common.delete')}
        </Button>
      </DialogFooter>
    </DialogWrapper>
  );
}
