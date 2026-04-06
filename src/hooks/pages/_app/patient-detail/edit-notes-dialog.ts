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
import { canAutoFocus } from '@/utils/common/can-auto-focus';
import { selectEndOfInputValue } from '@/utils/common/select-end-of-input-value';

export type EditNotesDialogHook = ReturnType<typeof useEditNotesDialog>;

interface EditNotesDialogOptions {
  patientId: string;
  currentNotes: string;
  isOpen: boolean;
  onClose: () => void;
}

export function useEditNotesDialog(options: EditNotesDialogOptions) {
  const { t } = useTranslation();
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
    if (!options.isOpen) {
      return;
    }

    form.reset({ notes: options.currentNotes });

    if (!canAutoFocus()) {
      return;
    }

    let cancelled = false;

    const applyCaretToEnd = () => {
      if (cancelled) {
        return;
      }

      const textarea = notesInputRef.current;
      if (!textarea) {
        return;
      }

      textarea.focus({ preventScroll: true });
      selectEndOfInputValue(textarea);
    };

    const outerTimeoutId = window.setTimeout(() => {
      requestAnimationFrame(() => {
        applyCaretToEnd();
        window.setTimeout(applyCaretToEnd, 0);
      });
    }, 0);

    return () => {
      cancelled = true;
      window.clearTimeout(outerTimeoutId);
    };
  }, [options.isOpen, options.currentNotes, form]);

  const updatePatientMutation = api.patients.hooks.useUpdatePatient({
    onError: () => {
      toast.error(t('patientDetail.editNotesDialog.saveFailed'));
    }
  });

  const handleClose = () => {
    options.onClose();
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
    handleClose
  };
}
