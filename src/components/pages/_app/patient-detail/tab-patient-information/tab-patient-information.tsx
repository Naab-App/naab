import {
  PaperclipIcon,
  PhoneIcon,
  PlusIcon,
  TrashIcon,
  UserCircleIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { LimitedButton } from '@/components/common/limited-button';
import { UploadAttachmentsDialog } from '@/components/dialogts/pages/_app/patient-detail/tab-patient-information/upload-attachements-dialog/upload-attachments-dialog';
import { AllergiesSection } from '@/components/pages/_app/patient-detail/tab-patient-information/allergies-section';
import { AttachmentsSection } from '@/components/pages/_app/patient-detail/tab-patient-information/attachments-section';
import { GlobalDropOverlay } from '@/components/pages/_app/patient-detail/tab-patient-information/global-drop-overlay';
import { InformationItemsGrid } from '@/components/pages/_app/patient-detail/tab-patient-information/information-items-grid';
import { InformationSection } from '@/components/pages/_app/patient-detail/tab-patient-information/information-section';
import { Separator } from '@/components/ui/separator';
import type { PatientDetailHook } from '@/hooks/pages/_app/patient-detail';
import { useTabPatientInformationPage } from '@/hooks/pages/_app/patient-detail/tab-patient-information';

interface TabPatientInformationProps {
  patientDetail: PatientDetailHook;
}

export function TabPatientInformation(props: TabPatientInformationProps) {
  const { t } = useTranslation();
  const page = useTabPatientInformationPage({
    patientDetail: props.patientDetail
  });
  const sections = page.sections;
  const isUploadActionDisabled =
    !page.canUploadAttachments || page.isStorageFull;
  const uploadDisabledReason = !page.canUploadAttachments
    ? t('errors.permissionDenied')
    : page.isStorageFull
      ? (page.storageLimit.message ?? null)
      : null;

  return (
    <>
      <GlobalDropOverlay globalDropOverlay={page.globalDropOverlay} />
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
        {page.canViewAttachments && (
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
                page.patientAttachments.attachments.length > 0 ? (
                  <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
                    {page.attachmentsSection.hasSelectedImageAttachments &&
                      page.attachmentsSection.canDelete && (
                        <LimitedButton
                          variant="outline"
                          size="sm"
                          onClick={page.attachmentsSection.requestBulkDelete}
                          className="gap-1.5 text-error border-error/35 hover:bg-error/10 hover:text-error"
                          disabled={page.patientAttachments.isBulkDeleting}
                        >
                          <TrashIcon className="size-4" weight="bold" />
                          {t('patientDetail.attachments.deleteSelectedButton', {
                            count:
                              page.attachmentsSection.selectedImageAttachmentCount
                          })}
                        </LimitedButton>
                      )}
                    <LimitedButton
                      variant="outline"
                      size="sm"
                      onClick={page.openUploadDialog}
                      className="gap-1.5"
                      disabled={isUploadActionDisabled}
                      disabledReason={uploadDisabledReason}
                    >
                      <PlusIcon className="size-4" weight="bold" />
                      {t('patientDetail.attachments.uploadButton')}
                    </LimitedButton>
                  </div>
                ) : undefined
              }
            />
            <AttachmentsSection
              attachmentsSection={page.attachmentsSection}
              patientAttachments={page.patientAttachments}
              onUploadClick={page.openUploadDialog}
            />
          </section>
        )}
      </div>
      {page.canViewAttachments && (
        <UploadAttachmentsDialog
          uploadAttachmentsDialogUi={page.uploadAttachmentsDialogUi}
        />
      )}
    </>
  );
}
