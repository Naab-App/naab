import { useCallback, useEffect, useState } from 'react';
import { api as convexApi } from '@/lib/convex/api';
import { useMutation } from '@/lib/convex/convex-react-bindings';
import { recoverActiveCurrencyConversion } from '@/lib/currency-conversion';
import { ApiError } from '@/lib/errors/api-error';
import { ERROR_CODES } from '@/lib/errors/constants';
import {
  type ActiveClinicCurrencyConversion,
  type SupportedClinicCurrency,
  isValidCurrencyConversionRate,
  mapBatchToActiveClinicCurrencyConversion
} from '@/constants/pages/_app/settings/currency-conversion';
import { useCurrencyStore } from '@/stores/currency';
import { handleApiError } from '@/utils/common/handle-api-error';

interface UseCurrencyConversionDialogProps {
  isOpen: boolean;
  onClose: () => void;
  sourceCurrency: SupportedClinicCurrency;
  targetCurrency: SupportedClinicCurrency;
}

const RATE_INPUT_PATTERN = /^\d*(\.\d*)?$/;

export function useCurrencyConversionDialog(
  props: UseCurrencyConversionDialogProps
) {
  const setActiveConversion = useCurrencyStore(
    (state) => state.setActiveConversion
  );
  const createConversionMutation = useMutation(
    convexApi.currencyConversions.create
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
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

    const previousState = useCurrencyStore.getState();
    const previousActiveConversion = previousState.activeConversion;
    const previousStableCurrency = previousState.stableCurrency;

    try {
      setIsSubmitting(true);
      const previewConversion: ActiveClinicCurrencyConversion = {
        conversionId: `local-currency-conversion-${crypto.randomUUID()}`,
        sourceCurrency: props.sourceCurrency,
        targetCurrency: props.targetCurrency,
        rate: trimmedRate,
        status: 'pending'
      };

      setActiveConversion(previewConversion);

      const batch = await createConversionMutation({
        targetCurrency: props.targetCurrency,
        rate: trimmedRate,
        idempotencyKey: crypto.randomUUID()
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
          undefined,
          props.sourceCurrency
        );

        if (recoveredConversion) {
          props.onClose();

          return;
        }
      }

      if (previousActiveConversion) {
        setActiveConversion(previousActiveConversion);
      } else {
        useCurrencyStore
          .getState()
          .clearActiveConversion(previousStableCurrency);
      }

      handleApiError(error);
    } finally {
      setIsSubmitting(false);
    }
  }, [createConversionMutation, props, setActiveConversion, trimmedRate]);

  return {
    sourceCurrency: props.sourceCurrency,
    targetCurrency: props.targetCurrency,
    rateInput,
    rateSubmitInvalid,
    isSubmitting,
    handleRateChange,
    handleOpenChange,
    handleConfirm
  };
}
