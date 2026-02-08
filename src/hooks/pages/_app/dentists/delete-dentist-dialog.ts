import { useRef, useState } from 'react';

import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { api } from '@/api';
import type { AppointmentListResponse } from '@/api/appointments';
import { appointmentsKeys } from '@/api/appointments/keys';

interface DeleteDentistDialogData {
  id: string;
  name: string;
}

export type UseDeleteDentistDialogHook = ReturnType<
  typeof useDeleteDentistDialog
>;

export function useDeleteDentistDialog() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedDentist, setSelectedDentist] =
    useState<DeleteDentistDialogData | null>(null);
  const savedAppointmentCacheRef = useRef<Map<string, AppointmentListResponse>>(
    new Map()
  );

  const deleteDentistMutation = api.dentists.hooks.useDeleteDentist({
    onMutate: () => {
      if (!selectedDentist) return undefined;

      const allListQueries =
        queryClient.getQueriesData<AppointmentListResponse>({
          queryKey: appointmentsKeys.lists()
        });

      savedAppointmentCacheRef.current = new Map(
        allListQueries
          .filter(([, data]) => data !== undefined)
          .map(([key, data]) => [
            JSON.stringify(key),
            data as AppointmentListResponse
          ])
      );

      const now = Date.now();
      queryClient.setQueriesData<AppointmentListResponse>(
        { queryKey: appointmentsKeys.lists() },
        (old) => {
          if (!old) return old;
          const filtered = old.data.filter((item) => {
            if (item.dentistId !== selectedDentist.id) return true;
            return new Date(item.startTime).getTime() <= now;
          });
          return {
            ...old,
            data: filtered,
            meta: { ...old.meta, total: filtered.length }
          };
        }
      );

      return undefined;
    },
    onSuccess: () => {
      savedAppointmentCacheRef.current.clear();
      toast.success(t('dentists.deleteDialog.success'));
      closeDialog(true);
    },
    onError: () => {
      if (savedAppointmentCacheRef.current.size > 0) {
        savedAppointmentCacheRef.current.forEach((data, keyStr) => {
          const key = JSON.parse(keyStr) as readonly unknown[];
          queryClient.setQueryData(key, data);
        });
        savedAppointmentCacheRef.current.clear();
      }
      toast.error(t('dentists.deleteDialog.error'));
    },
    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: appointmentsKeys.lists()
      });
    }
  });

  const openDialog = (dentist: DeleteDentistDialogData) => {
    setSelectedDentist(dentist);
    setIsOpen(true);
  };

  const closeDialog = (force = false) => {
    if (!force && deleteDentistMutation.isPending) {
      return;
    }
    setIsOpen(false);
    setTimeout(() => {
      setSelectedDentist(null);
    }, 300);
  };

  const confirmDelete = () => {
    if (!selectedDentist) {
      return;
    }
    deleteDentistMutation.mutate(selectedDentist.id);
  };

  return {
    isOpen,
    isDeleting: deleteDentistMutation.isPending,
    dentistName: selectedDentist?.name ?? '',
    openDialog,
    closeDialog,
    confirmDelete
  };
}
