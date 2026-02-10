import { useEffect, useMemo, useRef } from 'react';

import { useForm } from '@tanstack/react-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { api } from '@/api';
import { useBreakpoint } from '@/hooks/common';
import {
  createEditNotesFormSchema,
  type EditNotesDialogFormSchema
} from '@/schemas/pages/_app/patient-detail/edit-notes-dialog';

export type EditNotesDialogHook = ReturnType<typeof useEditNotesDialog>;

interface EditNotesDialogOptions {
  patientId: string;
  currentNotes: string;
  isOpen: boolean;
  onClose: () => void;
}

export function useEditNotesDialog(options: EditNotesDialogOptions) {
  const { t } = useTranslation();
  const { isMobile, isTablet } = useBreakpoint();
  const shouldAutoFocus = !isMobile && !isTablet;
  const notesInputRef = useRef<HTMLTextAreaElement | null>(null);

  const formSchema = useMemo(() => createEditNotesFormSchema(t), [t]);

  const form = useForm({
    defaultValues: {
      notes: options.currentNotes
    } as EditNotesDialogFormSchema,
    validators: {
      onSubmit: formSchema
    },
    onSubmit: async ({ value }) => {
      if (value.notes === options.currentNotes) {
        options.onClose();
        return;
      }
      options.onClose();
      updatePatientMutation.mutate({
        patientId: options.patientId,
        body: {
          notes: value.notes
        }
      });
    }
  });

  useEffect(() => {
    if (options.isOpen) {
      form.update({
        defaultValues: {
          notes: options.currentNotes
        } as EditNotesDialogFormSchema
      });
      form.reset();
    }
  }, [options.isOpen, options.currentNotes, form]);

  useEffect(() => {
    if (!options.isOpen || !shouldAutoFocus) {
      return;
    }
    const textarea = notesInputRef.current;
    if (!textarea) {
      return;
    }
    const valueLength = textarea.value.length;
    textarea.focus();
    textarea.setSelectionRange(valueLength, valueLength);
  }, [options.isOpen, shouldAutoFocus]);

  const updatePatientMutation = api.patients.hooks.useUpdatePatient({
    onError: () => {
      toast.error(t('patientDetail.editNotesDialog.saveFailed'));
    }
  });

  const handleClose = () => {
    options.onClose();
    setTimeout(() => {
      form.update({
        defaultValues: {
          notes: options.currentNotes
        } as EditNotesDialogFormSchema
      });
      form.reset();
    }, 300);
  };

  return {
    form,
    notesInputRef,
    handleClose,
    isSubmitting: updatePatientMutation.isPending
  };
}
