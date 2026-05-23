import { useCallback, useEffect, useMemo, useRef } from 'react';
import { hooks as patientsHooks } from '@/lib/convex/data/patients';
import {
  type EditNotesDialogFormSchema,
  createEditNotesFormSchema
} from '@/schemas/pages/_app/patient-detail/edit-notes-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/permissions';
import {
  focusAutoFocusTarget,
  resolveAutoFocus
} from '@/utils/common/can-auto-focus';
import { selectEndOfInputValue } from '@/utils/common/select-end-of-input-value';

interface EditNotesDialogOptions {
  patientId: string;
  currentNotes: string;
  isOpen: boolean;
  onClose: () => void;
}

export function useEditNotesDialog(options: EditNotesDialogOptions) {
  const { t } = useTranslation();
  const permissions = usePermissions();
  const notesInputRef = useRef<HTMLTextAreaElement | null>(null);
  const canUpdatePatient =
    permissions.isPermissionsReady &&
    permissions.hasPermission(PERMISSIONS.PATIENTS_UPDATE);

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
    if (!resolveAutoFocus(true)) {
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

      if (focusAutoFocusTarget(textarea, { preventScroll: true })) {
        selectEndOfInputValue(textarea);
      }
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

  const updatePatientMutation = patientsHooks.useUpdatePatient();

  const handleClose = useCallback(() => {
    options.onClose();
  }, [options.onClose]);

  const onSubmit = form.handleSubmit((values) => {
    if (permissions.isPermissionsReady && !canUpdatePatient) {
      options.onClose();
      toast.error(t('errors.permissionDenied'));

      return;
    }
    if (values.notes === options.currentNotes) {
      options.onClose();

      return;
    }
    options.onClose();
    void (async () => {
      try {
        await updatePatientMutation.mutateAsync({
          patientId: options.patientId,
          body: {
            notes: values.notes
          }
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
