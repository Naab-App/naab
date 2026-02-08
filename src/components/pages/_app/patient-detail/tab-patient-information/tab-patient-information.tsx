import { useCallback, useState } from 'react';

import {
  PaperclipIcon,
  PhoneIcon,
  WarningDiamondIcon,
  UserCircleIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { AttachmentsSection } from './attachments-section';
import { GlobalDropOverlay } from './global-drop-overlay';
import { InformationSection } from './information-section';
import { UploadAttachmentsDialog } from './upload-attachements-dialog/upload-attachments-dialog';
import { Badge } from '@/components/ui/badge';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions, useSubscriptionLimit } from '@/hooks/common';
import type {
  PatientAllergyItem,
  PatientDetailHook
} from '@/hooks/pages/_app/patient-detail';
import { usePatientAttachments } from '@/hooks/pages/_app/patient-detail/patient-attachments';
import { useTabPatientInformation } from '@/hooks/pages/_app/patient-detail/tab-patient-information';
import { useUploadAttachmentsDialog } from '@/hooks/pages/_app/patient-detail/upload-attachments-dialog';

interface TabPatientInformationProps {
  patientDetail: PatientDetailHook;
}

interface AllergiesSectionProps {
  title: string;
  items: PatientAllergyItem[];
}

function AllergiesSection(props: AllergiesSectionProps) {
  const { t } = useTranslation();
  const dangerItems = props.items.filter(
    (item) => item.dangerLevel === 'danger'
  );
  const normalItems = props.items.filter(
    (item) => item.dangerLevel === 'normal'
  );

  return (
    <section className="flex flex-col gap-3">
      <InformationSection
        icon={
          <WarningDiamondIcon
            weight="duotone"
            className="size-5 text-primary"
          />
        }
        title={props.title}
      />
      <div className="flex flex-col gap-3">
        {dangerItems.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-error">
              {t('allergies.dangerLevel.danger')}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {dangerItems.map((item) => (
                <Badge key={item.id} variant="destructive">
                  {item.name}
                </Badge>
              ))}
            </div>
          </div>
        )}
        {normalItems.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-text-secondary">
              {t('allergies.dangerLevel.normal')}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {normalItems.map((item) => (
                <Badge key={item.id} variant="secondary">
                  {item.name}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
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

  return (
    <>
      <div className="relative h-full">
        <GlobalDropOverlay
          onFilesDrop={handleGlobalFileDrop}
          isEnabled={canUploadAttachments && !isUploadDialogOpen}
          isStorageFull={isStorageFull}
        />
        <div className="flex flex-col gap-6 overflow-y-auto h-full px-0.5 py-4">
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
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-x-6 gap-y-4">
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
            </div>
          </section>
          <section className="flex flex-col gap-3">
            <InformationSection
              icon={
                <PhoneIcon weight="duotone" className="size-5 text-primary" />
              }
              title={sections.contact.title}
            />
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-x-6 gap-y-4">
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
            </div>
          </section>
          {sections.allergies.items.length > 0 && (
            <AllergiesSection
              title={sections.allergies.title}
              items={sections.allergies.items}
            />
          )}
          {canViewAttachments && (
            <section className="flex flex-col gap-3">
              <InformationSection
                icon={
                  <PaperclipIcon
                    weight="duotone"
                    className="size-5 text-primary"
                  />
                }
                title={sections.attachments.title}
              />
              <AttachmentsSection
                patientAttachments={patientAttachments}
                onUploadClick={() => {
                  if (!canUploadAttachments) return;
                  setIsUploadDialogOpen(true);
                }}
                storageLimit={storageLimit}
              />
            </section>
          )}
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
