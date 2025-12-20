import { useState } from 'react';

import { clinics } from '@/api/clinics';
import { handleApiError } from '@/utils/common/handle-api-error';
import { useRouter } from '@tanstack/react-router';

export type SelectClinicHook = ReturnType<typeof useSelectClinic>;

export function useSelectClinic() {
  const router = useRouter();
  const [selectedClinicId, setSelectedClinicId] = useState<string | null>(null);

  const getClinics = clinics.useGetClinics();
  const switchClinic = clinics.useSwitchClinic();

  const handleSelect = (clinicId: string) => {
    setSelectedClinicId(clinicId);
  };

  const handleContinue = () => {
    if (!selectedClinicId) {
      return;
    }

    switchClinic.mutate(
      { organizationId: selectedClinicId },
      {
        onSuccess: () => {
          router.navigate({ to: '/dashboard', replace: true });
        },
        onError: (error) => {
          handleApiError(error);
        }
      }
    );
  };

  const clinicsList =
    getClinics.data?.map((clinic) => ({
      id: clinic.id,
      name: clinic.name,
      slug: clinic.slug
    })) ?? [];

  const canContinue = selectedClinicId !== null && !switchClinic.isPending;

  return {
    selectedClinicId,
    handleSelect,
    handleContinue,
    clinics: clinicsList,
    isLoading: getClinics.isLoading,
    isSwitching: switchClinic.isPending,
    canContinue
  };
}

