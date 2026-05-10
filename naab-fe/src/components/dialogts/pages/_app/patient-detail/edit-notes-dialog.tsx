import { NoteIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import {
  DialogWrapper,
  DialogWrapperForm
} from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { useEditNotesDialog } from '@/hooks/pages/_app/patient-detail/edit-notes-dialog';
import type { PatientHeaderHook } from '@/hooks/pages/_app/patient-detail/patient-header';

interface EditNotesDialogProps {
  patientHeader: PatientHeaderHook;
}

export function EditNotesDialog(props: EditNotesDialogProps) {
  const { t } = useTranslation();
  const { patientHeader } = props;
  const editNotesDialog = useEditNotesDialog({
    patientId: patientHeader.patientDetail.patientId,
    currentNotes: patientHeader.patient?.notes ?? '',
    isOpen: patientHeader.patientDetail.isEditNotesOpen,
    onClose: patientHeader.patientDetail.closeEditNotesDialog
  });

  return (
    <DialogWrapper
      open={patientHeader.patientDetail.isEditNotesOpen}
      onOpenChange={editNotesDialog.handleClose}
      title={t('patientDetail.editNotesDialog.title')}
      icon={NoteIcon}
      cancelLabel={t('patientDetail.editNotesDialog.cancelButton')}
      confirmLabel={t('common.saveChanges')}
      confirmType="submit"
      isLoading={editNotesDialog.form.formState.isSubmitting}
      confirmDisabled={editNotesDialog.form.formState.isSubmitting}
    >
      <DialogWrapperForm
        form={editNotesDialog.form}
        onSubmit={editNotesDialog.onSubmit}
      >
        <div className="grid gap-5 px-6">
          <FormField
            control={editNotesDialog.form.control}
            name="notes"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  {t('patientDetail.editNotesDialog.notesLabel')}
                </FormLabel>
                <FormControl>
                  <Textarea
                    placeholder={t(
                      'patientDetail.editNotesDialog.notesPlaceholder'
                    )}
                    className="min-h-[120px] resize-none"
                    {...field}
                    ref={(element) => {
                      field.ref(element);
                      editNotesDialog.notesInputRef.current = element;
                    }}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
      </DialogWrapperForm>
    </DialogWrapper>
  );
}
