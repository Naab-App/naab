import { NoteIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { DialogWrapper, Form } from '@/components/common';
import { Button } from '@/components/ui/button';
import { DialogCancelButton, DialogFooter } from '@/components/ui/dialog';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { useBreakpoint } from '@/hooks/common';
import { useEditNotesDialog } from '@/hooks/pages/_app/patient-detail/edit-notes-dialog';

interface EditNotesDialogProps {
  isOpen: boolean;
  onClose: () => void;
  patientId: string;
  currentNotes: string;
}

export function EditNotesDialog(props: EditNotesDialogProps) {
  const { t } = useTranslation();
  const { isMobile, isTablet } = useBreakpoint();
  const shouldAutoFocus = !isMobile && !isTablet;
  const editNotesDialog = useEditNotesDialog({
    patientId: props.patientId,
    currentNotes: props.currentNotes,
    isOpen: props.isOpen,
    onClose: props.onClose
  });

  return (
    <DialogWrapper
      open={props.isOpen}
      onOpenChange={editNotesDialog.handleClose}
      title={t('patientDetail.editNotesDialog.title')}
      icon={NoteIcon}
      isLoading={editNotesDialog.isSubmitting}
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
                    disabled={editNotesDialog.isSubmitting}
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
        <DialogFooter className="px-6 py-5 border-t border-border-subtle">
          <DialogCancelButton
            className="min-w-18 flex-1 h-11"
            disabled={editNotesDialog.isSubmitting}
          >
            {t('patientDetail.editNotesDialog.cancelButton')}
          </DialogCancelButton>
          <Button
            type="submit"
            variant="primary"
            size="xl"
            className="min-w-18 flex-1"
            disabled={editNotesDialog.isSubmitting}
          >
            {t('patientDetail.editNotesDialog.saveButton')}
          </Button>
        </DialogFooter>
      </Form>
    </DialogWrapper>
  );
}
