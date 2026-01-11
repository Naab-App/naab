import { useEffect, useMemo, useRef, useState } from 'react';

import { clinics } from '@/api/clinics';
import { authClient } from '@/lib/auth-client';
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
import { clearQueryCacheExceptAuth } from '@/utils/common';
import { handleApiError } from '@/utils/common/handle-api-error';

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
  const session = authClient.useSession();
  const createClinicMutation = clinics.useCreateClinic();
  const userInvitations = clinics.useListUserInvitations();
  const [isNavigating, setIsNavigating] = useState(false);

  const formSchema = useMemo(() => createClinicFormSchema(t), [t]);

  const form = useForm<CreateClinicFormSchema>({
    defaultValues: FORM_DEFAULT_VALUES,
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const inputRef = useRef<HTMLInputElement | null>(null);

  // Check for pending invitation from session storage (redirected from accept-invitation page)
  // Also check if user has any pending invitations they can accept instead of creating a new clinic
  useEffect(() => {
    const pendingId = sessionStorage.getItem('pendingInvitationId');
    if (pendingId) {
      sessionStorage.removeItem('pendingInvitationId');
      router.navigate({ to: `/accept-invitation/${pendingId}`, replace: true });
      return;
    }

    // If user has pending invitations, redirect to select-clinic to show them
    const pendingInvitations = userInvitations.data?.filter(
      (inv) => inv.status === 'pending'
    );
    if (pendingInvitations && pendingInvitations.length > 0) {
      router.navigate({ to: '/select-clinic', replace: true });
    }
  }, [router, userInvitations.data]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const onSubmit = form.handleSubmit((values) => {
    const slug = generateSlug(values.clinicName) || `clinic-${Date.now()}`;

    createClinicMutation.mutate(
      { name: values.clinicName, slug },
      {
        onSuccess: async () => {
          await clearQueryCacheExceptAuth(queryClient);
          router.clearCache();
          // Keep loading state until navigation completes for better UX
          setIsNavigating(true);
          router.navigate({ to: '/dashboard', replace: true });
        },
        onError: (error) => {
          handleApiError(error, { endpoint: '/api/auth/organization/create' });
        }
      }
    );
  });

  const clinicName =
    useWatch({ control: form.control, name: 'clinicName' }) || '';

  // Combined loading state: show loading during mutation OR during navigation
  const isLoading = createClinicMutation.isPending || isNavigating;

  const isValid = form.formState.isValid && clinicName.length > 0 && !isLoading;

  const profile = {
    name: session.data?.user?.name || '',
    title: ''
  };

  return {
    form,
    onSubmit,
    inputRef,
    isValid,
    isLoading,
    profile
  };
}
