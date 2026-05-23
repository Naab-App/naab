import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState
} from 'react';
import { executeConvexClinicSwitch } from '@/lib/convex/clinic-switch';
import { clinics as clinicHooks } from '@/lib/convex/data/clinics';
import { handleError } from '@/lib/errors';
import type { CreateClinicFormSchema } from '@/schemas/pages/_auth/create-clinic';
import { createClinicFormSchema } from '@/schemas/pages/_auth/create-clinic';
import { useRouter } from '@tanstack/react-router';
import { useWatch } from 'react-hook-form';
import { FORM_DEFAULT_VALUES } from '@/constants/pages/_auth/create-clinic';
import { useCreateClinicAutoRedirect } from '@/hooks/pages/_auth/create-clinic-auto-redirect';
import { useAuthForm } from '@/hooks/pages/_auth/use-auth-form';
import { useStableSessionProfile } from '@/hooks/pages/_auth/use-stable-session-profile';
import { focusAutoFocusTarget } from '@/utils/common/can-auto-focus';
import { generateClinicSlug } from '@/utils/common/generate-clinic-slug';

export type CreateClinicHook = ReturnType<typeof useCreateClinic>;

export function useCreateClinic() {
  const router = useRouter();
  const stableSessionProfile = useStableSessionProfile();
  const createClinic = clinicHooks.useCreateClinic();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fallbackSlugId = useId();
  const form = useAuthForm<CreateClinicFormSchema>({
    createSchema: createClinicFormSchema,
    defaultValues: FORM_DEFAULT_VALUES
  });
  const inputRef = useRef<HTMLInputElement | null>(null);
  const clinicsQuery = clinicHooks.useGetClinics();
  const hadExistingClinicsBeforeSubmitRef = useRef(false);
  const clinics = clinicsQuery.data ?? [];
  const isClinicsDataReady =
    clinicsQuery.data !== undefined && !clinicsQuery.isFetching;
  const clinicsCount = clinics.length;
  const hasExistingClinics = clinicsCount > 0;
  const hasActiveClinics = clinics.some((clinic) => clinic.status === 'active');
  const hasPendingInvitations = clinics.some(
    (clinic) => clinic.status === 'pending'
  );
  const isCreatingFirstClinic =
    isSubmitting && !hadExistingClinicsBeforeSubmitRef.current;
  const canGoToSelectClinic = hasExistingClinics && !isCreatingFirstClinic;
  const { isNavigating, setIsNavigating } = useCreateClinicAutoRedirect({
    router,
    isClinicsDataReady,
    hasActiveClinics,
    hasPendingInvitations,
    isSubmitting
  });

  useEffect(() => {
    focusAutoFocusTarget(inputRef.current);
  }, []);

  const handleGoToSelectClinic = useCallback(() => {
    void router.navigate({ to: '/select-clinic' });
  }, [router]);

  const onSubmit = form.handleSubmit(async (values) => {
    const generatedSlug = generateClinicSlug(values.clinicName);
    const slug = generatedSlug || `clinic-${fallbackSlugId.replace(/:/g, '')}`;

    hadExistingClinicsBeforeSubmitRef.current = hasExistingClinics;
    setIsSubmitting(true);
    try {
      const createdClinic = await createClinic.mutateAsync({
        name: values.clinicName,
        slug
      });
      setIsNavigating(true);
      await executeConvexClinicSwitch({
        router,
        activeClinic: createdClinic.activeClinic
      });
      await router.navigate({ to: '/', replace: true });
    } catch (error) {
      setIsSubmitting(false);
      setIsNavigating(false);
      handleError(error, {
        form,
        fieldMap: {
          slug: 'clinicName'
        }
      });
    }
  });

  const clinicName =
    useWatch({ control: form.control, name: 'clinicName' }) || '';
  const isLoading = isSubmitting || isNavigating;
  const isValid = form.formState.isValid && clinicName.length > 0 && !isLoading;

  return {
    form,
    onSubmit,
    inputRef,
    isValid,
    isLoading,
    profile: {
      name: stableSessionProfile.name,
      email: stableSessionProfile.email
    },
    clinicsCount,
    canGoToSelectClinic,
    handleGoToSelectClinic
  };
}
