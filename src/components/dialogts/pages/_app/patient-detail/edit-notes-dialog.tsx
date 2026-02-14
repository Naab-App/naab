import { NoteIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Form } from '@/components/common/form-wrapper';
import { DialogWrapper } from '@/components/dialogts/common/dialog-wrapper/dialog-wrapper';
import {
  DialogCancelButton,
  DialogFooter
} from '@/components/dialogts/ui/dialog';
import { Button } from '@/components/ui/button';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { useBreakpoint } from '@/hooks/common/use-breakpoint';
import { useEditNotesDialog } from '@/hooks/pages/_app/patient-detail/edit-notes-dialog';
import type { PatientHeaderHook } from '@/hooks/pages/_app/patient-detail/patient-header';

interface EditNotesDialogProps {
  patientHeader: PatientHeaderHook;
}

export function EditNotesDialog(props: EditNotesDialogProps) {
  const { t } = useTranslation();
  const { isMobile, isTablet } = useBreakpoint();
  const shouldAutoFocus = !isMobile && !isTablet;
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
      hideFooter
    >
      <Form
        form={editNotesDialog.form}
        onSubmit={editNotesDialog.onSubmit}
        className="flex flex-col gap-y-6"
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
                    autoFocus={shouldAutoFocus}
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
        <DialogFooter className="px-6 py-5 justify-center sm:justify-center">
          <DialogCancelButton
            layout="dialogAction"
            disabled={editNotesDialog.isSubmitting}
          >
            {t('patientDetail.editNotesDialog.cancelButton')}
          </DialogCancelButton>
          <Button
            type="submit"
            variant="primary"
            layout="dialogAction"
            disabled={editNotesDialog.isSubmitting}
          >
            {t('patientDetail.editNotesDialog.saveButton')}
          </Button>
        </DialogFooter>
      </Form>
    </DialogWrapper>
  );
}
