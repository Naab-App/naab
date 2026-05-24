import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState
} from 'react';
import { executeConvexClinicSwitch } from '@/lib/convex/clinic-switch';
import { auth as authHooks } from '@/lib/convex/data/auth';
import { clinics as clinicHooks } from '@/lib/convex/data/clinics';
import { handleError } from '@/lib/errors';
import {
  type CreateClinicFormSchema,
  createClinicFormSchema
} from '@/schemas/pages/_auth/create-clinic';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from '@tanstack/react-router';
import { useWatch } from 'react-hook-form';
import { useAppForm } from '@/hooks/common/app-form';
import { useTranslation } from 'react-i18next';
import { FORM_DEFAULT_VALUES } from '@/constants/pages/_auth/create-clinic';
import { focusAutoFocusTarget } from '@/utils/common/can-auto-focus';

function useStableSessionProfile() {
  const currentUser = authHooks.useGetCurrentUser().data;
  const nameRef = useRef(currentUser?.name ?? '');
  const emailRef = useRef(currentUser?.email ?? '');

  if (currentUser?.name) {
    nameRef.current = currentUser.name;
  }

  if (currentUser?.email) {
    emailRef.current = currentUser.email;
  }

  return { name: nameRef.current, email: emailRef.current };
}

export type CreateClinicHook = ReturnType<typeof useCreateClinic>;

function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[\s_]+/g, '-')
    .replace(/[^\w\u0600-\u06FF-]/g, '')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function useCreateClinic() {
  const { t } = useTranslation();
  const router = useRouter();
  const stableSessionProfile = useStableSessionProfile();
  const createClinic = clinicHooks.useCreateClinic();
  const [isNavigating, setIsNavigating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fallbackSlugId = useId();

  const formSchema = useMemo(() => createClinicFormSchema(t), [t]);

  const form = useAppForm<CreateClinicFormSchema>({
    defaultValues: FORM_DEFAULT_VALUES,
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const inputRef = useRef<HTMLInputElement | null>(null);
  const mergeClinicNameInputRef = useCallback(
    (fieldRef: (element: HTMLInputElement | null) => void) => {
      return (element: HTMLInputElement | null) => {
        inputRef.current = element;
        fieldRef(element);
      };
    },
    []
  );
  const clinicsQuery = clinicHooks.useGetClinics();
  const hasSeenLoadedClinicListRef = useRef(false);
  const previousHasPendingInvitationsRef = useRef(false);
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
  const shouldGoToSelectClinic =
    !hasActiveClinics &&
    hasPendingInvitations &&
    !isNavigating &&
    !isSubmitting;
  const isCreatingFirstClinic =
    isSubmitting && !hadExistingClinicsBeforeSubmitRef.current;
  const canGoToSelectClinic = hasExistingClinics && !isCreatingFirstClinic;

  useEffect(() => {
    focusAutoFocusTarget(inputRef.current);
  }, []);

  useEffect(() => {
    if (!isClinicsDataReady) {
      return;
    }

    const hasSeenLoadedClinicList = hasSeenLoadedClinicListRef.current;
    const hadPendingInvitations = previousHasPendingInvitationsRef.current;

    hasSeenLoadedClinicListRef.current = true;
    previousHasPendingInvitationsRef.current = hasPendingInvitations;

    if (
      !hasSeenLoadedClinicList ||
      hadPendingInvitations ||
      !shouldGoToSelectClinic
    ) {
      return;
    }

    let isCancelled = false;

    setIsNavigating(true);
    void router.navigate({ to: '/select-clinic', replace: true }).catch(() => {
      if (!isCancelled) {
        setIsNavigating(false);
      }
    });

    return () => {
      isCancelled = true;
    };
  }, [
    hasPendingInvitations,
    isClinicsDataReady,
    router,
    shouldGoToSelectClinic
  ]);

  const handleGoToSelectClinic = useCallback(() => {
    void router.navigate({ to: '/select-clinic' });
  }, [router]);

  const onSubmit = form.handleSubmit(async (values) => {
    const generatedSlug = generateSlug(values.clinicName);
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

  const profile = {
    name: stableSessionProfile.name,
    email: stableSessionProfile.email
  };

  return {
    form,
    onSubmit,
    inputRef,
    mergeClinicNameInputRef,
    isValid,
    isLoading,
    profile,
    clinicsCount,
    canGoToSelectClinic,
    handleGoToSelectClinic
  };
}
