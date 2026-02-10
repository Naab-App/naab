import { useEffect, useId, useMemo, useRef, useState } from 'react';

import { useForm } from '@tanstack/react-form';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { useStore } from '@tanstack/react-store';
import { useTranslation } from 'react-i18next';

import { api } from '@/api';
import { FORM_DEFAULT_VALUES } from '@/constants/pages/_auth/create-clinic';
import { useSession } from '@/hooks/common/use-session';
import {
  type CreateClinicFormSchema,
  createClinicFormSchema
} from '@/schemas/pages/_auth/create-clinic';
import { clearQueryCacheExceptAuth } from '@/utils/common';
import { handleFormApiError } from '@/utils/common/handle-api-error';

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
  const session = useSession();
  const createClinicMutation = api.clinics.hooks.useCreateClinic();
  const [isNavigating, setIsNavigating] = useState(false);
  const fallbackSlugId = useId();

  const formSchema = useMemo(() => createClinicFormSchema(t), [t]);

  const form = useForm({
    defaultValues: FORM_DEFAULT_VALUES as CreateClinicFormSchema,
    validators: {
      onSubmit: formSchema
    },
    onSubmit: async ({ value }) => {
      const generatedSlug = generateSlug(value.clinicName);
      const slug =
        generatedSlug || `clinic-${fallbackSlugId.replace(/:/g, '')}`;

      try {
        await createClinicMutation.mutateAsync({
          name: value.clinicName,
          slug
        });
        await clearQueryCacheExceptAuth(queryClient);
        router.clearCache();
        setIsNavigating(true);
        router.navigate({ to: '/dashboard', replace: true });
      } catch (error) {
        return handleFormApiError(error);
      }
    }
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

  const clinicName = useStore(form.store, (s) => s.values.clinicName) || '';

  const isLoading = createClinicMutation.isPending || isNavigating;

  const isValid = clinicName.length > 0 && !isLoading;

  const profile = {
    name: session.data?.user?.name || '',
    title: ''
  };

  return {
    form,
    inputRef,
    isValid,
    isLoading,
    profile,
    canGoToSelectClinic,
    handleGoToSelectClinic
  };
}
