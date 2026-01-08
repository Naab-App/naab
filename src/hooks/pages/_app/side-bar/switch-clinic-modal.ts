import { useState } from 'react';

import { clinics } from '@/api/clinics';
import { useSwitchClinicModalStore } from '@/stores/switch-clinic-modal';
import { clearQueryCacheExceptAuth } from '@/utils/common';
import { handleApiError } from '@/utils/common/handle-api-error';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';

export type SwitchClinicModalHook = ReturnType<typeof useSwitchClinicModal>;

export function useSwitchClinicModal() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const isOpen = useSwitchClinicModalStore((state) => state.isOpen);
  const storeOpen = useSwitchClinicModalStore((state) => state.open);
  const storeClose = useSwitchClinicModalStore((state) => state.close);
  const [selectedClinicId, setSelectedClinicId] = useState<string | null>(null);

  const getClinics = clinics.useGetClinics();
  const getActiveClinic = clinics.useGetActiveClinic();
  const switchClinic = clinics.useSwitchClinic();

  const activeClinicId = getActiveClinic.data?.id ?? null;

  const openModal = () => {
    setSelectedClinicId(activeClinicId);
    storeOpen();
  };

  const closeModal = () => {
    storeClose();
    setSelectedClinicId(null);
  };

  const handleSelect = (clinicId: string) => {
    setSelectedClinicId(clinicId);
  };

  const handleSwitch = () => {
    if (!selectedClinicId || selectedClinicId === activeClinicId) {
      return;
    }

    switchClinic.mutate(
      { organizationId: selectedClinicId },
      {
        onSuccess: () => {
          closeModal();
          void (async () => {
            await clearQueryCacheExceptAuth(queryClient);
            router.clearCache();
            await router.invalidate({ sync: true, forcePending: true });
          })();
        },
        onError: (error) => {
          handleApiError(error);
        }
      }
    );
  };

  const handleCreateClinic = () => {
    closeModal();
    router.navigate({ to: '/create-clinic' });
  };

  const clinicsList =
    getClinics.data?.map((clinic) => ({
      id: clinic.id,
      name: clinic.name,
      slug: clinic.slug
    })) ?? [];

  const canSwitch =
    selectedClinicId !== null &&
    selectedClinicId !== activeClinicId &&
    !switchClinic.isPending;

  return {
    isOpen,
    openModal,
    closeModal,
    selectedClinicId,
    activeClinicId,
    handleSelect,
    handleSwitch,
    handleCreateClinic,
    clinics: clinicsList,
    activeClinic: getActiveClinic.data,
    isLoading: getClinics.isLoading,
    isSwitching: switchClinic.isPending,
    canSwitch
  };
}

