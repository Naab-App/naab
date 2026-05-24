import {
  PaperclipIcon,
  PhoneIcon,
  PlusIcon,
  TrashIcon,
  UserCircleIcon
} from '@phosphor-icons/react';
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

export function TabPatientInformation(props: TabPatientInformationProps) {
  return (
    <div className="flex min-w-0 flex-col overflow-y-auto overflow-x-hidden flex-1 min-h-0 px-0.5 pt-4 hide-scrollbar">
      <section className="flex flex-col gap-3">
        <InformationSection
          icon={
            <UserCircleIcon weight="duotone" className="size-5 text-primary" />
          }
          title={props.page.sections.personal.title}
        />
        <InformationItemsGrid items={props.page.sections.personal.items} />
      </section>
      {props.page.hasContactInformation && (
        <>
          <Separator className="my-6" />
          <section className="flex flex-col gap-3">
            <InformationSection
              icon={
                <PhoneIcon weight="duotone" className="size-5 text-primary" />
              }
              title={props.page.sections.contact.title}
            />
            <InformationItemsGrid
              items={props.page.sections.contact.items}
              alignAvailableToEnd
            />
          </section>
        </>
      )}
      {props.page.sections.allergies.items.length > 0 && (
        <>
          <Separator className="my-6" />
          <AllergiesSection
            title={props.page.sections.allergies.title}
            items={props.page.sections.allergies.items}
          />
        </>
      )}
      {props.page.canViewAttachments && (
        <section className="flex flex-col gap-3 flex-1 min-h-0 mt-6 pt-6 border-t">
          <InformationSection
            icon={
              <PaperclipIcon
                weight="duotone"
                className="size-5 text-primary"
              />
            }
            title={props.page.sections.attachments.title}
            action={
              props.page.hasAttachmentHeaderActions ? (
                <div className="flex flex-wrap items-center justify-end gap-2 shrink-0">
                  {props.page.showDeleteSelectedButton && (
                    <LimitedButton
                      variant="outline"
                      size="sm"
                      onClick={props.page.attachmentsSection.requestBulkDelete}
                      className="gap-1.5 text-error border-error/35 hover:bg-error/10 hover:text-error"
                      disabled={props.page.patientAttachments.isBulkDeleting}
                    >
                      <TrashIcon className="size-4" weight="bold" />
                      {props.page.deleteSelectedButtonLabel}
                    </LimitedButton>
                  )}
                  <LimitedButton
                    variant="outline"
                    size="sm"
                    onClick={props.page.openUploadDialog}
                    className="gap-1.5"
                    disabled={props.page.uploadActionDisabled}
                    disabledReason={props.page.uploadActionDisabledReason}
                  >
                    <PlusIcon className="size-4" weight="bold" />
                    {props.page.uploadButtonLabel}
                  </LimitedButton>
                </div>
              ) : undefined
            }
          />
          <AttachmentsSection
            attachmentsSection={props.page.attachmentsSection}
            onUploadClick={props.page.openUploadDialog}
          />
        </section>
      )}
    </div>
  );
}
