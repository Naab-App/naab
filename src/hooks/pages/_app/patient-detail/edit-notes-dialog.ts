import { useEffect, useMemo, useRef } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import {
  type EditNotesDialogFormSchema,
  createEditNotesFormSchema
} from '@/schemas/pages/_app/patient-detail/edit-notes-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation } from '@/lib/convex/convex-react-bindings';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { canAutoFocus } from '@/utils/common/can-auto-focus';
import { selectEndOfInputValue } from '@/utils/common/select-end-of-input-value';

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

  const updatePatientMutation = useMutation(convexApi.patients.update);

  const handleClose = () => {
    options.onClose();
  };

  const onSubmit = form.handleSubmit((values) => {
    if (values.notes === options.currentNotes) {
      options.onClose();

      return;
    }
    options.onClose();
    void (async () => {
      try {
        await updatePatientMutation({
          patientId: options.patientId,
          notes: values.notes
        });
      } catch {
        toast.error(t('patientDetail.editNotesDialog.saveFailed'));
      }
    })();
  });

  return {
    form,
    notesInputRef,
    onSubmit,
    handleClose
  };
}
