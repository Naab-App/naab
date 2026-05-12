import { memo } from 'react';
import {
  PaperclipIcon,
  PhoneIcon,
  PlusIcon,
  TrashIcon,
  UserCircleIcon
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { LimitedButton } from '@/components/common/limited-button';
import { AllergiesSection } from '@/components/pages/_app/patient-detail/tab-patient-information/allergies-section';
import { AttachmentsSection } from '@/components/pages/_app/patient-detail/tab-patient-information/attachments-section';
import { InformationItemsGrid } from '@/components/pages/_app/patient-detail/tab-patient-information/information-items-grid';
import { InformationSection } from '@/components/pages/_app/patient-detail/tab-patient-information/information-section';
import { Separator } from '@/components/ui/separator';
import type { TabPatientInformationPageHook } from '@/hooks/pages/_app/patient-detail/tab-patient-information';

interface TabPatientInformationProps {
  page: TabPatientInformationPageHook;
}

function TabPatientInformationComponent(props: TabPatientInformationProps) {
  const { t } = useTranslation();
  const { page } = props;
  const sections = page.sections;
  const hasContactInformation = sections.contact.items.some(
    (item) => !item.isPlaceholder
  );
  const isUploadActionDisabled = !page.canUploadAttachments;
  const uploadDisabledReason = !page.canUploadAttachments
    ? t('errors.permissionDenied')
    : null;

  return (
    <>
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
        {hasContactInformation && (
          <>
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
          </>
        )}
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
                              page.attachmentsSection
                                .selectedImageAttachmentCount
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
    </>
  );
}

function areTabPatientInformationPropsEqual(
  prev: TabPatientInformationProps,
  next: TabPatientInformationProps
) {
  return (
    prev.page.sections === next.page.sections &&
    prev.page.canViewAttachments === next.page.canViewAttachments &&
    prev.page.canUploadAttachments === next.page.canUploadAttachments &&
    arePatientAttachmentsEqual(
      prev.page.patientAttachments,
      next.page.patientAttachments
    ) &&
    areAttachmentsSectionEqual(
      prev.page.attachmentsSection,
      next.page.attachmentsSection
    ) &&
    prev.page.openUploadDialog === next.page.openUploadDialog
  );
}

function arePatientAttachmentsEqual(
  prev: TabPatientInformationPageHook['patientAttachments'],
  next: TabPatientInformationPageHook['patientAttachments']
) {
  return (
    prev.attachments === next.attachments &&
    prev.isUploading === next.isUploading &&
    prev.isLoading === next.isLoading &&
    prev.fetchNextAttachmentsPage === next.fetchNextAttachmentsPage &&
    prev.hasNextAttachmentsPage === next.hasNextAttachmentsPage &&
    prev.isFetchingNextAttachmentsPage === next.isFetchingNextAttachmentsPage &&
    prev.isBulkDeleting === next.isBulkDeleting &&
    prev.typeLabels === next.typeLabels &&
    prev.formatFileSize === next.formatFileSize &&
    prev.requestDelete === next.requestDelete
  );
}

function areAttachmentsSectionEqual(
  prev: TabPatientInformationPageHook['attachmentsSection'],
  next: TabPatientInformationPageHook['attachmentsSection']
) {
  return (
    prev.canView === next.canView &&
    prev.canUpload === next.canUpload &&
    prev.canDelete === next.canDelete &&
    prev.handleAttachmentClick === next.handleAttachmentClick &&
    prev.isStorageFull === next.isStorageFull &&
    prev.storageMessage === next.storageMessage &&
    prev.hasAttachments === next.hasAttachments &&
    prev.selectedImageAttachmentCount === next.selectedImageAttachmentCount &&
    prev.hasSelectedImageAttachments === next.hasSelectedImageAttachments &&
    prev.isAttachmentSelected === next.isAttachmentSelected &&
    prev.requestBulkDelete === next.requestBulkDelete
  );
}

export const TabPatientInformation = memo(
  TabPatientInformationComponent,
  areTabPatientInformationPropsEqual
);
