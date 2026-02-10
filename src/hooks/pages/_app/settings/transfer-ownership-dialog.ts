import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useForm } from '@tanstack/react-form';
import { useQueryClient } from '@tanstack/react-query';
import { useStore } from '@tanstack/react-store';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { z } from 'zod';

import { api } from '@/api';
import type { EligibleOwner } from '@/api/clinics/types';
import { useBreakpoint } from '@/hooks/common';
import {
  createVerifyOtpFormSchema,
  TWO_FACTOR_OTP_LENGTH,
  type VerifyOtpFormSchema
} from '@/schemas/pages/_auth/verify-otp';
import {
  handleApiError,
  handleFormApiError
} from '@/utils/common/handle-api-error';

const RESEND_COOLDOWN_MS = 60_000;

interface UseTransferOwnershipDialogProps {
  isOpen: boolean;
  onClose: () => void;
}

export type TransferOwnershipStep = 'select' | 'password' | 'verify';

const createPasswordSchema = (t: (key: string) => string) =>
  z.object({
    password: z
      .string()
      .min(1, t('settings.clinic.transferOwnership.passwordRequired'))
  });

type PasswordFormSchema = z.infer<ReturnType<typeof createPasswordSchema>>;

export type TransferOwnershipDialogHook = ReturnType<
  typeof useTransferOwnershipDialog
>;

export function useTransferOwnershipDialog(
  props: UseTransferOwnershipDialogProps
) {
  const { isOpen, onClose } = props;
  const { t } = useTranslation();
  const { isMobile, isTablet } = useBreakpoint();
  const shouldAutoFocus = !isMobile && !isTablet;
  const queryClient = useQueryClient();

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

  const otpForm = useForm({
    defaultValues: { code: '' } as VerifyOtpFormSchema,
    validators: {
      onSubmit: otpFormSchema
    },
    onSubmit: async ({ value }) => {
      return await verifyOtp(value.code);
    }
  });

  const passwordForm = useForm({
    defaultValues: { password: '' } as PasswordFormSchema,
    validators: {
      onSubmit: passwordFormSchema
    },
    onSubmit: async ({ value }) => {
      await sendOtp(value.password);
    }
  });

  const code = useStore(otpForm.store, (s) => s.values.code) ?? '';
  const isOtpComplete = code.length === TWO_FACTOR_OTP_LENGTH;
  const isResendCooldownActive = Boolean(resendAvailableAt);

  useEffect(() => {
    if (!isOpen) {
      setStep('select');
      setSelectedOwnerId(null);
      otpForm.update({ defaultValues: { code: '' } as VerifyOtpFormSchema });
      otpForm.reset();
      passwordForm.update({
        defaultValues: { password: '' } as PasswordFormSchema
      });
      passwordForm.reset();
      setResendAvailableAt(null);
      setIsSendingCode(false);
      setIsVerifying(false);
    }
  }, [isOpen, otpForm, passwordForm]);

  useEffect(() => {
    if (step === 'password' && shouldAutoFocus) {
      const timeoutId = setTimeout(() => {
        passwordInputRef.current?.focus();
      }, 100);
      return () => clearTimeout(timeoutId);
    }
  }, [shouldAutoFocus, step]);

  useEffect(() => {
    if (!isVerifying && step === 'verify') {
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

  const sendOtp = useCallback(
    async (password: string) => {
      if (!selectedOwnerId) return false;

      setIsSendingCode(true);
      try {
        await requestOtpMutation.mutateAsync({
          newOwnerId: selectedOwnerId,
          password
        });
        setStep('verify');
        const nextAvailableAt = Date.now() + RESEND_COOLDOWN_MS;
        setResendAvailableAt(new Date(nextAvailableAt));
        return true;
      } catch (error) {
        handleApiError(error);
        return false;
      } finally {
        setIsSendingCode(false);
      }
    },
    [selectedOwnerId, requestOtpMutation]
  );

  const onResend = useCallback(async () => {
    const password = passwordForm.getFieldValue('password');
    if (!password || !selectedOwnerId) return;

    setIsSendingCode(true);
    try {
      await requestOtpMutation.mutateAsync({
        newOwnerId: selectedOwnerId,
        password
      });
      const nextAvailableAt = Date.now() + RESEND_COOLDOWN_MS;
      setResendAvailableAt(new Date(nextAvailableAt));
    } catch (error) {
      handleApiError(error);
    } finally {
      setIsSendingCode(false);
    }
  }, [passwordForm, selectedOwnerId, requestOtpMutation]);

  const verifyOtp = useCallback(
    async (otp: string) => {
      setIsVerifying(true);
      try {
        await confirmTransferMutation.mutateAsync({ otp });
        toast.success(t('settings.clinic.transferOwnership.success'));
        await queryClient.invalidateQueries({
          queryKey: api.clinics.keys.all
        });
        await queryClient.invalidateQueries({
          queryKey: api.auth.keys.getSession
        });
        onClose();
      } catch (error) {
        setIsVerifying(false);
        return handleFormApiError(error, { code: 'code', otp: 'code' });
      }
    },
    [confirmTransferMutation, onClose, queryClient, t]
  );

  const handleClose = useCallback(() => {
    if (isSendingCode || isVerifying) {
      return;
    }
    onClose();
  }, [isSendingCode, isVerifying, onClose]);

  return {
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
    onResend,
    handleClose
  };
}
