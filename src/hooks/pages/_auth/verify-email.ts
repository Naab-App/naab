import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { authKeys } from '@/api/auth';
import { apiClient } from '@/api/openapi-instance';
import { users } from '@/api/users';
import { authClient } from '@/lib/auth-client';
import { FORM_DEFAULT_VALUES } from '@/constants/pages/_auth/verify-email';
import {
  OTP_LENGTH,
  type VerifyEmailFormSchema,
  formSchema
} from '@/schemas/pages/_auth/verify-email';
import { handleApiError } from '@/utils/common/handle-api-error';
import {
  clearPendingEmailVerification,
  getPendingEmailVerification,
  updatePendingEmailVerification
} from '@/utils/common/pending-email-verification';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { useForm, useWatch } from 'react-hook-form';

const RESEND_COOLDOWN_MS = 60_000;

const getCallbackUrl = () => {
  if (typeof window === 'undefined') {
    return undefined;
  }

  return `${window.location.origin}/verify-email`;
};

const getSearchParams = () => {
  if (typeof window === 'undefined') {
    return null;
  }

  return new URLSearchParams(window.location.search);
};

export type VerifyEmailHook = ReturnType<typeof useVerifyEmail>;

export function useVerifyEmail() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const session = authClient.useSession();
  const sendVerificationEmail = users.useSendVerificationEmail();

  const [isVerifying, setIsVerifying] = useState(false);
  const [pendingEmail, setPendingEmail] = useState(() => {
    const stored = getPendingEmailVerification();
    return stored?.email ?? null;
  });
  const [resendAvailableAt, setResendAvailableAt] = useState<Date | null>(() => {
    const stored = getPendingEmailVerification();
    return stored?.resendAvailableAt ? new Date(stored.resendAvailableAt) : null;
  });
  const autoVerifyRef = useRef(false);

  const form = useForm<VerifyEmailFormSchema>({
    defaultValues: FORM_DEFAULT_VALUES,
    resolver: zodResolver(formSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const code = useWatch({ control: form.control, name: 'code' }) ?? '';
  const isOtpComplete = code.length === OTP_LENGTH;

  const { tokenFromUrl, emailFromUrl } = useMemo(() => {
    const params = getSearchParams();
    return {
      tokenFromUrl: params?.get('token') ?? null,
      emailFromUrl: params?.get('email') ?? null
    };
  }, []);

  useEffect(() => {
    if (!emailFromUrl || emailFromUrl === pendingEmail) {
      return;
    }

    updatePendingEmailVerification({ email: emailFromUrl });
    setPendingEmail(emailFromUrl);
  }, [emailFromUrl, pendingEmail, updatePendingEmailVerification]);

  useEffect(() => {
    if (!resendAvailableAt) {
      return;
    }

    const msRemaining = resendAvailableAt.getTime() - Date.now();
    if (msRemaining <= 0) {
      setResendAvailableAt(null);
      updatePendingEmailVerification({ resendAvailableAt: undefined });
      return;
    }

    const timeoutId = window.setTimeout(() => {
      setResendAvailableAt(null);
      updatePendingEmailVerification({ resendAvailableAt: undefined });
    }, msRemaining + 1000);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [resendAvailableAt, updatePendingEmailVerification]);

  const email = session.data?.user?.email ?? pendingEmail;
  const hasEmail = Boolean(email);
  const isResendCooldownActive = Boolean(resendAvailableAt);

  const verifyToken = useCallback(
    async (token: string) => {
      setIsVerifying(true);
      try {
        const response = await apiClient.GET('/api/auth/verify-email', {
          params: {
            query: {
              token,
              callbackURL: getCallbackUrl()
            }
          }
        });

        if (!response.data || response.data.status === false) {
          throw new Error('Invalid token');
        }

        clearPendingEmailVerification();
        setPendingEmail(null);
        setResendAvailableAt(null);

        await queryClient.invalidateQueries({ queryKey: authKeys.getSession });
        const sessionPayload = await authClient.getSession();

        if (sessionPayload?.data) {
          router.navigate({ to: '/dashboard', replace: true });
        } else {
          router.navigate({ to: '/sign-in', replace: true });
        }
      } catch (error) {
        handleApiError(error);
      } finally {
        setIsVerifying(false);
      }
    },
    [queryClient, router]
  );

  useEffect(() => {
    if (!tokenFromUrl || autoVerifyRef.current) {
      return;
    }

    autoVerifyRef.current = true;
    void verifyToken(tokenFromUrl);
  }, [tokenFromUrl, verifyToken]);

  const onSubmit = form.handleSubmit(async (values) => {
    await verifyToken(values.code);
  });

  const onResend = async () => {
    if (!email) {
      return;
    }

    try {
      await sendVerificationEmail.mutateAsync({
        email,
        callbackURL: getCallbackUrl()
      });

      const nextAvailableAt = Date.now() + RESEND_COOLDOWN_MS;
      setResendAvailableAt(new Date(nextAvailableAt));
      updatePendingEmailVerification({
        email,
        resendAvailableAt: nextAvailableAt
      });
      setPendingEmail(email);
    } catch (error) {
      handleApiError(error);
    }
  };

  return {
    form,
    onSubmit,
    otpLength: OTP_LENGTH,
    inputRef,
    isOtpComplete,
    isVerifying,
    isResending: sendVerificationEmail.isPending,
    onResend,
    resendAvailableAt,
    hasEmail,
    isResendCooldownActive,
    email
  };
}
