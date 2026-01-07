import { useEffect, useMemo } from 'react';

import { patients as patientsApi } from '@/api/patients';
import {
  type PatientOptimisticContext,
  optimisticUpdatePatient,
  rollbackPatient
} from '@/api/patients/cache-utils';
import {
  type EditNotesDialogFormSchema,
  createEditNotesFormSchema
} from '@/schemas/pages/_app/patient-detail/edit-notes-dialog';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { handleApiError } from '@/utils/common/handle-api-error';

export type EditNotesDialogHook = ReturnType<typeof useEditNotesDialog>;

interface EditNotesDialogOptions {
  patientId: string;
  currentNotes: string;
  isOpen: boolean;
  onClose: () => void;
}

export function useEditNotesDialog(options: EditNotesDialogOptions) {
  const { t } = useTranslation();
  const queryClient = useQueryClient();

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

  const updatePatientMutation = patientsApi.useUpdatePatient({
    onMutate: async (variables) => {
      return optimisticUpdatePatient(queryClient, variables.patientId, {
        notes: variables.body.notes
      });
    },
    onError: (_error, variables, context) => {
      rollbackPatient(
        queryClient,
        variables.patientId,
        context as PatientOptimisticContext
      );
    },
    onSuccess: () => {
      options.onClose();
    }
  });

  const handleClose = () => {
    options.onClose();
    setTimeout(() => form.reset({ notes: options.currentNotes }), 300);
  };

  const onSubmit = form.handleSubmit(async (values) => {
    try {
      await updatePatientMutation.mutateAsync({
        patientId: options.patientId,
        body: {
          notes: values.notes
        }
      });
    } catch (error) {
      handleApiError(error);
    }
  });

  return {
    form,
    onSubmit,
    handleClose,
    isSubmitting: updatePatientMutation.isPending
  };
}
