import { CalendarPlusIcon, SpinnerIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { TruncateText } from '@/components/common/truncate-text';
import { DialogListWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-list-wrapper';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import { UserAvatar } from '@/components/ui/avatar';
import type { CreateVisitDialogHook } from '@/hooks/pages/_app/patient-detail/create-visit-dialog';

interface CreateVisitDialogProps {
  createVisitDialog: CreateVisitDialogHook;
}

function PatientListItem(props: {
  item: {
    id: string;
    fullName: string;
    photoUrl?: string | null;
    customId?: string | null;
  };
  isPendingItem: boolean;
}) {
  return (
    <>
      <UserAvatar
        name={props.item.fullName}
        imageUrl={props.item.photoUrl ?? null}
        size="sm"
        className="shrink-0"
      />
      <div className="flex min-w-0 flex-1 flex-col items-start overflow-hidden">
        <TruncateText
          as="span"
          className="w-fit min-w-0 max-w-80 text-start text-sm font-medium text-text-primary"
        >
          {props.item.fullName}
        </TruncateText>
        {props.item.customId && (
          <TruncateText
            as="span"
            className="w-fit min-w-0 max-w-80 text-start text-xs text-text-tertiary"
          >
            #{props.item.customId}
          </TruncateText>
        )}
      </div>
      {props.isPendingItem && (
        <SpinnerIcon className="size-4 shrink-0 animate-spin text-primary" />
      )}
    </>
  );
}

export function CreateVisitDialog(props: CreateVisitDialogProps) {
  const { t } = useTranslation();

  const title = t(
    props.createVisitDialog.isEditMode
      ? 'patientDetail.createVisitDialog.editTitle'
      : 'patientDetail.createVisitDialog.title',
    props.createVisitDialog.isEditMode ? 'Edit Visit' : 'New Visit'
  );
  const cancelLabel = t(
    'patientDetail.createVisitDialog.cancelButton',
    'Cancel'
  );
  const submitLabel = props.createVisitDialog.isEditMode
    ? t('common.saveChanges')
    : t('common.create');

  if (props.createVisitDialog.shouldHideForSinglePatientAutoCreate) {
    return null;
  }

  if (props.createVisitDialog.isPatientContext) {
    return (
      <DialogWrapper
        open={props.createVisitDialog.isOpen}
        onOpenChange={(open) => {
          if (!open) props.createVisitDialog.closeDialog();
        }}
        title={title}
        icon={CalendarPlusIcon}
        cancelLabel={cancelLabel}
        confirmLabel={submitLabel}
        onConfirm={() => props.createVisitDialog.onSubmit?.()}
        confirmDisabled={
          props.createVisitDialog.isSubmitting ||
          !props.createVisitDialog.canModifyVisit
        }
        isLoading={props.createVisitDialog.isSubmitting}
      />
    );
  }

  return (
    <DialogListWrapper
      open={props.createVisitDialog.isOpen}
      onOpenChange={(open) => {
        if (!open) props.createVisitDialog.closeDialog();
      }}
      selectFirstItemOnEnter
      title={title}
      icon={CalendarPlusIcon}
      items={props.createVisitDialog.patientList.items}
      renderItem={PatientListItem}
      onItemSelect={props.createVisitDialog.selectPatientAndSubmit}
      isLoading={props.createVisitDialog.patientList.isLoading}
      isFetching={props.createVisitDialog.patientList.isFetching}
      isFetchingNextPage={
        props.createVisitDialog.patientList.isFetchingNextPage
      }
      hasNextPage={props.createVisitDialog.patientList.hasNextPage}
      fetchNextPage={props.createVisitDialog.patientList.fetchNextPage}
      searchQuery={props.createVisitDialog.patientList.searchQuery}
      onSearchChange={props.createVisitDialog.patientList.setSearchQuery}
      searchPlaceholder={t(
        'patientDetail.createVisitDialog.patientPicker.searchPlaceholder',
        'Search patients...'
      )}
      emptyMessage={
        props.createVisitDialog.patientList.emptyReason === 'noPatients'
          ? t(
              'patientDetail.createVisitDialog.patientPicker.noPatientsInSystem',
              'No patients are here.'
            )
          : props.createVisitDialog.patientList.searchQuery
            ? t(
                'patientDetail.createVisitDialog.patientPicker.noResults',
                'No patients found'
              )
            : t(
                'patientDetail.createVisitDialog.patientPicker.empty',
                'No patients available'
              )
      }
    />
  );
}
