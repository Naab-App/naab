import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { api } from '@/api';
import { executeClinicSwitch } from '@/api/clinics/switch-runtime';
import {
  type CreateClinicFormSchema,
  createClinicFormSchema
} from '@/schemas/pages/_auth/create-clinic';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { FORM_DEFAULT_VALUES } from '@/constants/pages/_auth/create-clinic';
import { useSession } from '@/hooks/common/use-session';
import { useDialogsStore } from '@/stores/dialogs/store';
import { clearQueryCacheExceptAuth } from '@/utils/common/clear-query-cache-except-auth';
import {
  handleApiError,
  handleFormApiError
} from '@/utils/common/handle-api-error';

function useStableSessionProfile() {
  const session = useSession();
  const nameRef = useRef(session.data?.user?.name ?? '');

  if (session.data?.user?.name) {
    nameRef.current = session.data.user.name;
  }

  return { name: nameRef.current };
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
  const queryClient = useQueryClient();
  const stableSessionProfile = useStableSessionProfile();
  const closeDialog = useDialogsStore((state) => state.close);
  const createClinicMutation = api.clinics.hooks.useCreateClinic();
  const switchClinicMutation = api.clinics.hooks.useSwitchClinic();
  const [isNavigating, setIsNavigating] = useState(false);
  const fallbackSlugId = useId();

  const formSchema = useMemo(() => createClinicFormSchema(t), [t]);

  const form = useForm<CreateClinicFormSchema>({
    defaultValues: FORM_DEFAULT_VALUES,
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const inputRef = useRef<HTMLInputElement | null>(null);

  const getClinics = api.clinics.hooks.useGetClinics();
  const userInvitations = api.clinics.hooks.useListUserInvitations();

  useEffect(() => {
    const pendingId = sessionStorage.getItem('pendingInvitationId');
    if (pendingId) {
      sessionStorage.removeItem('pendingInvitationId');
      router.navigate({ to: `/accept-invitation/${pendingId}`, replace: true });
    }
  }, [router]);

  const hasExistingClinics = (getClinics.data?.length ?? 0) > 0;
  const hasPendingInvitations =
    (userInvitations.data?.filter((inv) => inv.status === 'pending').length ??
      0) > 0;
  const canGoToSelectClinic =
    (hasExistingClinics || hasPendingInvitations) && !isNavigating;

  const handleGoToSelectClinic = () => {
    router.navigate({ to: '/select-clinic' });
  };

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const onSubmit = form.handleSubmit((values) => {
    const generatedSlug = generateSlug(values.clinicName);
    const slug = generatedSlug || `clinic-${fallbackSlugId.replace(/:/g, '')}`;

    createClinicMutation.mutate(
      { name: values.clinicName, slug },
      {
        onSuccess: async (createdClinic) => {
          setIsNavigating(true);
          try {
            let createdClinicId =
              typeof createdClinic?.id === 'string' &&
              createdClinic.id.length > 0
                ? createdClinic.id
                : null;

            if (!createdClinicId) {
              const clinics = await api.clinics.functions.getClinics();
              const bySlug = clinics.find((clinic) => clinic.slug === slug);
              const byName = clinics.find(
                (clinic) => clinic.name === values.clinicName
              );
              createdClinicId = bySlug?.id ?? byName?.id ?? null;
            }

            if (!createdClinicId) {
              throw new Error('Failed to resolve newly created clinic id');
            }

            await switchClinicMutation.mutateAsync({
              organizationId: createdClinicId
            });
            await executeClinicSwitch({
              queryClient,
              router,
              skipRouterInvalidate: true
            });

            await clearQueryCacheExceptAuth(queryClient);
            router.clearCache();
            closeDialog('mobileSidebar');
            router.navigate({ to: '/dashboard', replace: true });
          } catch (error) {
            setIsNavigating(false);
            handleApiError(error);
            router.navigate({ to: '/select-clinic', replace: true });
          }
        },
        onError: (error) => {
          handleFormApiError(error, form);
        }
      }
    );
  });

  const clinicName =
    useWatch({ control: form.control, name: 'clinicName' }) || '';

  const isLoading = createClinicMutation.isPending || isNavigating;

  const isValid = form.formState.isValid && clinicName.length > 0 && !isLoading;

  const profile = {
    name: stableSessionProfile.name,
    title: ''
  };

  return {
    form,
    onSubmit,
    inputRef,
    isValid,
    isLoading,
    profile,
    canGoToSelectClinic,
    handleGoToSelectClinic
  };
}
