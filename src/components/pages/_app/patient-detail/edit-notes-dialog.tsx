import { useEffect, useRef } from 'react';

import { CheckIcon, NoteIcon, XIcon } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';

import { DialogWrapper, Form } from '@/components/common';
import { Button } from '@/components/ui/button';
import { DialogClose, DialogFooter } from '@/components/ui/dialog';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage
} from '@/components/ui/form';
import { Textarea } from '@/components/ui/textarea';
import { useEditNotesDialog } from '@/hooks/pages/_app/patient-detail/edit-notes-dialog';

interface EditNotesDialogProps {
  isOpen: boolean;
  onClose: () => void;
  patientId: string;
  currentNotes: string;
}

interface EditNotesDialogComponentProps {
  props: EditNotesDialogProps;
}

export function EditNotesDialog(props: EditNotesDialogComponentProps) {
  const dialogProps = props.props;
  const { t } = useTranslation();
  const notesRef = useRef<HTMLTextAreaElement | null>(null);

  const editNotesDialog = useEditNotesDialog({
    patientId: dialogProps.patientId,
    currentNotes: dialogProps.currentNotes,
    isOpen: dialogProps.isOpen,
    onClose: dialogProps.onClose
  });

  useEffect(() => {
    if (!dialogProps.isOpen) {
      return;
    }

    const textarea = notesRef.current;
    if (!textarea) {
      return;
    }

    const valueLength = textarea.value.length;
    textarea.focus();
    textarea.setSelectionRange(valueLength, valueLength);
  }, [dialogProps.isOpen, dialogProps.currentNotes]);

  return (
    <DialogWrapper
      open={dialogProps.isOpen}
      onOpenChange={editNotesDialog.handleClose}
      title={t('patientDetail.editNotesDialog.title')}
      icon={NoteIcon}
      isLoading={editNotesDialog.isSubmitting}
      hideFooter
    >
      <Form
        form={editNotesDialog.form}
        onSubmit={editNotesDialog.onSubmit}
        className="space-y-0"
      >
        <div className="grid gap-5 px-6 py-6">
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
                    autoFocus
                    placeholder={t(
                      'patientDetail.editNotesDialog.notesPlaceholder'
                    )}
                    disabled={editNotesDialog.isSubmitting}
                    className="min-h-[120px] resize-none"
                    {...field}
                    ref={(element) => {
                      field.ref(element);
                      notesRef.current = element;
                    }}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <DialogFooter className="px-6 py-5 border-t border-border-subtle">
          <DialogClose asChild>
            <Button
              type="button"
              variant="outline"
              size="xl"
              className="min-w-18 flex-1"
              prefixIcon={XIcon}
              disabled={editNotesDialog.isSubmitting}
            >
              {t('patientDetail.editNotesDialog.cancelButton')}
            </Button>
          </DialogClose>
          <Button
            type="submit"
            variant="primary"
            size="xl"
            className="min-w-18 flex-1"
            prefixIcon={CheckIcon}
            disabled={editNotesDialog.isSubmitting}
          >
            {t('patientDetail.editNotesDialog.saveButton')}
          </Button>
        </DialogFooter>
      </Form>
    </DialogWrapper>
  );
}
