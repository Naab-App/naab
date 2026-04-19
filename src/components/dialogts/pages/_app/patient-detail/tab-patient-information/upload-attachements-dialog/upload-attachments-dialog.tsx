import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react';
import { FilesIcon, WarningCircleIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { PendingUploadRow } from '@/components/dialogts/pages/_app/patient-detail/tab-patient-information/upload-attachements-dialog/pending-upload-row';
import { UploadIllustration } from '@/components/dialogts/pages/_app/patient-detail/tab-patient-information/upload-attachements-dialog/upload-illustration';
import { useBreakpoint } from '@/hooks/common/breakpoint';
import { useTouchScreen } from '@/hooks/common/touch-screen';
import type { UploadAttachmentsDialogUiHook } from '@/hooks/pages/_app/patient-detail/upload-attachments-dialog-ui';
import { useUserPreferencesStore } from '@/stores/user-preferences';
import { cn } from '@/utils/common/cn';

const FILE_SIZES = [
  'B',
  'KB',
  'MB',
  'GB',
  'TB',
  'PB',
  'EB',
  'ZB',
  'YB'
] as const;

function formatBytes(
  bytes: number,
  t: (key: string) => string,
  decimals = 2
): string {
  if (!+bytes) return `0 ${t('common.fileSize.B')}`;
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  const unit = FILE_SIZES[i] || FILE_SIZES[FILE_SIZES.length - 1];

  return `${Number.parseFloat((bytes / k ** i).toFixed(dm))} ${t(`common.fileSize.${unit}`)}`;
}

const PENDING_LIST_MAX_HEIGHT_PX = 280;

interface UploadAttachmentsDialogProps {
  uploadAttachmentsDialogUi: UploadAttachmentsDialogUiHook;
}

export function UploadAttachmentsDialog(props: UploadAttachmentsDialogProps) {
  const { t } = useTranslation();
  const { isMobile } = useBreakpoint();
  const { isPrimaryTouch } = useTouchScreen();
  const showDragDropHint = !isMobile && !isPrimaryTouch;
  const ui = props.uploadAttachmentsDialogUi;
  const {
    isOpen,
    handleOpenChange,
    removePendingFile,
    pendingUploads,
    acceptedFileTypes,
    maxFileSize,
    canUploadByPermission,
    isStorageFull,
    hasFiles,
    canUpload,
    isDragActive,
    fileInputRef,
    fileTriggerRef,
    handleDragOver,
    handleDragLeave,
    handleDrop,
    handleFileInputChange,
    triggerFileInput
  } = ui;

  const appReduceMotion = useUserPreferencesStore(
    (store) => store.appearance.reduceMotion
  );

  const listMeasureRef = useRef<HTMLDivElement>(null);
  const [listHeightPx, setListHeightPx] = useState<number | undefined>(
    undefined
  );

  const pendingListLayoutKey = useMemo(
    () =>
      pendingUploads
        .map((upload) => `${upload.id}:${upload.status}`)
        .join('\0'),
    [pendingUploads]
  );

  const syncListHeightFromContent = useCallback(() => {
    const el = listMeasureRef.current;
    if (!el) {
      return;
    }

    const nextHeight = Math.min(
      Math.ceil(el.scrollHeight),
      PENDING_LIST_MAX_HEIGHT_PX
    );

    setListHeightPx(nextHeight);
  }, []);

  useEffect(() => {
    if (!isOpen || !hasFiles || appReduceMotion) {
      setListHeightPx(undefined);
    }
  }, [isOpen, hasFiles, appReduceMotion]);

  useLayoutEffect(() => {
    if (!isOpen || !hasFiles || appReduceMotion) {
      return;
    }

    syncListHeightFromContent();
  }, [
    isOpen,
    hasFiles,
    appReduceMotion,
    pendingListLayoutKey,
    syncListHeightFromContent
  ]);

  useLayoutEffect(() => {
    if (!isOpen || !hasFiles || appReduceMotion) {
      return;
    }

    const el = listMeasureRef.current;
    if (!el) {
      return;
    }

    const observer = new ResizeObserver(() => {
      syncListHeightFromContent();
    });

    observer.observe(el);

    return () => observer.disconnect();
  }, [isOpen, hasFiles, appReduceMotion, syncListHeightFromContent]);

  return (
    <DialogWrapper
      open={isOpen}
      onOpenChange={handleOpenChange}
      title={t('patientDetail.uploadAttachmentsDialog.title')}
      icon={FilesIcon}
      iconWeight="regular"
      maxWidth="md:max-w-[520px]"
      contentClassName="overflow-x-hidden overflow-y-auto max-h-[85dvh]"
      bodyClassName="hide-scrollbar flex-none min-h-0 overflow-visible pb-6"
      hideFooter
    >
      <div className="flex w-full min-h-0 flex-col">
        <div
          ref={fileTriggerRef}
          role={canUpload ? 'button' : undefined}
          tabIndex={canUpload ? 0 : undefined}
          className={cn(
            'mx-6 rounded-xl border-2 border-dashed overflow-hidden relative transition-colors duration-200 ease-out',
            isStorageFull
              ? 'border-destructive/50 bg-destructive/5'
              : isDragActive
                ? 'border-primary bg-primary/5'
                : 'border-border-default bg-background-surface/30',
            canUpload && 'hover:border-primary/50 hover:bg-primary/5',
            canUpload &&
              'cursor-pointer focus:outline-none focus:border-primary/50 focus:bg-primary/5'
          )}
          onClick={canUpload ? triggerFileInput : undefined}
          onKeyDown={
            canUpload
              ? (e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    triggerFileInput();
                  }
                }
              : undefined
          }
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <div
            className="absolute inset-0 pointer-events-none opacity-50"
            style={{
              backgroundImage:
                'linear-gradient(to right, var(--border-default) 1px, transparent 1px), linear-gradient(to bottom, var(--border-default) 1px, transparent 1px)',
              backgroundSize: '28px 28px'
            }}
          />
          <div className="relative flex min-h-56 flex-col items-center justify-center px-4 py-12">
            {isStorageFull ? (
              <>
                <div className="mb-4 flex items-center justify-center size-16 rounded-full bg-destructive/10">
                  <WarningCircleIcon
                    weight="duotone"
                    className="size-10 text-destructive"
                  />
                </div>
                <div className="flex flex-col gap-1 text-center">
                  <p className="text-sm font-medium text-destructive">
                    {t('patientDetail.attachments.storageFullTitle')}
                  </p>
                  <p className="text-xs text-text-secondary">
                    {t('patientDetail.attachments.storageFullDescription')}
                  </p>
                </div>
              </>
            ) : !canUploadByPermission ? (
              <div className="flex flex-col gap-1 text-center">
                <p className="text-sm font-medium text-text-primary">
                  {t('errors.permissionDenied')}
                </p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-1">
                <UploadIllustration />
                <div className="flex flex-col gap-1 text-center">
                  <p className="text-sm text-text-secondary">
                    {showDragDropHint ? (
                      <>
                        <span className="text-primary font-medium">
                          {t('fileUpload.clickToUpload')}
                        </span>{' '}
                        {t('fileUpload.orDragDrop')}
                      </>
                    ) : (
                      <span className="text-primary font-medium">
                        {t('fileUpload.clickToSelectFilesForUpload')}
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-text-tertiary">
                    ({t('fileUpload.maxFileSize')}:{' '}
                    {formatBytes(maxFileSize, t)})
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept={
            acceptedFileTypes.length > 0
              ? acceptedFileTypes.join(',')
              : undefined
          }
          disabled={!canUpload}
          onChange={handleFileInputChange}
          className="sr-only"
          aria-label={t('fileUpload.selectFiles')}
        />
        <div
          className={cn(
            'grid h-fit w-full overflow-hidden',
            hasFiles ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
            !appReduceMotion &&
              'motion-reduce:transition-none transition-[grid-template-rows] duration-[380ms] [transition-timing-function:cubic-bezier(0.16,1,0.3,1)]'
          )}
        >
          <div className="min-h-0 min-w-0 w-full self-start overflow-hidden">
            {hasFiles ? (
              <div className="mt-4 px-6">
                <div
                  className={cn(
                    'overflow-hidden',
                    !appReduceMotion &&
                      'motion-reduce:transition-none transition-[height] duration-[380ms] [transition-timing-function:cubic-bezier(0.16,1,0.3,1)]'
                  )}
                  style={
                    appReduceMotion || listHeightPx === undefined
                      ? undefined
                      : { height: listHeightPx }
                  }
                >
                  <div
                    ref={listMeasureRef}
                    className="flex flex-col gap-2 overflow-y-auto hide-scrollbar pt-4"
                    style={{ maxHeight: PENDING_LIST_MAX_HEIGHT_PX }}
                  >
                    {pendingUploads.map((upload) => (
                      <PendingUploadRow
                        key={upload.id}
                        upload={upload}
                        onRemove={() => removePendingFile(upload.id)}
                      />
                    ))}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </DialogWrapper>
  );
}
