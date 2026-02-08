import { useCallback, useRef, useState } from 'react';

import { useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

import { api } from '@/api';
import type { AppointmentListResponse } from '@/api/appointments';
import { appointmentsKeys } from '@/api/appointments/keys';

interface TogglePatientData {
  id: string;
  name: string;
  isActive: boolean;
}

export type UseTogglePatientStatusDialogHook = ReturnType<
  typeof useTogglePatientStatusDialog
>;

export function useTogglePatientStatusDialog() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedPatient, setSelectedPatient] =
    useState<TogglePatientData | null>(null);
  const savedAppointmentCacheRef = useRef<Map<string, AppointmentListResponse>>(
    new Map()
  );

  const isDeactivating = selectedPatient?.isActive ?? true;

  const archivePatientMutation = api.patients.hooks.useDeletePatient({
    onMutate: () => {
      if (!selectedPatient) return undefined;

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
            if (item.patientId !== selectedPatient.id) return true;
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
      const messageKey = isDeactivating
        ? 'patients.deactivate.success'
        : 'patients.activate.success';
      toast.success(t(messageKey));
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
      const messageKey = isDeactivating
        ? 'patients.deactivate.error'
        : 'patients.activate.error';
      toast.error(t(messageKey));
    },
    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: appointmentsKeys.lists()
      });
    }
  });
  const restorePatientMutation = api.patients.hooks.useRestorePatient({
    onSuccess: () => {
      const messageKey = isDeactivating
        ? 'patients.deactivate.success'
        : 'patients.activate.success';
      toast.success(t(messageKey));
      closeDialog(true);
    },
    onError: () => {
      const messageKey = isDeactivating
        ? 'patients.deactivate.error'
        : 'patients.activate.error';
      toast.error(t(messageKey));
    },
    onSettled: () => {
      queryClient.invalidateQueries({
        queryKey: appointmentsKeys.lists()
      });
    }
  });

  const openDialog = useCallback((patient: TogglePatientData) => {
    setSelectedPatient(patient);
    setIsOpen(true);
  }, []);

  const closeDialog = useCallback(
    (force = false) => {
      if (
        !force &&
        (archivePatientMutation.isPending || restorePatientMutation.isPending)
      ) {
        return;
      }
      setIsOpen(false);
      setTimeout(() => {
        setSelectedPatient(null);
      }, 300);
    },
    [archivePatientMutation.isPending, restorePatientMutation.isPending]
  );

  const confirmToggle = useCallback(() => {
    if (!selectedPatient) {
      return;
    }
    if (selectedPatient.isActive) {
      archivePatientMutation.mutate(selectedPatient.id);
      return;
    }

    restorePatientMutation.mutate(selectedPatient.id);
  }, [selectedPatient, archivePatientMutation, restorePatientMutation]);

  return {
    isOpen,
    isLoading: archivePatientMutation.isPending || restorePatientMutation.isPending,
    isDeactivating,
    patientName: selectedPatient?.name ?? '',
    openDialog,
    closeDialog,
    confirmToggle
  };
}
