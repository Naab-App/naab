import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/utils/common/cn';

export interface AttachmentEmptyStatePropsHook {
  onUploadClick: () => void;
  canUpload: boolean;
  isStorageFull: boolean;
  storageMessage?: string;
}

export function useAttachmentEmptyState(props: AttachmentEmptyStatePropsHook) {
  const { t } = useTranslation();
  const isDisabled = !props.canUpload || props.isStorageFull;
  const disabledReason = !props.canUpload
    ? t('errors.permissionDenied')
    : (props.storageMessage ?? null);

  const shellClassName = cn(
    'flex flex-1 flex-col items-center justify-center py-12 px-4',
    isDisabled ? 'cursor-not-allowed opacity-60' : 'h-auto w-full rounded-lg'
  );

  const handleActivate = useCallback(() => {
    props.onUploadClick();
  }, [props.onUploadClick]);

  return {
    isDisabled,
    disabledReason,
    shellClassName,
    handleActivate,
    emptyTitle: t('patientDetail.attachments.emptyTitle'),
    dragDropHint: t('patientDetail.attachments.dragDropHint')
  };
}
