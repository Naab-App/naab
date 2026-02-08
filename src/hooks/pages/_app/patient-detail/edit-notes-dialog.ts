import { useEffect, useMemo, useRef } from 'react';

import { api } from '@/api';
import {
  type EditNotesDialogFormSchema,
  createEditNotesFormSchema
} from '@/schemas/pages/_app/patient-detail/edit-notes-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { useBreakpoint } from '@/hooks/common';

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

  const form = useForm<EditNotesDialogFormSchema>({
    defaultValues: {
      notes: options.currentNotes
    },
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  useEffect(() => {
    if (options.isOpen) {
      form.reset({ notes: options.currentNotes });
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
  }, [options.isOpen, options.currentNotes, shouldAutoFocus]);

  const updatePatientMutation = api.patients.hooks.useUpdatePatient({
    onError: () => {
      toast.error(t('patientDetail.editNotesDialog.saveFailed'));
    }
  });

  const handleClose = () => {
    options.onClose();
    setTimeout(() => form.reset({ notes: options.currentNotes }), 300);
  };

  const onSubmit = form.handleSubmit((values) => {
    if (values.notes === options.currentNotes) {
      options.onClose();
      return;
    }
    options.onClose();
    updatePatientMutation.mutate({
      patientId: options.patientId,
      body: {
        notes: values.notes
      }
    });
  });

  return {
    form,
    notesInputRef,
    onSubmit,
    handleClose,
    isSubmitting: updatePatientMutation.isPending
  };
}
