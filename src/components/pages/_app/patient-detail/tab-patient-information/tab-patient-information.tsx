import { useCallback, useEffect, useRef, useState } from 'react';
import {
  PaperclipIcon,
  PhoneIcon,
  PlusIcon,
  UserCircleIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { UploadAttachmentsDialog } from '@/components/dialogts/pages/_app/patient-detail/tab-patient-information/upload-attachements-dialog/upload-attachments-dialog';
import { AllergiesSection } from '@/components/pages/_app/patient-detail/tab-patient-information/allergies-section';
import { AttachmentsSection } from '@/components/pages/_app/patient-detail/tab-patient-information/attachments-section';
import { GlobalDropOverlay } from '@/components/pages/_app/patient-detail/tab-patient-information/global-drop-overlay';
import { InformationItemsGrid } from '@/components/pages/_app/patient-detail/tab-patient-information/information-items-grid';
import { InformationSection } from '@/components/pages/_app/patient-detail/tab-patient-information/information-section';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger
} from '@/components/ui/tooltip';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/use-permissions';
import { useSubscriptionLimit } from '@/hooks/common/use-subscription-limit';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { useAttachmentsSection } from '@/hooks/pages/_app/patient-detail/attachments-section';
import { useGlobalDropOverlay } from '@/hooks/pages/_app/patient-detail/global-drop-overlay';
import { usePatientAttachments } from '@/hooks/pages/_app/patient-detail/patient-attachments';
import { useTabPatientInformation } from '@/hooks/pages/_app/patient-detail/tab-patient-information';
import { useUploadAttachmentsDialog } from '@/hooks/pages/_app/patient-detail/upload-attachments-dialog';
import { useUploadAttachmentsDialogUi } from '@/hooks/pages/_app/patient-detail/upload-attachments-dialog-ui';

interface TabPatientInformationProps {
  patientDetail: PatientDetailHook;
}

