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
  isOptimistic: boolean;
}) {
  return (
    <>
      <UserAvatar
        name={props.item.fullName}
        imageUrl={props.item.photoUrl ?? null}
        size="sm"
      />
      <div className="flex min-w-0 flex-1 flex-col items-start">
        <TruncateText
          as="span"
          className="text-start text-sm font-medium text-text-primary"
        >
          {props.item.fullName}
        </TruncateText>
      </div>
      {props.isOptimistic && (
        <SpinnerIcon className="size-4 shrink-0 animate-spin text-primary" />
      )}
    </>
  );
}

export function CreateVisitDialog(props: CreateVisitDialogProps) {
  const { t } = useTranslation();
  const { createVisitDialog } = props;

  const title = t(
    createVisitDialog.isEditMode
      ? 'patientDetail.createVisitDialog.editTitle'
      : 'patientDetail.createVisitDialog.title',
    createVisitDialog.isEditMode ? 'Edit Visit' : 'New Visit'
  );
  const cancelLabel = t(
    'patientDetail.createVisitDialog.cancelButton',
    'Cancel'
  );
  const submitLabel = t(
    createVisitDialog.isEditMode
      ? 'patientDetail.createVisitDialog.updateButton'
      : 'patientDetail.createVisitDialog.createButton',
    createVisitDialog.isEditMode ? 'Update' : 'Create'
  );

  if (createVisitDialog.isPatientContext) {
    return (
      <DialogWrapper
        open={createVisitDialog.isOpen}
        onOpenChange={(open) => {
          if (!open) createVisitDialog.closeDialog();
        }}
        title={title}
        icon={CalendarPlusIcon}
        cancelLabel={cancelLabel}
        confirmLabel={submitLabel}
        onConfirm={() => createVisitDialog.onSubmit?.()}
        confirmDisabled={createVisitDialog.isSubmitting}
        isLoading={createVisitDialog.isSubmitting}
      />
    );
  }

  const handlePatientSelect = (patient: { id: string }) => {
    createVisitDialog.form.setValue('patientId', patient.id, {
      shouldValidate: true
    });
    createVisitDialog.onSubmit?.();
  };

  return (
    <DialogListWrapper
      open={createVisitDialog.isOpen}
      onOpenChange={(open) => {
        if (!open) createVisitDialog.closeDialog();
      }}
      title={title}
      icon={CalendarPlusIcon}
      items={createVisitDialog.patientList.items}
      renderItem={PatientListItem}
      onItemSelect={handlePatientSelect}
      isLoading={createVisitDialog.patientList.isLoading}
      isFetching={createVisitDialog.patientList.isFetching}
      isFetchingNextPage={createVisitDialog.patientList.isFetchingNextPage}
      hasNextPage={createVisitDialog.patientList.hasNextPage}
      fetchNextPage={createVisitDialog.patientList.fetchNextPage}
      searchQuery={createVisitDialog.patientList.searchQuery}
      onSearchChange={createVisitDialog.patientList.setSearchQuery}
      searchPlaceholder={t(
        'patientDetail.createVisitDialog.patientPicker.searchPlaceholder',
        'Search patients...'
      )}
      emptyMessage={
        createVisitDialog.patientList.searchQuery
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
