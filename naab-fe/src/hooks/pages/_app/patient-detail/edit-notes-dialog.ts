import { useCallback, useEffect, useMemo, useRef } from 'react';
import { hooks as patientsHooks } from '@/lib/convex/data/patients';
import { getErrorMessage } from '@/lib/errors';
import {
  type EditNotesDialogFormSchema,
  createEditNotesFormSchema
} from '@/schemas/pages/_app/patient-detail/edit-notes-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useAppForm } from '@/hooks/common/app-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { PERMISSIONS } from '@/constants/core/permissions';
import { usePermissions } from '@/hooks/common/permissions';
import {
  focusAutoFocusTarget,
  resolveAutoFocus
} from '@/utils/common/can-auto-focus';
import { scheduleSelectEndAfterControlledUpdate } from '@/utils/common/select-end-of-input-value';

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

  const form = useAppForm<EditNotesDialogFormSchema>({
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

    const timeoutId = window.setTimeout(() => {
      const textarea = notesInputRef.current;
      if (
        textarea &&
        focusAutoFocusTarget(textarea, { preventScroll: true })
      ) {
        scheduleSelectEndAfterControlledUpdate(textarea);
      }
    }, 0);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [options.isOpen, options.currentNotes, form]);

  const updatePatientMutation = patientsHooks.useUpdatePatient();
  const updatePatient = updatePatientMutation.mutateAsync;

  const handleClose = useCallback(
    (open: boolean) => {
      if (!open) {
        options.onClose();
      }
    },
    [options.onClose]
  );

  const submitHandler = useCallback(
    (values: EditNotesDialogFormSchema) => {
      if (!canUpdatePatient) {
        options.onClose();
        if (permissions.isPermissionsReady) {
          toast.error(t('errors.permissionDenied'));
        }

        return;
      }
      if (values.notes === options.currentNotes) {
        options.onClose();

        return;
      }

      options.onClose();
      void updatePatient({
        patientId: options.patientId,
        body: {
          notes: values.notes
        }
      }).catch((error) => {
        toast.error(getErrorMessage(error));
      });
    },
    [
      canUpdatePatient,
      options.currentNotes,
      options.onClose,
      options.patientId,
      permissions.isPermissionsReady,
      t,
      updatePatient
    ]
  );

  const onSubmit = useMemo(
    () => form.handleSubmit(submitHandler),
    [form, submitHandler]
  );

  return {
    form,
    notesInputRef,
    onSubmit,
    handleClose
  };
}