export function TabPatientInformation(props: TabPatientInformationProps) {
  const { t } = useTranslation();
  const [isUploadDialogOpen, setIsUploadDialogOpen] = useState(false);
  const { hasPermission, isPermissionsReady } = usePermissions();
  const canViewAttachments =
    isPermissionsReady && hasPermission(PERMISSIONS.UPLOADS_READ);
  const canUploadAttachments =
    canViewAttachments && hasPermission(PERMISSIONS.UPLOADS_CREATE);

  const tabPatientInformation = useTabPatientInformation({
    patientDetail: props.patientDetail
  });
  const patientAttachments = usePatientAttachments({
    patientDetail: props.patientDetail,
    enabled: canViewAttachments
  });
  const uploadAttachmentsDialog = useUploadAttachmentsDialog({
    patientId: props.patientDetail.patient?.id ?? '',
    isOpen: isUploadDialogOpen,
    setOpen: setIsUploadDialogOpen,
    canUpload: canUploadAttachments
  });
  const uploadAttachmentsDialogUi = useUploadAttachmentsDialogUi({
    uploadAttachmentsDialog
  });
  const storageLimit = useSubscriptionLimit('storage');
  const attachmentsSection = useAttachmentsSection({
    patientAttachments,
    storageLimit
  });
  const sections = tabPatientInformation.sections;
  const isStorageFull = !storageLimit.allowed;

  const pendingDropFilesRef = useRef<File[]>([]);
  const dropOpenTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const scheduleUploadDialogOpen = useCallback(() => {
    if (dropOpenTimeoutRef.current) {
      clearTimeout(dropOpenTimeoutRef.current);
    }
    dropOpenTimeoutRef.current = setTimeout(() => {
      setIsUploadDialogOpen(true);
      dropOpenTimeoutRef.current = null;
    }, 0);
  }, []);

  useEffect(() => {
    return () => {
      if (dropOpenTimeoutRef.current) {
        clearTimeout(dropOpenTimeoutRef.current);
      }
    };
  }, []);

  const handleGlobalFileDrop = useCallback(
    (files: File[]) => {
      if (!canUploadAttachments || isStorageFull) return;
      pendingDropFilesRef.current = files;
      scheduleUploadDialogOpen();
    },
    [canUploadAttachments, isStorageFull, scheduleUploadDialogOpen]
  );

  useEffect(() => {
    if (!isUploadDialogOpen || pendingDropFilesRef.current.length === 0) return;
    const files = pendingDropFilesRef.current;
    pendingDropFilesRef.current = [];
    uploadAttachmentsDialog.handleFilesSelect(files);
  }, [isUploadDialogOpen, uploadAttachmentsDialog.handleFilesSelect]);

  useEffect(() => {
    if (isUploadDialogOpen || typeof document === 'undefined') return;

    const cleanupId = setTimeout(() => {
      const hasOpenOverlay = Boolean(
        document.querySelector(
          '[data-slot="dialog-overlay"][data-state="open"], [data-slot="drawer-overlay"][data-state="open"], [data-slot="steps-dialog-overlay"][data-state="open"]'
        )
      );

      if (!hasOpenOverlay && document.body.style.pointerEvents === 'none') {
        document.body.style.pointerEvents = '';
      }
    }, 0);

    return () => {
      clearTimeout(cleanupId);
    };
  }, [isUploadDialogOpen]);

  const globalDropOverlay = useGlobalDropOverlay({
    onFilesDrop: handleGlobalFileDrop,
    isEnabled: canUploadAttachments && !isUploadDialogOpen,
    isStorageFull
  });

  return (
    <>
      <GlobalDropOverlay globalDropOverlay={globalDropOverlay} />
      <div className="flex min-w-0 flex-col overflow-y-auto overflow-x-hidden flex-1 min-h-0 px-0.5 pt-4 hide-scrollbar">
        <section className="flex flex-col gap-3">
          <InformationSection
            icon={
              <UserCircleIcon
                weight="duotone"
                className="size-5 text-primary"
              />
            }
            title={sections.personal.title}
          />
          <InformationItemsGrid items={sections.personal.items} />
        </section>
        <Separator className="my-6" />
        <section className="flex flex-col gap-3">
          <InformationSection
            icon={
              <PhoneIcon weight="duotone" className="size-5 text-primary" />
            }
            title={sections.contact.title}
          />
          <InformationItemsGrid
            items={sections.contact.items}
            alignAvailableToEnd
          />
        </section>
        {sections.allergies.items.length > 0 && (
          <>
            <Separator className="my-6" />
            <AllergiesSection
              title={sections.allergies.title}
              items={sections.allergies.items}
            />
          </>
        )}
        {canViewAttachments && (
          <section className="flex flex-col gap-3 flex-1 min-h-0 mt-6 pt-6 border-t">
            <InformationSection
              icon={
                <PaperclipIcon
                  weight="duotone"
                  className="size-5 text-primary"
                />
              }
              title={sections.attachments.title}
              action={
                patientAttachments.attachments.length > 0 ? (
                  !canUploadAttachments ? (
                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <span>
                            <Button
                              variant="outline"
                              size="sm"
                              disabled
                              className="gap-1.5"
                            >
                              <PlusIcon className="size-4" weight="bold" />
                              {t('patientDetail.attachments.uploadButton')}
                            </Button>
                          </span>
                        }
                      />
                      <TooltipContent variant="error" className="max-w-xs">
                        {t('errors.permissionDenied')}
                      </TooltipContent>
                    </Tooltip>
                  ) : isStorageFull ? (
                    <Tooltip>
                      <TooltipTrigger
                        render={
                          <span>
                            <Button
                              variant="outline"
                              size="sm"
                              disabled
                              className="gap-1.5"
                            >
                              <PlusIcon className="size-4" weight="bold" />
                              {t('patientDetail.attachments.uploadButton')}
                            </Button>
                          </span>
                        }
                      />
                      <TooltipContent variant="error" className="max-w-xs">
                        {storageLimit.message}
                      </TooltipContent>
                    </Tooltip>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setIsUploadDialogOpen(true)}
                      className="gap-1.5"
                    >
                      <PlusIcon className="size-4" weight="bold" />
                      {t('patientDetail.attachments.uploadButton')}
                    </Button>
                  )
                ) : undefined
              }
            />
            <AttachmentsSection
              attachmentsSection={attachmentsSection}
              patientAttachments={patientAttachments}
              onUploadClick={() => {
                if (!canUploadAttachments) return;
                setIsUploadDialogOpen(true);
              }}
            />
          </section>
        )}
      </div>
      {canViewAttachments && (
        <UploadAttachmentsDialog
          uploadAttachmentsDialogUi={uploadAttachmentsDialogUi}
        />
      )}
    </>
  );
}
