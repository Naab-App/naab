import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '@/api';
import type { EligibleOwner } from '@/api/clinics/types';
import {
  TWO_FACTOR_OTP_LENGTH,
  type VerifyOtpFormSchema,
  createVerifyOtpFormSchema
} from '@/schemas/pages/_auth/verify-otp';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { z } from 'zod';
import { canAutoFocus } from '@/utils/common/can-auto-focus';
import { handleApiError } from '@/utils/common/handle-api-error';

const RESEND_COOLDOWN_MS = 60_000;

export type TransferOwnershipStep = 'select' | 'password' | 'verify';

const createPasswordSchema = (t: (key: string) => string) =>
  z.object({
    password: z.string().refine((val) => val.trim().length > 0, {
      message: t('settings.clinic.transferOwnership.passwordRequired')
    })
  });

type PasswordFormSchema = z.infer<ReturnType<typeof createPasswordSchema>>;

export type TransferOwnershipDialogHook = ReturnType<
  typeof useTransferOwnershipDialog
>;

export function useTransferOwnershipDialog() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);

  const otpFormSchema = useMemo(
    () => createVerifyOtpFormSchema(t, TWO_FACTOR_OTP_LENGTH),
    [t]
  );
  const passwordFormSchema = useMemo(() => createPasswordSchema(t), [t]);

  const [step, setStep] = useState<TransferOwnershipStep>('select');
  const [selectedOwnerId, setSelectedOwnerId] = useState<string | null>(null);
  const [isSendingCode, setIsSendingCode] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [resendAvailableAt, setResendAvailableAt] = useState<Date | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const passwordInputRef = useRef<HTMLInputElement | null>(null);

  const eligibleOwnersQuery = api.clinics.hooks.useGetEligibleOwners({
    enabled: isOpen
  });
  const requestOtpMutation = api.clinics.hooks.useRequestTransferOtp();
  const confirmTransferMutation = api.clinics.hooks.useConfirmTransfer();

  const eligibleOwners = eligibleOwnersQuery.data?.owners ?? [];
  const selectedOwner = eligibleOwners.find(
    (o: EligibleOwner) => o.userId === selectedOwnerId
  );

  const otpForm = useForm<VerifyOtpFormSchema>({
    defaultValues: { code: '' },
    resolver: zodResolver(otpFormSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const passwordForm = useForm<PasswordFormSchema>({
    defaultValues: { password: '' },
    resolver: zodResolver(passwordFormSchema),
    mode: 'onSubmit',
    reValidateMode: 'onChange'
  });

  const code = useWatch({ control: otpForm.control, name: 'code' }) ?? '';
  const isOtpComplete = code.length === TWO_FACTOR_OTP_LENGTH;
  const isResendCooldownActive = Boolean(resendAvailableAt);

  useEffect(() => {
    if (!isOpen) return;

    setStep('select');
    setSelectedOwnerId(null);
    otpForm.reset({ code: '' });
    passwordForm.reset({ password: '' });
    setResendAvailableAt(null);
    setIsSendingCode(false);
    setIsVerifying(false);
  }, [isOpen, otpForm, passwordForm]);

  useEffect(() => {
    if (step === 'password' && canAutoFocus()) {
      const timeoutId = setTimeout(() => {
        passwordInputRef.current?.focus();
      }, 100);

      return () => clearTimeout(timeoutId);
    }
  }, [step]);

  useEffect(() => {
    if (!isVerifying && step === 'verify' && canAutoFocus()) {
      const handleClick = () => {
        inputRef.current?.focus();
      };
      document.addEventListener('click', handleClick);

      return () => {
        document.removeEventListener('click', handleClick);
      };
    }
  }, [isVerifying, step]);

  useEffect(() => {
    if (!resendAvailableAt) {
      return;
    }
    const msRemaining = resendAvailableAt.getTime() - Date.now();
    if (msRemaining <= 0) {
      setResendAvailableAt(null);

      return;
    }
    const timeoutId = window.setTimeout(() => {
      setResendAvailableAt(null);
    }, msRemaining + 1000);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [resendAvailableAt]);

  const openDialog = useCallback(() => {
    setIsOpen(true);
  }, []);

  const closeDialog = useCallback(() => {
    setIsOpen(false);
  }, []);

  const sendOtp = useCallback(
    (password: string) => {
      if (!selectedOwnerId) return;

      setIsSendingCode(true);
      requestOtpMutation.mutate(
        { newOwnerId: selectedOwnerId, password },
        {
          onSuccess: () => {
            setStep('verify');
            const nextAvailableAt = Date.now() + RESEND_COOLDOWN_MS;
            setResendAvailableAt(new Date(nextAvailableAt));
            setIsSendingCode(false);
          },
          onError: (error) => {
            handleApiError(error);
            setIsSendingCode(false);
          }
        }
      );
    },
    [selectedOwnerId, requestOtpMutation]
  );

  const onPasswordSubmit = passwordForm.handleSubmit((values) => {
    sendOtp(values.password);
  });

  const onResend = useCallback(() => {
    const password = passwordForm.getValues('password');
    if (!password || !selectedOwnerId) return;

    setIsSendingCode(true);
    requestOtpMutation.mutate(
      { newOwnerId: selectedOwnerId, password },
      {
        onSuccess: () => {
          const nextAvailableAt = Date.now() + RESEND_COOLDOWN_MS;
          setResendAvailableAt(new Date(nextAvailableAt));
          setIsSendingCode(false);
        },
        onError: (error) => {
          handleApiError(error);
          setIsSendingCode(false);
        }
      }
    );
  }, [passwordForm, selectedOwnerId, requestOtpMutation]);

  const verifyOtp = useCallback(
    (otp: string) => {
      setIsVerifying(true);
      closeDialog();
      confirmTransferMutation.mutate(
        { otp },
        {
          onSuccess: () => {
            toast.success(t('settings.clinic.transferOwnership.success'));
            queryClient.invalidateQueries({
              queryKey: api.clinics.keys.all
            });
            queryClient.invalidateQueries({
              queryKey: api.auth.keys.getSession
            });
          },
          onError: (error) => {
            handleApiError(error);
            setIsVerifying(false);
          }
        }
      );
    },
    [closeDialog, confirmTransferMutation, queryClient, t]
  );

  const onOtpSubmit = otpForm.handleSubmit((values) => {
    verifyOtp(values.code);
  });

  const handleClose = useCallback(() => {
    if (isSendingCode || isVerifying) {
      return;
    }
    closeDialog();
  }, [closeDialog, isSendingCode, isVerifying]);

  return {
    isOpen,
    step,
    setStep,
    eligibleOwners,
    selectedOwnerId,
    setSelectedOwnerId,
    selectedOwner,
    otpForm,
    passwordForm,
    isSendingCode,
    isVerifying,
    isOtpComplete,
    isResendCooldownActive,
    resendAvailableAt,
    inputRef,
    passwordInputRef,
    otpLength: TWO_FACTOR_OTP_LENGTH,
    openDialog,
    closeDialog,
    onPasswordSubmit,
    onResend,
    onOtpSubmit,
    handleClose
  };
}
