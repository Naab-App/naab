import { useCallback, useMemo } from 'react';
import { type UseHotkeyOptions, useHotkey } from '@tanstack/react-hotkeys';
import { useStepsDialog } from '@/components/dialogts/common/steps-dialog/context';
import type { UsePaymentDialogHook } from '@/hooks/pages/_app/sales/payment-dialog';

interface UseInvoiceSummaryStepProps {
  paymentDialog: UsePaymentDialogHook;
}

function useInvoiceSummaryStepHotkeys(
  enabled: boolean,
  handlers: {
    onAmountKey: (event: KeyboardEvent) => void;
  }
) {
  const options = useMemo<UseHotkeyOptions>(
    () => ({
      enabled,
      ignoreInputs: true,
      preventDefault: false,
      stopPropagation: false,
      conflictBehavior: 'allow'
    }),
    [enabled]
  );

  useHotkey('0', handlers.onAmountKey, options);
  useHotkey('1', handlers.onAmountKey, options);
  useHotkey('2', handlers.onAmountKey, options);
  useHotkey('3', handlers.onAmountKey, options);
  useHotkey('4', handlers.onAmountKey, options);
  useHotkey('5', handlers.onAmountKey, options);
  useHotkey('6', handlers.onAmountKey, options);
  useHotkey('7', handlers.onAmountKey, options);
  useHotkey('8', handlers.onAmountKey, options);
  useHotkey('9', handlers.onAmountKey, options);
  useHotkey('.', handlers.onAmountKey, options);
  useHotkey(',', handlers.onAmountKey, options);
}

export function useInvoiceSummaryStep(props: UseInvoiceSummaryStepProps) {
  const { activeStep, goNext, open } = useStepsDialog();

  const hotkeysEnabled =
    open &&
    activeStep === 0 &&
    props.paymentDialog.hasPayableAmount &&
    !props.paymentDialog.isInvoiceLoading &&
    !props.paymentDialog.isUpdatingBillingPatient;

  const onAmountKey = useCallback(
    (event: KeyboardEvent) => {
      if (event.isComposing || event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }

      const didBeginPayment = props.paymentDialog.beginCashPaymentWithSeed(
        event.key
      );
      if (!didBeginPayment) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      goNext();
    },
    [goNext, props.paymentDialog]
  );

  useInvoiceSummaryStepHotkeys(hotkeysEnabled, { onAmountKey });

  return {
    handlePayWithCash: () => {
      if (!props.paymentDialog.hasPayableAmount) {
        return false;
      }
      props.paymentDialog.selectCashPayment();

      return undefined;
    }
  };
}
