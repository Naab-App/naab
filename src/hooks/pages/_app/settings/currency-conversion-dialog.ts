import { useCallback, useEffect, useState } from 'react';
import { api } from '@/api';
import { ERROR_CODES } from '@/lib/errors/constants';
import { ApiError } from '@/lib/errors/api-error';
import {
  isValidCurrencyConversionRate,
  mapBatchToActiveClinicCurrencyConversion,
  type SupportedClinicCurrency,
} from '@/constants/pages/_app/settings/currency-conversion';
import { recoverActiveCurrencyConversion } from '@/lib/currency-conversion';
import { useQueryClient } from '@tanstack/react-query';
import { handleApiError } from '@/utils/common/handle-api-error';
import { useCurrencyStore } from '@/stores/currency';

interface UseCurrencyConversionDialogProps {
  isOpen: boolean;
  onClose: () => void;
  sourceCurrency: SupportedClinicCurrency;
  targetCurrency: SupportedClinicCurrency;
}

const RATE_INPUT_PATTERN = /^\d*(\.\d*)?$/;

export type CurrencyConversionDialogHook = ReturnType<
  typeof useCurrencyConversionDialog
>;

export function useCurrencyConversionDialog(
  props: UseCurrencyConversionDialogProps
) {
  const queryClient = useQueryClient();
  const setActiveConversion = useCurrencyStore(
    (state) => state.setActiveConversion
  );
  const createConversionMutation =
    api.clinics.hooks.useCreateCurrencyConversion();
  const [rateInput, setRateInput] = useState('');
  const [rateSubmitInvalid, setRateSubmitInvalid] = useState(false);

  useEffect(() => {
    if (!props.isOpen) {
      setRateInput('');
      setRateSubmitInvalid(false);
    }
  }, [props.isOpen, props.targetCurrency]);

  const trimmedRate = rateInput.trim();

  const handleRateChange = useCallback((value: string) => {
    setRateSubmitInvalid(false);

    if (value === '') {
      setRateInput('');

      return;
    }

    if (!RATE_INPUT_PATTERN.test(value)) {
      return;
    }

    setRateInput(value);
  }, []);

  const handleOpenChange = useCallback(
    (open: boolean) => {
      if (!open) {
        props.onClose();
      }
    },
    [props]
  );

  const handleConfirm = useCallback(async () => {
    if (props.sourceCurrency === props.targetCurrency) {
      return;
    }

    if (!isValidCurrencyConversionRate(trimmedRate)) {
      setRateSubmitInvalid(true);

      return;
    }

    try {
      const batch = await createConversionMutation.mutateAsync({
        targetCurrency: props.targetCurrency,
        rate: trimmedRate,
        idempotencyKey: crypto.randomUUID(),
      });
      const activeConversion = mapBatchToActiveClinicCurrencyConversion(batch);

      if (!activeConversion) {
        throw new Error('Failed to recover active currency conversion state');
      }

      setActiveConversion(activeConversion);
      props.onClose();
    } catch (error) {
      const apiError = ApiError.from(error);

      if (apiError.isCode(ERROR_CODES.CURRENCY_CONVERSION_IN_PROGRESS)) {
        const recoveredConversion = await recoverActiveCurrencyConversion(
          queryClient,
          props.sourceCurrency
        );

        if (recoveredConversion) {
          props.onClose();

          return;
        }
      }

      handleApiError(error);
    }
  }, [
    createConversionMutation,
    props,
    queryClient,
    setActiveConversion,
    trimmedRate,
  ]);

  return {
    sourceCurrency: props.sourceCurrency,
    targetCurrency: props.targetCurrency,
    rateInput,
    rateSubmitInvalid,
    isSubmitting: createConversionMutation.isPending,
    handleRateChange,
    handleOpenChange,
    handleConfirm,
  };
}
