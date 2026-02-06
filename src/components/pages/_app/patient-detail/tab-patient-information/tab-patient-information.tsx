import { useCallback, useState } from 'react';

import {
  PaperclipIcon,
  PhoneIcon,
  UserCircleIcon
} from '@phosphor-icons/react';

import { AttachmentsSection } from './attachments-section';
import { GlobalDropOverlay } from './global-drop-overlay';
import { InformationSection } from './information-section';
import { UploadAttachmentsDialog } from './upload-attachements-dialog/upload-attachments-dialog';
import {
  Accordion,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger
} from '@/components/ui/accordion';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions, useSubscriptionLimit } from '@/hooks/common';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { usePatientAttachments } from '@/hooks/pages/_app/patient-detail/patient-attachments';
import { useTabPatientInformation } from '@/hooks/pages/_app/patient-detail/tab-patient-information';
import { useUploadAttachmentsDialog } from '@/hooks/pages/_app/patient-detail/upload-attachments-dialog';

interface TabPatientInformationProps {
  patientDetail: PatientDetailHook;
}

export function TabPatientInformation(props: TabPatientInformationProps) {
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
  const storageLimit = useSubscriptionLimit('storage');
  const sections = tabPatientInformation.sections;
  const isStorageFull = !storageLimit.allowed;

  const handleGlobalFileDrop = useCallback(
    (files: File[]) => {
      if (!canUploadAttachments || isStorageFull) return;
      setIsUploadDialogOpen(true);
      uploadAttachmentsDialog.handleFilesSelect(files);
    },
    [canUploadAttachments, isStorageFull, uploadAttachmentsDialog]
  );

  const defaultAccordionValue = canViewAttachments
    ? ['personal', 'contact', 'address', 'system', 'attachments']
    : ['personal', 'contact', 'address', 'system'];

  return (
    <>
      <div className="relative h-full">
        <GlobalDropOverlay
          onFilesDrop={handleGlobalFileDrop}
          isEnabled={canUploadAttachments && !isUploadDialogOpen}
          isStorageFull={isStorageFull}
        />
        <div className="overflow-y-auto h-full px-0.5">
          <Accordion defaultValue={defaultAccordionValue} multiple>
          <AccordionItem value="personal">
            <AccordionTrigger>
              <InformationSection
                icon={
                  <UserCircleIcon
                    weight="duotone"
                    className="size-5 text-primary"
                  />
                }
                title={sections.personal.title}
              />
            </AccordionTrigger>
            <AccordionPanel className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-x-6 gap-y-4">
              {sections.personal.items.map((item) => (
                <div key={item.label} className="flex flex-col gap-1">
                  <span className="text-xs font-medium text-text-secondary">
                    {item.label}
                  </span>
                  <span
                    className={`text-sm ${item.isPlaceholder ? 'text-text-tertiary' : 'text-text-primary'}`}
                  >
                    {item.value}
                  </span>
                </div>
              ))}
            </AccordionPanel>
          </AccordionItem>
          <AccordionItem value="contact">
            <AccordionTrigger>
              <InformationSection
                icon={
                  <PhoneIcon weight="duotone" className="size-5 text-primary" />
                }
                title={sections.contact.title}
              />
            </AccordionTrigger>
            <AccordionPanel className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-x-6 gap-y-4">
              {sections.contact.items.map((item) => (
                <div key={item.label} className="flex flex-col gap-1">
                  <span className="text-xs font-medium text-text-secondary">
                    {item.label}
                  </span>
                  {item.href ? (
                    <a
                      href={item.href}
                      target={
                        item.href.startsWith('http://') ||
                          item.href.startsWith('https://')
                          ? '_blank'
                          : undefined
                      }
                      rel={
                        item.href.startsWith('http://') ||
                          item.href.startsWith('https://')
                          ? 'noreferrer'
                          : undefined
                      }
                      className="text-sm text-primary hover:underline"
                    >
                      {item.value}
                    </a>
                  ) : (
                    <span
                      className={`text-sm ${item.isPlaceholder ? 'text-text-tertiary' : 'text-text-primary'}`}
                    >
                      {item.value}
                    </span>
                  )}
                </div>
              ))}
            </AccordionPanel>
          </AccordionItem>
          {canViewAttachments && (
            <AccordionItem value="attachments">
              <AccordionTrigger>
                <InformationSection
                  icon={
                    <PaperclipIcon
                      weight="duotone"
                      className="size-5 text-primary"
                    />
                  }
                  title={sections.attachments.title}
                />
              </AccordionTrigger>
              <AccordionPanel>
                <AttachmentsSection
                  patientAttachments={patientAttachments}
                  onUploadClick={() => {
                    if (!canUploadAttachments) return;
                    setIsUploadDialogOpen(true);
                  }}
                  storageLimit={storageLimit}
                />
              </AccordionPanel>
            </AccordionItem>
          )}
          </Accordion>
        </div>
      </div>
      {canViewAttachments && (
        <UploadAttachmentsDialog
          uploadAttachmentsDialog={uploadAttachmentsDialog}
        />
      )}
    </>
  );
}
