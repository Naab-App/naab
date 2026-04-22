import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { handleConvexError } from '@/lib/convex/errors';
import { executeConvexClinicSwitch } from '@/lib/convex/clinic-switch';
import { useConvexAuthedQuerySkip } from '@/lib/convex/use-authed-query-skip';
import {
  type CreateClinicFormSchema,
  createClinicFormSchema
} from '@/schemas/pages/_auth/create-clinic';
import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from '@tanstack/react-router';
import { useQueryClient } from '@/lib/react-query-compat';
import { useMutation, useQuery } from 'convex/react';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { FORM_DEFAULT_VALUES } from '@/constants/pages/_auth/create-clinic';
import { canAutoFocus } from '@/utils/common/can-auto-focus';

function useStableSessionProfile() {
  const currentUser = useQuery(convexApi.users.getCurrentUser, {});
  const nameRef = useRef(currentUser?.name ?? '');

  if (currentUser?.name) {
    nameRef.current = currentUser.name;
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
  const createClinic = useMutation(convexApi.clinics.create);
  const [isNavigating, setIsNavigating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const fallbackSlugId = useId();

  const formSchema = useMemo(() => createClinicFormSchema(t), [t]);

  const form = useForm<CreateClinicFormSchema>({
    defaultValues: FORM_DEFAULT_VALUES,
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const inputRef = useRef<HTMLInputElement | null>(null);
  const convexAuthedQuerySkip = useConvexAuthedQuerySkip();

  const clinics =
    useQuery(
      convexApi.clinics.listForSelection,
      convexAuthedQuerySkip ? 'skip' : {}
    ) ?? [];
  const clinicsCount = clinics.length;
  const hasExistingClinics = clinicsCount > 0;
  const canGoToSelectClinic =
    hasExistingClinics && !isNavigating && !isSubmitting;

  useEffect(() => {
    if (!canAutoFocus()) {
      return;
    }

    inputRef.current?.focus();
  }, []);

  const onSubmit = form.handleSubmit(async (values) => {
    const generatedSlug = generateSlug(values.clinicName);
    const slug = generatedSlug || `clinic-${fallbackSlugId.replace(/:/g, '')}`;

    setIsSubmitting(true);
    try {
      await createClinic({ name: values.clinicName, slug });
      setIsNavigating(true);
      await executeConvexClinicSwitch({ queryClient, router });
      await router.navigate({ to: '/dashboard', replace: true });
    } catch (error) {
      setIsSubmitting(false);
      setIsNavigating(false);
      handleConvexError(error, {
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
    title: ''
  };

  return {
    form,
    onSubmit,
    inputRef,
    isValid,
    isLoading,
    profile,
    clinicsCount,
    canGoToSelectClinic
  };
}
